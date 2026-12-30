/* Albums on repeat. Builds the section from albums-data.js as a plain list, then, if motion is
   welcome, turns the list into the scroll scene.
   The page scrolls normally; the stage is only position:sticky. Each animation is written once,
   as positions along the section's scroll (0 = the stage sticks, 1 = it lets go). Browsers with
   ViewTimeline (Safari 26+, Chrome) play them off the main thread, so they stay smooth in Low
   Power Mode. Others get the same animations moved by a scroll listener. */
(() => {
  const section = document.querySelector('[data-albums]');
  const albums = (window.ALBUMS || []).filter(a => a.show);
  if (!section || !albums.length) return;
  const track = section.querySelector('.al-track');
  const stage = section.querySelector('.al-stage');
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };

  const parts = albums.map((a, i) => {
    const box = el('article', 'al');
    box.style.setProperty('--dark', a.dark);
    box.style.setProperty('--color', a.color);
    const p = {
      box, dark: el('div', 'al-dark'), color: el('div', 'al-color'),
      slide: el('div', 'al-slide', a.title), about: el('div', 'al-about'),
      cover: el('a', 'al-cover'), frame: el('span', 'al-frame'), cap: el('div', 'al-cap')
    };
    [p.dark, p.color, p.slide, p.frame].forEach(n => n.setAttribute('aria-hidden', 'true'));
    p.cover.style.setProperty('--i', i);
    p.cover.href = a.link;
    if (a.cover) {
      const img = el('img');
      img.src = a.cover; img.alt = `${a.title} album cover`;
      img.width = img.height = 600; img.loading = 'lazy'; img.decoding = 'async';
      p.cover.append(img);
    } else {
      p.cover.append(el('span', 'al-blank', 'Cover placeholder'));
      p.cover.setAttribute('aria-label', `${a.title} on Apple Music`);
    }
    p.cover.append(p.frame);
    p.cap.append(el('h3', '', a.title), el('p', '', `${a.artist}, ${a.year}`));
    p.about.append(el('p', '', a.about));
    if (a.why) p.about.append(el('p', 'al-why', a.why));
    box.append(p.dark, p.color, p.slide, p.cover, p.cap, p.about);
    stage.append(box);
    return p;
  });
  section.hidden = false;

  const SCREENS = 1.5, END = .3;                       // scroll per album, and a pause after the last
  const total = albums.length * SCREENS + END;
  let stop = null;

  function start() {
    const running = [], hasTimeline = 'ViewTimeline' in window;
    section.classList.add('is-live');
    track.style.setProperty('--screens', total);
    const timeline = hasTimeline ? new ViewTimeline({ subject: track, axis: 'block' }) : null;

    // steps: [album time, styles]. Album time 0 to 1 is this album's turn, 1 to 2 the next one's.
    const play = (node, i, steps) => {
      const frames = [];
      let last = null;
      for (const [t, css] of steps) {
        const offset = (i + t) * SCREENS / total;
        if (offset < 0 || offset > 1) { if (offset > 1) break; last = css; continue; }
        if (!frames.length && offset > 0) frames.push({ ...(last || css), offset: 0 });
        frames.push({ ...css, offset });
      }
      if (!frames.length) return;
      if (frames[frames.length - 1].offset < 1) frames.push({ ...frames[frames.length - 1], offset: 1 });
      running.push(node.animate(frames, timeline
        ? { timeline, rangeStart: 'contain 0%', rangeEnd: 'contain 100%', fill: 'both' }
        : { duration: 1000, fill: 'both' }));
    };
    const o = opacity => ({ opacity });
    const move = (transform, opacity) => ({ transform, opacity });

    parts.forEach((p, i) => {
      const first = i === 0, final = i === parts.length - 1;
      if (!first) play(p.dark, i, [[0, o(0)], [.08, o(1)]]);
      play(p.color, i, [[.56, o(0)], [.9, o(1)]]);
      play(p.slide, i, [
        [0, move('translate(38vw,-50%)', first ? 1 : 0)],
        [.05, move('translate(calc(26vw - 12%),-50%)', 1)],
        [.36, move('translate(calc(54vw - 86%),-50%)', 1)],
        [.42, move('translate(calc(60vw - 100%),-50%)', 0)]]);
      play(p.about, i, [[.4, o(0)], [.47, o(1)], [.6, o(1)], [.66, o(0)]]);
      // Rise, hold, hide during the next title, then sit behind the next cover, and the one after.
      play(p.cover, i, [
        [.6, move('translateY(100vh) scale(1)', 1)], [.82, move('translateY(0) scale(1)', 1)],
        ...(final ? [] : [
          [1, move('translateY(0) scale(1)', 1)], [1.07, move('translateY(0) scale(1)', 0)],
          [1.6, move('translateY(0) scale(1)', 0)], [1.66, move('translateY(-4%) scale(.973)', 1)],
          [1.82, move('translateY(-14%) scale(.9)', 1)], [2, move('translateY(-14%) scale(.9)', 1)],
          [2.07, move('translateY(-14%) scale(.9)', 0)], [2.6, move('translateY(-14%) scale(.9)', 0)],
          [2.66, move('translateY(-17%) scale(.876)', 1)], [2.82, move('translateY(-26%) scale(.81)', 1)],
          [3, move('translateY(-26%) scale(.81)', 1)], [3.07, move('translateY(-26%) scale(.81)', 0)]])]);
      play(p.frame, i, [[.7, move('scale(1.7)', 0)], [.88, move('scale(1)', 1)],
        ...(final ? [] : [[1, move('scale(1)', 1)], [1.07, move('scale(1)', 0)]])]);
      play(p.cap, i, [[.82, o(0)], [.9, o(1)], ...(final ? [] : [[1, o(1)], [1.05, o(0)]])]);
    });

    // Only the cover in the middle takes clicks. Markers along the track say which one that is.
    const marks = parts.map((p, i) => {
      const mark = el('i', 'al-mark');
      mark.style.top = `calc(${(i + .74) * SCREENS} * var(--al-h) + var(--al-h) / 2)`;
      mark.style.height = `calc(${i === parts.length - 1 ? 1 : .3 * SCREENS} * var(--al-h))`;
      track.append(mark);
      return mark;
    });
    const current = new IntersectionObserver(list => list.forEach(e =>
      parts[marks.indexOf(e.target)].cover.classList.toggle('is-current', e.isIntersecting)),
      { rootMargin: '-50% 0px -49% 0px' });
    marks.forEach(m => current.observe(m));

    // Tabbing to a cover brings its moment on screen.
    const span = () => track.offsetHeight - stage.offsetHeight;
    const topOf = () => track.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top);
    const focus = e => {
      const i = parts.findIndex(p => p.cover === e.target);
      if (i >= 0 && e.target.matches(':focus-visible') && !e.target.classList.contains('is-current'))
        scrollTo({ top: topOf() + (i + .94) * SCREENS / total * span(), behavior: 'instant' });
    };
    stage.addEventListener('focusin', focus);

    // Off screen: give the layers' memory back and stop listening.
    let queued = 0;
    const seek = () => {
      queued = 0;
      const at = Math.min(1, Math.max(0, (scrollY - topOf()) / span()));
      running.forEach(a => { a.currentTime = at * 1000; });
    };
    const onScroll = () => { queued = queued || requestAnimationFrame(seek); };
    if (!hasTimeline) { running.forEach(a => a.pause()); seek(); }
    const near = new IntersectionObserver(([e]) => {
      section.classList.toggle('is-near', e.isIntersecting);
      if (hasTimeline) return;
      removeEventListener('scroll', onScroll);
      if (e.isIntersecting) addEventListener('scroll', onScroll, { passive: true });
      seek();
    }, { rootMargin: '50% 0px' });
    near.observe(track);

    return () => {
      running.forEach(a => a.cancel());
      marks.forEach(m => m.remove());
      current.disconnect(); near.disconnect();
      removeEventListener('scroll', onScroll);
      stage.removeEventListener('focusin', focus);
      section.classList.remove('is-live', 'is-near');
      parts.forEach(p => p.cover.classList.remove('is-current'));
    };
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const choose = () => {
    stop?.(); stop = null;
    if (!calm.matches && Element.prototype.animate) stop = start();
    window.ScrollTrigger?.refresh();                   // the page's height changed
  };
  choose();
  calm.addEventListener('change', choose);
})();
