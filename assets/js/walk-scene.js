/* The last scene, under Contact: he puts his headphones back on, walks off into the sunset and waves
   over his shoulder. Without this file, or with reduced motion, he's a still, mid-step and waving. */
(start => document.readyState === 'complete' ? start() : addEventListener('load', start))(() => {
  const box = document.querySelector('.stroll');
  if (!box || !window.Character || !Element.prototype.animate || !window.IntersectionObserver) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { plant, REST } = Character;
  const him = box.querySelector('.him'), svg = him.querySelector('.me'), button = box.querySelector('button');
  const me = Character(svg);
  const face = x => { me.part('_face').style.transform = `translateX(${x}px)`; };   // turns his head: + the way he's going

  /* ---- the walk ----
     Each foot stays put on the ground while the body passes over it, then swings through to the front.
     The knees and hips are worked out from where the feet are, so nothing slides. */
  const STEP = 33, STRIDE = STEP * 4, CYCLE = 920, SPEED = STRIDE / CYCLE, FIRST = STEP / SPEED;
  const deg = r => r * 180 / Math.PI, mix = (a, b, k) => a + (b - a) * k;
  const bob = p => 3.5 + 3.5 * Math.cos(4 * Math.PI * p);
  const leg = (side, p) => {
    p = (p + (side === 'L' ? .5 : 0)) % 1;
    let x, lift, turn;                                    // turn: the foot's own angle, + is heel up
    if (p < .5) {
      const k = Math.max(0, (p - .3) / .2);
      x = mix(STEP, -STEP, p * 2); lift = 9 * k * k; turn = 40 * k * k;
    } else {
      const q = p * 2 - 1;
      x = mix(-STEP, STEP, q * q * (3 - 2 * q)); lift = 9 * (1 - q) ** 2 + 13 * Math.sin(Math.PI * q); turn = 40 * (1 - q) ** 2 - 16 * Math.sin(Math.PI * q);
    }
    const down = 87 - bob(p) - lift, aim = deg(Math.atan2(-x, down)), bend = deg(Math.acos(Math.min(1, Math.hypot(x, down) / 88)));
    return { [`thigh${side}`]: aim - bend, [`shin${side}`]: 2 * bend, [`foot${side}`]: turn - aim - bend };
  };
  const stride = p => ({ ...leg('R', p), ...leg('L', p), root: [0, bob(p)] });
  const swing = (side, p) => {
    const s = Math.cos(2 * Math.PI * p) * (side === 'R' ? 1 : -1);
    return { [`arm${side}`]: 24 * s - 4, [`fore${side}`]: -24 + 12 * s };
  };
  // ms of walking; from backAt on, he looks over his shoulder and waves.
  const walk = (ms, backAt = Infinity) => {
    const clip = [[0, FIRST, { ...stride(0), ...swing('R', 0), ...swing('L', 0), handR: 0, handL: 0, torso: 3, head: 2 }]], tick = CYCLE / 16;
    for (let i = 1; FIRST + i * tick <= ms; i++) {
      const at = FIRST + (i - 1) * tick, p = i / 16 % 1;
      clip.push([at, tick, { ...stride(p), ...swing('R', p), ...(at + tick <= backAt ? swing('L', p) : {}) }, 'linear']);
    }
    if (backAt < ms) {
      clip.push([backAt, 130, { armL: 14, foreL: -14, head: 4 }, 'out'], [backAt + 130, 280, { armL: 124, foreL: 30, torso: 0, head: -6 }, 'over']);
      for (let t = backAt + 410, i = 0; t + 230 < ms; t += 190, i++)
        clip.push([t, 170, { armL: i % 2 ? 128 : 116 }], [t + 20, 170, { foreL: i % 2 ? 40 : 4 }], [t + 50, 170, { handL: i % 2 ? 22 : -24 }]);
      me.wait(backAt).then(ok => { if (ok) { face(-8); me.look(-1, 0); } });
    }
    return me.play(clip);
  };
  const stand = [[0, 260, { ...plant(), torso: 0, head: 0, armR: REST.armR, foreR: REST.foreR, armL: REST.armL, foreL: REST.foreL, handL: 0, handR: 0 }, 'over']];

  /* ---- where he is, in pixels from his mark ---- */
  let x = 0;
  const px = () => him.offsetWidth / 140;
  const go = to => {
    const ms = Math.abs(to - x) / px() / SPEED;
    me.move(him, [{ transform: `translateX(${x}px)` }, { transform: `translateX(${to}px)` }], { duration: ms });
    him.style.transform = `translateX(${x = to}px)`;
    return ms;
  };
  const gone = () => box.clientWidth - him.offsetLeft + him.offsetWidth * .35;
  const flip = on => { svg.style.transform = on ? 'scaleX(-1)' : ''; };

  /* ---- moves ---- */
  const HEADPHONE_ON = [
    [0, 210, { cupR: 0, armR: -101, foreR: -80, head: 5 }, 'over'],
    [330, 260, { armR: -8, foreR: 16, head: 0 }], [590, 220, { armR: REST.armR, foreR: REST.foreR }, 'over']
  ];
  const WAVE = [
    [0, 120, { armR: -4, foreR: 18, torso: -3, ...plant(0, 4) }, 'out'],
    [120, 260, { armR: -122, foreR: -40, torso: 2, head: 5, ...plant() }, 'over'],
    ...[0, 1, 2, 3].flatMap(i => [[380 + i * 180, 170, { foreR: i % 2 ? -40 : -4 }], [410 + i * 180, 170, { handR: i % 2 ? -22 : 24 }]]),
    [1160, 300, { armR: REST.armR, foreR: REST.foreR, handR: 0, torso: 0, head: 0 }, 'over']
  ];

  const music = on => { box.classList.toggle('has-notes', on); on ? me.nod(4, CYCLE / 2) : me.unloop('_nod'); };
  const leave = () => {
    face(8); me.look(.6, 0); music(true);
    const ms = go(gone());
    return walk(ms, Math.min(ms * .4, CYCLE * 1.6));
  };
  const away = () => {
    music(false);
    box.classList.add('is-gone');
    button.hidden = false;
    button.removeAttribute('aria-disabled');
    return true;
  };
  const scene = () => me.act([() => me.wait(500), HEADPHONE_ON, () => me.wait(150), leave, away]);
  // Back in from the right, a proper wave, and off again.
  const back = () => {
    if (me.busy()) return;
    button.setAttribute('aria-disabled', 'true');
    box.classList.remove('is-gone');
    me.act([
      () => { x = gone(); flip(true); face(8); me.look(.6, 0); return walk(go(gone() - Math.min(gone() * .75, 2.25 * STRIDE * px()))); },
      () => { flip(false); face(0); me.look(0, 0); return me.play(stand); },
      WAVE, leave, away]);
  };

  me.set({ ...REST, ...plant(), armR: -147, foreR: -14, cupR: -38, open: 1, shut: 0, smile: 1, oh: 0 });
  face(0);
  button.addEventListener('click', back);
  me.watch(box, scene);
});
