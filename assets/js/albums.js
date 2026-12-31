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

  const artwork = a => {
    if (!a.cover) return el('span', 'al-blank', 'Cover placeholder');
    const img = el('img'), at = n => a.cover.replace('{size}', `${n}x${n}`);
    img.alt = `${a.title} by ${a.artist}, album cover`;
    img.width = img.height = 600; img.decoding = 'async';
    img.sizes = '(max-width:820px) 260px, 480px';
    img.dataset.src = at(600); img.dataset.srcset = `${at(600)} 600w, ${at(1000)} 1000w`;
    return img;
  };
  const badgeLink = (href, alt) => {
    const link = el('a', 'al-badge'), img = el('img');
    link.href = href;
    img.src = 'assets/img/listen-on-apple-music.svg'; img.alt = alt;
    img.width = 141; img.height = 41;
    link.append(img);
    return link;
  };

  const parts = albums.map(a => {
    const box = el('article', 'al');
    box.style.setProperty('--color', a.color);
    const p = {
      box, color: el('div', 'al-color'), slide: el('div', 'al-slide', a.title),
      cover: el('a', 'al-cover'), frame: el('span', 'al-frame'), info: el('div', 'al-info'),
      name: el('h3', '', a.title), by: el('p', 'al-by', `${a.artist}, ${a.year}`),
      badge: badgeLink(a.link, `Listen to ${a.title} on Apple Music`), about: el('div', 'al-about')
    };
    [p.color, p.slide, p.frame].forEach(n => n.setAttribute('aria-hidden', 'true'));
    p.cover.href = a.link;
    p.cover.append(artwork(a), p.frame);
    p.about.append(el('p', '', a.about));
    if (a.why) p.about.append(el('p', 'al-why', a.why));
    p.info.append(p.name, p.by, p.badge, p.about);
    box.append(p.color, p.slide, p.cover, p.info);
    stage.append(box);
    return p;
  });
  // The closing row: every cover once more, side by side. Only the scroll scene shows it, since
  // the plain list already has them all together.
  const row = el('div', 'al-row'), rowCovers = el('div', 'al-row-covers');
  row.style.setProperty('--n', albums.length);
  const rowLinks = albums.map(a => {
    const link = el('a');
    link.href = a.link;
    link.append(artwork(a));
    rowCovers.append(link);
    return link;
  });
  const rowBadge = badgeLink('https://music.apple.com/us/', 'Listen on Apple Music');
  row.append(rowCovers, rowBadge);
  stage.append(row);

  // The top 10: every album in the file, best first. Text only, so it's quick to read.
  const scores = [...new Set((window.ALBUMS).map(a => a.rating || 0))].sort((a, b) => b - a);
  const rank = el('div', 'al-rank'), list = el('dl');
  scores.forEach(score => {
    const line = el('div'), dt = el('dt', '', score ? `${score}` : '');
    dt.append(el('span', '', score ? '/10' : 'Not rated yet'));
    line.append(dt);
    window.ALBUMS.filter(a => (a.rating || 0) === score).forEach(a => {
      const dd = el('dd');
      dd.append(el('b', '', a.title), el('span', '', a.artist));
      line.append(dd);
    });
    list.append(line);
  });
  rank.append(el('h3', '', `My top ${window.ALBUMS.length}`), list);
  section.append(rank);
  section.hidden = false;

  // Fetch the covers shortly before they're needed, and not at all if nobody scrolls this far.
  const load = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    load.disconnect();
    section.querySelectorAll('img[data-src]').forEach(img => { img.srcset = img.dataset.srcset; img.src = img.dataset.src; });
  }, { rootMargin: '150% 0px' });
  load.observe(section);

  const SCREENS = .92, END = .65;                      // scroll per album, and for the closing row
  const total = albums.length * SCREENS + END;
  let stop = null;

  function start() {
    const running = [], hasTimeline = 'ViewTimeline' in window;
    section.classList.add('is-live');
    track.style.setProperty('--screens', total);
    const timeline = hasTimeline ? new ViewTimeline({ subject: track, axis: 'block' }) : null;

    // steps: [album time, styles]. Album time 0 to 1 is this album's turn, 1 to 2 the next one's.
    // exit: the same, counted from the start of the closing row, for whatever is still showing.
    const count = albums.length;
    const play = (node, i, steps, exit) => {
      const frames = [];
      if (exit) {
        steps = steps.filter(([t]) => i + t <= count);
        steps.push([count - i, steps[steps.length - 1][1]], ...exit.map(([t, css]) => [count - i + t, css]));
      }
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

    // Covers sit in the center, then move to their dock (--dx, --dy in albums.css) to make room
    // for the words: left of them on wide screens, above them on phones. The deck moves along.
    const at = (dock, up, scale) => dock
      ? `translate(var(--dx),calc(var(--dy) - ${up}%)) scale(${scale})`
      : `translate(0px,calc(0px - ${up}%)) scale(${scale})`;
    parts.forEach((p, i) => {
      const first = i === 0;
      play(p.color, i, [[0, o(0)], [.24, o(1)]]);
      play(p.cover, i, [
        [0, move(`translate(0px,${first ? 55 : 100}vh) scale(1)`, 1)], [.18, move(at(0, 0, 1), 1)],
        [.42, move(at(0, 0, 1), 1)], [.5, move(at(1, 0, 1), 1)],
        [1.05, move(at(1, 0, 1), 1)], [1.18, move(at(0, 14, .9), 1)],
        [1.42, move(at(0, 14, .9), 1)], [1.5, move(at(1, 14, .9), 1)],
        [2, move(at(1, 14, .9), 1)], [2.18, move(at(0, 26, .81), 1)],
        [2.42, move(at(0, 26, .81), 1)], [2.5, move(at(1, 26, .81), 1)],
        [3, move(at(1, 26, .81), 1)], [3.12, move(at(0, 34, .76), 0)]],
        [[.14, move(at(0, 0, .6), 0)]]);
      play(p.frame, i, [[.06, move('scale(1.7)', 0)], [.22, move('scale(1)', 1)],
        [1, move('scale(1)', 1)], [1.08, move('scale(1)', 0)]]);
      play(p.slide, i, [
        [.16, move('translateX(calc(46vw - 5%))', 0)], [.2, move('translateX(calc(42vw - 14%))', 1)],
        [.4, move('translateX(calc(62vw - 90%))', 1)], [.44, move('translateX(calc(66vw - 99%))', 0)]]);
      [p.name, p.by, p.about].forEach(n =>
        play(n, i, [[.49, o(0)], [.54, o(1)], [1, o(1)], [1.05, o(0)]]));
      // Apple's rules say not to animate the badge, so it switches on and off in place.
      play(p.badge, i, [[.51, o(0)], [.51, o(1)], [1.02, o(1)], [1.02, o(0)]]);
    });
    // The row deals out from the center, then holds.
    rowLinks.forEach((link, i) => play(link, count, [
      [.06, move(`translateX(calc(${(count - 1) / 2 - i} * (100% + var(--row-gap)))) scale(1.25)`, 0)],
      [.14, move(`translateX(calc(${((count - 1) / 2 - i) * .6} * (100% + var(--row-gap)))) scale(1.15)`, 1)],
      [.28, move('translateX(calc(0 * (100% + var(--row-gap)))) scale(1)', 1)]]));
    play(rowBadge, count, [[.28, o(0)], [.28, o(1)]]);

    // Only what's showing takes clicks. Markers along the track say which album, or the row, that is.
    const stops = [...parts.map(p => p.box), row];
    const marks = stops.map((box, i) => {
      const mark = el('i', 'al-mark');
      mark.style.top = `calc(${(i + .15) * SCREENS} * var(--al-h) + var(--al-h) / 2)`;
      mark.style.height = `calc(${i === count ? 2 : .85 * SCREENS} * var(--al-h))`;
      track.append(mark);
      return mark;
    });
    const current = new IntersectionObserver(list => list.forEach(e =>
      stops[marks.indexOf(e.target)].classList.toggle('is-current', e.isIntersecting)),
      { rootMargin: '-50% 0px -49% 0px' });
    marks.forEach(m => current.observe(m));

    // Tabbing to a cover or badge brings its moment on screen.
    const span = () => track.offsetHeight - stage.offsetHeight;
    const topOf = () => track.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top);
    const focus = e => {
      const i = stops.findIndex(box => box.contains(e.target));
      if (i >= 0 && e.target.matches(':focus-visible'))
        scrollTo({ top: topOf() + (i + (i === count ? .45 : .78)) * SCREENS / total * span(), behavior: 'instant' });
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
      stops.forEach(box => box.classList.remove('is-current'));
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
