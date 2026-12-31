/* The intro scene: he's lost in his music, notices you, slides a headphone off, waves, and goes back
   to it. Without this file, or with reduced motion, he's a still figure mid-wave. */
// Wait for the page to load: Safari can run this before the CSS counts, and he reads his pose from it.
(start => document.readyState === 'complete' ? start() : addEventListener('load', start))(() => {
  const box = document.querySelector('.hi-fig');
  if (!box || !window.Character || !Element.prototype.animate || !window.IntersectionObserver) return;
  const { plant, REST } = Character;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const [hello, headphones] = box.querySelectorAll('button');
  const tag = box.querySelector('.now-playing');
  const me = Character(box.querySelector('.me'));

  /* ---- moves ---- */
  const AIR = { ...plant(0, -17, 20), footL: -16, footR: 16 };
  const NOTICE = [
    [0, 1, { shut: 0, open: 1, smile: 0, oh: 1 }],
    [0, 140, { ...plant(0, 10), head: 4, armL: 58, armR: -12 }, 'out'],                    // wind up
    [140, 170, { ...AIR, head: -5, armR: -48, foreR: -26, armL: 66, foreL: -66 }, 'out'],  // hop
    [310, 120, { ...plant(0, 7), head: 5, armR: -12, foreR: 4 }, 'in'],                    // land
    [430, 280, { ...plant(), head: 0, armR: REST.armR, foreR: REST.foreR, armL: REST.armL, foreL: REST.foreL }, 'over'],
    [520, 1, { oh: 0, smile: 1 }]
  ];
  const HEADPHONE_OFF = [
    [0, 110, { armR: -4, foreR: 18, torso: -2 }, 'out'],
    [110, 250, { armR: -101, foreR: -80, head: 5, torso: 1 }],                             // hand to ear
    [370, 210, { cupR: -38, armR: -147, foreR: -14, head: -4 }, 'over']                    // push it off
  ];
  // Arm, elbow, then wrist: each part follows a beat behind the one before it.
  const swings = (at, n) => [...Array(n).keys()].flatMap(i => {
    const t = at + i * 340;
    return [
      [t, 170, { armR: -118, ...plant(2, 0) }], [t + 20, 170, { foreR: -6 }], [t + 60, 170, { handR: 24 }], [t, 170, { torso: 4, head: 6 }],
      [t + 170, 170, { armR: -128, ...plant(-1, 4) }], [t + 190, 170, { foreR: -38 }], [t + 230, 170, { handR: -22 }], [t + 170, 170, { torso: -4, head: -1 }]
    ];
  });
  const BIG_WAVE = [[0, 130, { armR: -128, foreR: -58, torso: -4 }, 'out'], ...swings(130, 3)];
  const HEADPHONE_ON = [
    [0, 170, { armR: -147, foreR: -14, handR: 0, torso: 0, ...plant() }],
    [170, 210, { cupR: 0, armR: -101, foreR: -80, head: 5 }, 'over'],
    [430, 260, { armR: -8, foreR: 16, head: 0 }, 'both'],
    [690, 220, { armR: REST.armR, foreR: REST.foreR }, 'over']
  ];
  const WAVE_AGAIN = [
    [0, 120, { armR: -4, foreR: 18, torso: -3, ...plant(0, 3) }, 'out'],
    [120, 260, { armR: -122, foreR: -40, torso: 2, ...plant() }, 'over'],
    ...swings(380, 3),
    [1460, 280, { armR: -7, foreR: 16, handR: 0, torso: 0, head: 0, ...plant() }],
    [1740, 240, { armR: REST.armR, foreR: REST.foreR }, 'over']
  ];
  // Six beats, side to side, one arm up at a time.
  const BEAT = 480;
  const DANCE = [
    [0, 140, { ...plant(0, 8), torso: 0, armR: -20, armL: 20, foreL: -10, cupR: 0 }, 'out'],
    ...[...Array(6).keys()].flatMap(i => {
      const t = 140 + i * BEAT, s = i % 2 ? 1 : -1;
      return [
        [t, BEAT * .55, { ...plant(s * 9, 5), torso: s * -8, head: s * 11,
          armR: s < 0 ? -128 : -58, foreR: s < 0 ? -10 : -74, armL: s < 0 ? 58 : 128, foreL: s < 0 ? 74 : 10, handR: s * 14, handL: s * 14 }, 'over'],
        [t + BEAT * .55, BEAT * .45, { ...plant(s * 3, 13) }]
      ];
    }),
    [140 + 6 * BEAT, 420, { ...REST }, 'over']
  ];

  /* ---- what he's doing ---- */
  const tapFoot = on => on ? me.loop('_tap', [
    { transform: 'rotate(-20deg)', easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: 'none', offset: .3 },
    { transform: 'none', offset: .5, easing: 'ease-out' }, { transform: 'rotate(-20deg)' }], 640) : me.unloop('_tap');
  const notes = on => box.classList.toggle('has-notes', on);
  const music = on => { on ? me.nod(6, 640) : me.unloop('_nod'); tapFoot(on); notes(on); };
  const settle = () => { music(false); me.nod(2.6, 1280); return Promise.resolve(true); };

  const intro = () => me.act([
    () => me.wait(900), () => { music(false); return me.play(NOTICE); },
    HEADPHONE_OFF, BIG_WAVE, HEADPHONE_ON, settle]);
  const wave = () => { if (!me.busy()) me.act([WAVE_AGAIN]); };

  let hideTag, lastPick;
  const nowPlaying = () => {
    const others = (window.ALBUMS || []).filter(a => a !== lastPick);
    const pick = others[Math.floor(Math.random() * others.length)];
    if (!pick) return;
    lastPick = pick;
    tag.querySelector('b').textContent = pick.title;
    tag.querySelector('span').textContent = `${pick.artist}${pick.rating ? ` · ${pick.rating}/10` : ''}`;
    tag.classList.add('is-on');
    clearTimeout(hideTag);
    hideTag = setTimeout(() => tag.classList.remove('is-on'), 6000);
  };
  const dance = () => {
    nowPlaying();
    if (calm.matches) return;
    const face = shut => me.play([[0, 1, { shut, open: 1 - shut, smile: 1, oh: 0 }]]);
    me.act([() => { me.unloop('_nod'); me.unloop('_tap'); notes(true); return face(1); }, DANCE,
      () => face(0), settle]);
  };

  /* ---- start ---- */
  headphones.hidden = false;
  headphones.addEventListener('click', dance);
  if (calm.matches) return;
  hello.hidden = false;
  hello.addEventListener('click', wave);
  box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') wave(); });

  me.set({ ...REST, shut: 1, open: 0 });
  music(true);
  me.watch(box, intro);
  me.followMouse(box);
});
