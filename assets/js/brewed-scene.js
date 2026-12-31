/* The Brewed scene: emails fly everywhere, he ducks one, sips his coffee, and the ones that need him
   snap into one tidy list while the rest fly off. Without this file, or with reduced motion, it's the tidy list and him raising his mug. */
(start => document.readyState === 'complete' ? start() : addEventListener('load', start))(() => {
  const box = document.querySelector('.inbox');
  if (!box || !window.Character || !Element.prototype.animate || !window.IntersectionObserver) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { plant, reach, REST } = Character;
  const me = Character(box.querySelector('.me'));
  const button = box.querySelector('button');
  const mails = [...box.querySelectorAll('.env')], slips = [...box.querySelectorAll('.slip')];

  // Junk mail, only here for the flight.
  const junk = mails.concat(mails.slice(0, 3)).map(mail => {
    const copy = mail.cloneNode(true);
    copy.classList.add('junk');
    box.append(copy);
    return copy;
  });
  const whoosh = junk.pop();

  /* ---- moves ---- */
  const HOLD = reach(30, 148);
  const DUCK = [
    [0, 1, { smile: 0, oh: 1 }],
    [0, 130, { ...plant(0, 22), torso: -7, head: 10, ...reach(27, 152, 6) }, 'out'],
    [330, 330, { ...plant(), torso: 0, head: 0, ...HOLD }, 'over'],
    [420, 1, { oh: 0, smile: 1 }]
  ];
  const SIP = [
    [0, 130, { ...reach(31, 156), head: 3, ...plant(0, 3) }, 'out'],
    [130, 1, { open: 0, shut: 1 }],
    [130, 360, { ...reach(35, 80, -34), head: -4, ...plant() }],
    [560, 260, { handR: reach(35, 80, -46).handR, head: -7 }],                 // tip it back
    [980, 300, { ...reach(30, 152), head: 2 }],
    [1040, 1, { open: 1, shut: 0 }]
  ];
  // The steam would cross his face while the mug is tipped.
  const steam = box.querySelector('.steam');
  const sip = () => {
    me.move(steam, [{ opacity: 0 }, { opacity: 0 }], { duration: 1240 });
    return me.play(SIP);
  };
  const CHEERS = [
    [0, 130, { ...reach(28, 157, 4), ...plant(0, 9), torso: -3 }, 'out'],
    [130, 280, { ...reach(60, 95, 8), ...plant(0, -.5), torso: 3, head: 5 }, 'over'],
    [850, 420, { ...HOLD, ...plant(), torso: 0, head: 0 }, 'over']
  ];

  /* ---- emails ---- */
  let flying = [];
  // Each one goes round the panel on its own wobbly loop, tumbling as it goes.
  const fly = () => {
    const panel = box.getBoundingClientRect(), all = [...mails, ...junk];
    flying = all.map((mail, i) => {
      const home = mail.getBoundingClientRect(), steps = 12;
      const frames = [...Array(steps + 1).keys()].map(n => {
        const a = (n / steps + i / all.length) * 2 * Math.PI, wide = .37 + .08 * Math.sin(i * 2), tall = .33 + .06 * Math.cos(i * 3 + a);
        const x = panel.left + panel.width * (.5 + wide * Math.cos(a)) - home.left - home.width / 2;
        const y = panel.top + panel.height * (.47 + tall * Math.sin(a * (i % 2 ? 1 : 2) + i)) - home.top - home.height / 2;
        return { transform: `translate(${x}px, ${y}px) rotate(${22 * Math.sin(a * 2 + i * 1.7)}deg) scale(1.55)` };
      });
      return me.move(mail, frames, { duration: 4200 + i * 350, iterations: Infinity });
    });
  };
  const passHim = () => {
    const panel = box.getBoundingClientRect(), him = me.part('head').getBoundingClientRect();
    const y = him.top + him.height * .3 - panel.top;
    me.move(whoosh, [
      { opacity: 1, transform: `translate(${panel.width + 40}px, ${y - 60}px) rotate(24deg) scale(1.9)` },
      { opacity: 1, transform: `translate(-110px, ${y + 6}px) rotate(-30deg) scale(1.9)` }], { duration: 620, easing: 'linear' });
  };
  const snap = () => {
    junk.forEach((mail, i) => {
      const from = new DOMMatrix(getComputedStyle(mail).transform), side = i % 2 ? 1 : -1;
      flying[mails.length + i].cancel();
      me.move(mail, [{ opacity: 1, transform: from.toString() },
        { opacity: 1, transform: `translate(${from.e + side * box.clientWidth}px, ${from.f - box.clientHeight * .5}px) rotate(${side * 90}deg) scale(1.2)` }],
        { duration: 700, easing: 'cubic-bezier(.5,-.3,.8,.6)' });
    });
    mails.forEach((mail, i) => {
      const from = getComputedStyle(mail).transform, delay = i * 95;
      flying[i].cancel();
      me.move(mail, [{ transform: from }, { transform: 'none' }], { duration: 430, delay, easing: 'cubic-bezier(.3,1.35,.5,1)', fill: 'backwards' });
      me.move(slips[i], [{ opacity: 0, transform: 'translateX(-18px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: delay + 200, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    });
    box.classList.remove('is-flying');
    return true;
  };

  const look = (x, y, head, ms) => () => { me.look(x, y); return me.play([[0, ms, { head }, 'out']]); };
  const scene = () => me.act([
    look(-1, -.7, -6, 420), look(1, -.8, 7, 460), look(.2, -1, 2, 300),
    () => { me.look(1, -.2); passHim(); return me.wait(130); },
    () => { me.look(0, .3); return me.play(DUCK); },
    () => { me.look(0, 0); me.wait(620).then(ok => ok && snap()); return sip(); },
    () => { me.look(1, .1); return me.play(CHEERS); },
    () => { me.look(0, 0); me.nod(2.6, 1280); return true; }]);
  const again = () => { if (!me.busy()) me.act([sip, CHEERS]); };

  box.classList.add('is-flying');
  me.set({ ...REST, ...HOLD, open: 1, shut: 0, smile: 1, oh: 0 });
  button.hidden = false;
  button.addEventListener('click', again);
  button.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') again(); });
  fly();
  me.watch(box, scene);
  me.followMouse(box, () => !me.busy());
});
