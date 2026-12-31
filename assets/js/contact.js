/* The contact form. Messages go through Web3Forms, which emails them on.
   ACCESS_KEY is the public key Web3Forms sends you when you sign up with your email. It is meant to
   be visible in page code: it can only send mail to you, not read anything. Never paste a Web3Forms
   API key or a password here. While it's empty, the form shows its "didn't send" message. */
(() => {
  const ACCESS_KEY = '4de5ac30-4825-4c9f-b6a0-5e0bea71ee53';
  const MAX = 2000;
  const HINTS = {
    'Say hi': "What's on your mind?",
    'Internship or job': "What's the role, and what would I be working on?",
    'Coffee chat': 'What would you like to talk about, and when works for you?',
    'Project idea': "What's something annoying you wish an app fixed?"
  };

  const form = document.querySelector('[data-contact]');
  if (!form) return;
  const { name, email, message, botcheck } = form.elements;
  const button = form.querySelector('button[type="submit"]');
  const count = document.getElementById('cf-count');
  const failed = document.getElementById('cf-failed');
  const thanks = document.getElementById('cf-thanks');
  const topic = () => form.elements.topic.value;
  form.noValidate = true;                              // the messages below replace the browser's
  form.hidden = false;

  const check = {
    name: () => name.value.trim() ? '' : 'Please add your name.',
    email: () => {
      const value = email.value.trim();
      if (!value) return topic() === 'Project idea' ? '' : 'Please add your email so I can reply.';
      return email.validity.valid && /\.[^.\s]{2,}$/.test(value) ? '' : "That email doesn't look right. It should look like name@example.com.";
    },
    message: () => {
      const length = message.value.trim().length;
      if (!length) return 'Please write a message.';
      return length > MAX ? `Please shorten your message by ${(length - MAX).toLocaleString('en-US')} characters.` : '';
    }
  };
  const show = field => {
    const text = check[field](), input = form.elements[field];
    document.getElementById(`cf-${field}-error`).textContent = text;
    if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !text;
  };
  // Once a field has an error, clear it as soon as it's fixed.
  Object.keys(check).forEach(field => form.elements[field].addEventListener('input', () => {
    if (form.elements[field].hasAttribute('aria-invalid')) show(field);
  }));

  const counting = () => {
    const length = message.value.trim().length;
    count.textContent = `${length.toLocaleString('en-US')} of ${MAX.toLocaleString('en-US')} characters`;
    count.classList.toggle('is-over', length > MAX);
  };
  const topicChanged = () => {
    const optional = topic() === 'Project idea';
    message.placeholder = HINTS[topic()];
    email.required = !optional;
    document.getElementById('cf-email-optional').hidden = !optional;
    if (email.hasAttribute('aria-invalid')) show('email');
  };
  message.addEventListener('input', counting);
  form.querySelectorAll('[name="topic"]').forEach(r => r.addEventListener('change', topicChanged));
  topicChanged(); counting();
  addEventListener('pageshow', () => { topicChanged(); counting(); });   // the browser may restore a draft

  const send = async () => {
    if (!ACCESS_KEY || botcheck.checked) throw new Error('not sent');
    const from = name.value.trim().replace(/\s+/g, ' ');
    const data = {
      access_key: ACCESS_KEY, subject: `[${topic()}] from ${from}`, from_name: 'Portfolio contact form',
      topic: topic(), name: from, message: message.value.trim(), botcheck: false
    };
    if (email.value.trim()) data.email = email.value.trim();   // also becomes the reply-to address
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    try {
      const reply = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', signal: stop.signal, body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' }
      });
      if (!reply.ok || !(await reply.json()).success) throw new Error('not sent');
    } finally { clearTimeout(timer); }
    return from;
  };

  let sending = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    failed.hidden = true;
    const wrong = Object.keys(check).filter(field => !show(field));
    if (wrong.length) { form.elements[wrong[0]].focus(); return; }
    sending = true;
    button.setAttribute('aria-disabled', 'true'); button.textContent = 'Sending…';
    try {
      const from = await send();
      thanks.querySelector('h3').textContent = `Thanks, ${from}. Your message was sent.`;
      form.hidden = true; thanks.hidden = false;
      thanks.querySelector('h3').focus();
      form.reset(); topicChanged(); counting();
    } catch {
      failed.hidden = false; failed.focus();             // what they wrote stays in the form
    }
    sending = false;
    button.removeAttribute('aria-disabled'); button.textContent = 'Send message';
  });
  thanks.querySelector('button').addEventListener('click', () => {
    thanks.hidden = true; form.hidden = false; name.focus();
  });
})();
