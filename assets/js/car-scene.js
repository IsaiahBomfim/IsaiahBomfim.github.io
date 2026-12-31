/* The M340i scene: he cruises along nodding to music, spots a price tag, brakes, reads it, and gives
   it a thumbs up. Without this file, or with reduced motion, it's him parked there, thumb up. */
(start => document.readyState === 'complete' ? start() : addEventListener('load', start))(() => {
  const box = document.querySelector('.road');
  if (!box || !window.Character || !Element.prototype.animate || !window.IntersectionObserver) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { reach, REST } = Character;
  const find = q => box.querySelector(q);
  const me = Character(find('.me')), button = find('button'), car = find('.car');

  const CRUISE = 1700, BRAKE = 900;                       // ms at full speed, then slowing to a stop
  const WHEEL = { ...reach(48, 138), thumb: 0 };
  const SEATED = { root: [0, 0], thighL: -82, thighR: -82, shinL: 45, shinR: 45, footL: 0, footR: 0 };

  /* ---- moves ---- */
  const SPOT = [
    [0, 1, { smile: 0, oh: 1 }],
    [0, 160, { torso: -5, head: -4 }, 'out'],             // sits up
    [160, 420, { torso: 9, head: 8 }, 'out'],             // thrown forward as he brakes
    [640, 420, { torso: 0, head: 0 }, 'over']
  ];
  const READ = [
    [0, 240, { head: -7, torso: 2 }, 'out'],
    [420, 1, { oh: 0, smile: 1 }],
    [420, 260, { head: 3 }, 'over'], [700, 240, { head: -2 }]
  ];
  const THUMB_UP = [
    [0, 150, { ...reach(42, 146), torso: -3, head: -3 }, 'out'],
    [150, 1, { thumb: 1 }],
    [150, 320, { ...reach(63, 86), torso: 3, head: 5 }, 'over'],
    [620, 130, reach(63, 93)], [750, 190, reach(63, 86), 'over'],
    [1500, 1, { thumb: 0 }],
    [1500, 380, { ...reach(48, 138), torso: 0, head: 0 }, 'over']
  ];

  /* ---- the drive ---- */
  const drive = () => {
    // Full speed, then an even slowdown to nothing, so there's no jolt where one becomes the other.
    const duration = CRUISE + BRAKE, left = BRAKE / 2 / (CRUISE + BRAKE / 2), offset = CRUISE / duration;
    const roll = (el, at) => me.move(el, [
      { transform: at(1), easing: 'linear' },
      { transform: at(left), offset, easing: 'cubic-bezier(.333,.667,.667,1)' },
      { transform: at(0) }], { duration, fill: 'backwards' });
    const far = 3 * box.clientWidth, radius = 31 * car.clientWidth / 420;
    [find('.scenery'), find('.tag-place')].forEach(el => roll(el, k => `translateX(${far * k}px)`));
    box.querySelectorAll('.wheel').forEach(el => roll(el, k => `rotate(${-far * k / radius}rad)`));
    me.move(car, [{ transform: 'translateX(-160%)' }, { transform: 'none' }], { duration: 1000, easing: 'cubic-bezier(.2,.7,.3,1)' });
    me.move(find('.rush'), [{ opacity: 0 }, { opacity: .8, offset: .2 }, { opacity: .8, offset: .8 }, { opacity: 0 }], { duration: CRUISE });
    me.move(find('.bob'), [{ transform: 'none' }, { transform: 'translateY(-2.5px)' }, { transform: 'none' }], { duration: 260, iterations: Math.round(CRUISE / 260) });
    me.move(find('.stamp'), [{ opacity: 0 }, { opacity: 0 }], { duration: duration + 1100 });
    box.classList.remove('is-waiting');
    return me.wait(CRUISE - 160);
  };
  const brake = () => {
    me.unloop('_nod');
    me.look(1, -.3);
    // The nose dives while he slows, then the car rocks back.
    me.move(find('.tilt'), [
      { transform: 'none', easing: 'ease-out' }, { transform: 'rotate(3.4deg)', offset: .3 },
      { transform: 'rotate(3deg)', offset: .62, easing: 'ease-in-out' }, { transform: 'rotate(-1.4deg)', offset: .8, easing: 'ease-in-out' },
      { transform: 'none' }], { duration: 1400, delay: 160 });
    box.querySelectorAll('.puff').forEach((el, i) => me.move(el, [
      { opacity: 0, transform: 'scale(.3)' }, { opacity: .95, offset: .2 },
      { opacity: 0, transform: `translate(${-120 - i * 70}%, ${-50 - i * 35}%) scale(${1.5 + i * .3})` }],
      { duration: 700, delay: 260 + i * 150, easing: 'ease-out' }));
    // The tag swings when it stops.
    me.move(find('.tag'), [0, 7, -5, 3, -1.5, 0].map(a => ({ transform: `rotate(${a}deg)`, easing: 'ease-in-out' })), { duration: 1900, delay: 700 });
    return me.play(SPOT);
  };
  const stamp = () => {
    me.move(find('.stamp'), [{ opacity: 0, transform: 'scale(1.7) rotate(-7deg)' }, { opacity: 1, transform: 'none' }],
      { duration: 260, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    return true;
  };

  const scene = () => me.act([
    drive, brake,
    () => { me.look(1, -.6); return me.play(READ); },
    stamp, THUMB_UP,
    () => { me.look(0, 0); me.nod(2.6, 1280); return true; }]);
  const again = () => { if (!me.busy()) me.act([THUMB_UP]); };

  box.classList.add('is-waiting');
  me.set({ ...REST, ...SEATED, ...WHEEL, open: 1, shut: 0, smile: 1, oh: 0 });
  me.nod(6, 640);
  button.hidden = false;
  button.addEventListener('click', again);
  button.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') again(); });
  me.watch(box, scene);
  me.followMouse(box, () => !me.busy());
});
