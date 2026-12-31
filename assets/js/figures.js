/* Plays the trade in the NBA chapter: his whistle starts it, and trade.css moves the cards.
   Without this file it's a finished still. */
// Wait for the page to load: Safari can run this before the CSS counts, and he reads his pose from it.
(start => document.readyState === 'complete' ? start() : addEventListener('load', start))(() => {
  if (!window.IntersectionObserver) return;

  // Hold still whenever it's off screen, and start the first time most of it is in view.
  const watch = (el, me, start) => {
    let started = false;
    el.classList.add('is-away');
    new IntersectionObserver(([entry]) => {
      el.classList.toggle('is-away', !entry.isIntersecting);
      if (me) me.pause(!(me.seen = entry.isIntersecting));
      // Most of it is in view, or it fills most of a short screen (a phone held sideways).
      if (!started && (entry.intersectionRatio >= .6 || entry.intersectionRect.height >= innerHeight * .5)) { started = true; start(); }
    }, { threshold: [0, .1, .2, .3, .4, .5, .6] }).observe(el);
  };

  // The referee. Resolves his moves against the cards' clock: they set off 1.25s after he starts (--go).
  const referee = svg => {
    if (!window.Character || !Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const { plant, reach, REST } = Character, me = Character(svg), tweet = svg.querySelector('.tweet');
    // His shoulders are wider than usual in the shirt: 19 out and 2 down.
    const hand = (x, y, tilt) => reach(x - 19, y - 2, tilt);
    const CROSSED = { armR: -25, foreR: 136, handR: -80, armL: 25, foreL: -136 };
    const OPEN = { armR: -78, foreR: -14, handR: 60, armL: 78, foreL: 14 };
    const MOUTH = hand(27, 83);
    const BLOW = [
      [0, 170, { ...plant(0, 6), torso: -2, head: 3, armR: -8, foreR: -14 }, 'out'],
      [170, 330, { ...MOUTH, ...plant(), torso: 0, head: 0 }, 'over'],
      [520, 190, { torso: -5, head: -5, ...plant(0, -.5) }],                 // deep breath
      [700, 1, { smile: 0, oh: 1 }],
      [720, 110, { torso: 5, head: 5, ...plant(0, 5) }, 'out'],              // tweet!
      [900, 110, { torso: 3, head: 3 }], [1020, 110, { torso: 6, head: 6 }, 'out'],
      [1200, 110, { torso: 3, head: 3 }], [1320, 110, { torso: 6, head: 6 }, 'out']
    ];
    // The signal: arms cross and open, twice, while the cards change sides.
    const SWAP = [
      [0, 1, { smile: 1, oh: 0 }],
      [0, 280, { ...CROSSED, torso: 0, head: 0, ...plant(0, 5) }, 'both'],
      [320, 300, { ...OPEN, ...plant(0, 1) }, 'over'],
      [760, 260, { ...CROSSED, ...plant(0, 5) }, 'both'],
      [1060, 300, { ...OPEN, ...plant(0, 1) }, 'over']
    ];
    const DONE = [
      [0, 140, { torso: -2, ...plant(0, 3) }, 'out'],
      [140, 420, { ...REST }, 'over']
    ];
    const tall = matchMedia('(max-width:820px)');          // phones: the cards are all below him
    const watchCards = (x, y, head) => () => {
      tall.matches ? me.look(x * .4, 1) : me.look(x, y);
      return me.play([[0, 260, { head: tall.matches ? head * .4 : head }, 'out']]);
    };
    me.set({ ...REST, open: 1, shut: 0, smile: 1, oh: 0 });
    me.nod(2.6, 1280);
    me.followMouse(svg, () => !me.busy());
    me.trade = () => {
      me.act([
        () => {
          me.unloop('_nod'); me.look(0, 0);
          me.move(tweet, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 300, delay: 720, iterations: 3 });
          return me.play(BLOW);
        },
        () => { me.look(0, .6); return me.play(SWAP); },
        DONE, watchCards(-1, .8, -6), () => me.wait(1100), watchCards(1, .3, 5), () => me.wait(700), watchCards(-1, .3, -4), () => me.wait(500),
        () => { me.look(0, 0); me.nod(2.6, 1280); return me.play([[0, 300, { head: 0 }]]); }]);
    };
    return me;
  };

  const trade = document.querySelector('.trade');
  if (trade) {
    const replay = trade.querySelector('button'), svg = trade.querySelector('.ref'), ref = referee(svg);
    const cards = [...trade.querySelectorAll('.tc')];
    const last = [...trade.querySelectorAll('.stats li')].pop();
    const play = () => {
      trade.dataset.state = 'start';
      trade.getBoundingClientRect();                        // so the animations begin again
      trade.dataset.state = 'play';
      ref?.trade();
    };
    trade.dataset.state = 'start';
    replay.hidden = false;
    replay.addEventListener('click', play);
    if (ref) { svg.style.cursor = 'pointer'; svg.addEventListener('click', play); }
    trade.addEventListener('animationend', e => { if (e.target === last && !e.pseudoElement) trade.dataset.state = 'idle'; });
    watch(trade, ref, play);

    cards.forEach(card => {
      // Lean a little toward the mouse.
      const flip = card.querySelector('.flip');
      const lean = (x, y) => { flip.style.setProperty('--ry', `${x * 12}deg`); flip.style.setProperty('--rx', `${y * -10}deg`); };
      card.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || trade.dataset.state !== 'idle') return;
        const box = card.getBoundingClientRect();
        lean((e.clientX - box.left) / box.width - .5, (e.clientY - box.top) / box.height - .5);
      });
      card.addEventListener('pointerleave', () => lean(0, 0));
    });
  }
});
