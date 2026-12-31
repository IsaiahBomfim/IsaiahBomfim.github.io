/* The headphones character, as a puppet any scene can use.

   const me = Character(svg)                     svg: the .me drawing in index.html (it has no ids, so copy it freely)
   await me.play([[at, lasts, pose, ease], ...]) times in ms; resolves false if something interrupted it
   await me.wait(ms)                             waits, and pauses with him when he's off screen
   me.loop('nod', keyframes, ms) / me.unloop('nod')   small repeating movements, on top of the poses
   me.stop()                                     drop whatever he's doing, where he is
   me.pause(true or false)                       freeze or carry on
   me.look(x, y)                                 eyes, each from -1 to 1
   me.act([clip or function, ...])               one after another, dropping whatever he was doing; me.busy()
   me.move(el, frames, options)                  animate anything else in the scene, so it pauses with him
   me.nod(degrees, ms)                           nod along; me.unloop('_nod') stops it
   me.watch(box, start)                          run start() the first time box is in view; pause off screen
   me.followMouse(box, when)                     eyes follow the mouse, while when() is true

   A pose names only the parts that move. Angles are degrees, 0 hangs straight down, + is clockwise:
     armL armR (shoulder) foreL foreR (elbow) handL handR (wrist) thighL thighR shinL shinR footL footR
     torso head cupR (the headphone on his raised-hand side: 0 on the ear, -38 pushed off)
     root [x, y] moves all of him. Shown or not, 0 or 1: open shut (eyes), smile oh (mouth), thumb (if drawn).
   Character.plant(x, y) gives the root and leg angles that keep both feet where they are while his
   hips move, so he bends his knees instead of sliding. Character.reach(x, y, tilt) gives the raised-hand
   arm's angles that put his hand at x, y with whatever it holds upright (or tilted). REST is standing easy.
   To give him something to hold, draw it inside his handR group: 0, 0 is the wrist. */
(() => {
  const HIP = 184, GROUND = 271, FOOT = 12.2, BONE = 44, deg = r => Math.round(r * 1800 / Math.PI) / 10;

  // lift: how far the feet are off the ground
  function plant(x = 0, y = 0, lift = 0) {
    const leg = side => {
      const dx = side * FOOT - x, dy = GROUND - lift - HIP - y, reach = Math.min(1, Math.hypot(dx, dy) / (2 * BONE));
      const aim = deg(Math.atan2(-dx, dy)), bend = deg(Math.acos(reach));
      const thigh = aim - side * bend, shin = side * 2 * bend;
      return [thigh, shin, -(thigh + shin)];
    };
    const [l, r] = [leg(-1), leg(1)];
    return { root: [x, y], thighL: l[0], shinL: l[1], footL: l[2], thighR: r[0], shinR: r[1], footR: r[2] };
  }

  function reach(x, y, tilt = 0) {
    const UPPER = 40, LOWER = 34, dx = x, dy = y - 116, d = Math.min(UPPER + LOWER, Math.hypot(dx, dy));
    const aim = deg(Math.atan2(-dx, dy)), open = deg(Math.acos((UPPER ** 2 + d ** 2 - LOWER ** 2) / (2 * UPPER * d)));
    const elbow = deg(Math.acos((UPPER ** 2 + LOWER ** 2 - d ** 2) / (2 * UPPER * LOWER)));
    const arm = aim + open, fore = elbow - 180;
    return { armR: arm, foreR: fore, handR: tilt - arm - fore };
  }

  const REST = { ...plant(), torso: 0, head: 0, armR: -19, foreR: 10, handR: 0, armL: 52, foreL: -106, handL: 0, cupR: 0 };
  const EASE = {
    out: 'cubic-bezier(.2,.8,.3,1)', in: 'cubic-bezier(.5,0,.9,.5)', both: 'cubic-bezier(.45,0,.4,1)',
    over: 'cubic-bezier(.3,1.7,.5,1)'            // goes a little too far, then settles
  };
  const FACE = ['open', 'shut', 'smile', 'oh', 'thumb'];   // shown or not, instead of turned

  function Character(svg) {
    const parts = {}, loops = {}, running = new Set();
    let paused = false;
    svg.classList.add('is-live');
    svg.querySelectorAll('[data-j]').forEach(el => { parts[el.dataset.j] = el; });

    const style = (name, v) => FACE.includes(name) ? { opacity: v }
      : { transform: name === 'root' ? `translate(${v[0]}px, ${v[1]}px)` : `rotate(${v}deg)` };
    // Where a part is right now, even halfway through a move.
    const now = name => {
      const css = getComputedStyle(parts[name]);
      if (FACE.includes(name)) return +css.opacity;
      const m = new DOMMatrix(css.transform === 'none' ? '' : css.transform);
      return name === 'root' ? [m.e, m.f] : Math.atan2(m.b, m.a) * 180 / Math.PI;
    };
    const set = pose => { for (const name in pose) Object.assign(parts[name].style, style(name, pose[name])); };
    const track = anim => {
      running.add(anim);
      if (paused) anim.pause();
      return anim.finished.then(() => true, () => false).finally(() => running.delete(anim));
    };

    function play(clip) {
      const total = Math.max(...clip.map(([at, lasts]) => at + lasts)), moves = {};
      for (const [at, lasts, pose, ease = 'both'] of clip)
        for (const name in pose) (moves[name] ||= []).push({ at, lasts, to: pose[name], ease: EASE[ease] || ease });
      const done = Object.entries(moves).map(([name, list]) => {
        let from = now(name);
        const frames = [{ offset: 0, ...style(name, from) }];
        for (const m of list.sort((a, b) => a.at - b.at)) {
          const start = m.at / total, end = (m.at + m.lasts) / total;
          if (start > frames.at(-1).offset) frames.push({ offset: start, ...style(name, from) });
          frames.at(-1).easing = m.ease;
          frames.push({ offset: Math.min(1, end), ...style(name, from = m.to) });
        }
        if (frames.at(-1).offset < 1) frames.push({ offset: 1, ...style(name, from) });
        const anim = parts[name].animate(frames, { duration: total, fill: 'forwards' });
        return track(anim).then(ok => { if (ok) { set({ [name]: from }); anim.cancel(); } return ok; });
      });
      return Promise.all(done).then(all => all.every(Boolean));
    }

    const unloop = name => {
      const anim = loops[name], el = parts[name];
      if (!anim) return;
      const from = getComputedStyle(el).transform;
      delete loops[name];
      anim.cancel();
      track(el.animate([{ transform: from }, { transform: 'none' }], { duration: 180, easing: 'ease-out' }));
    };

    let turn = 0, busy = false;
    const me = {
      play, set, unloop,
      part: name => parts[name],
      wait: ms => track(svg.animate([], { duration: ms })),
      loop(name, frames, duration) { unloop(name); loops[name] = parts[name].animate(frames, { duration, iterations: Infinity }); track(loops[name]); },
      stop() {
        const pose = {};
        for (const name in parts) if (!name.startsWith('_') && !(name in loops)) pose[name] = now(name);
        for (const f of FACE) if (f in pose) pose[f] = Math.round(pose[f]);
        set(pose);
        for (const anim of [...running]) if (!Object.values(loops).includes(anim) && svg.contains(anim.effect.target)) anim.cancel();
      },
      pause(on) { paused = on; running.forEach(anim => on ? anim.pause() : anim.play()); svg.classList.toggle('is-away', on); },
      look(x, y) { parts._look.style.transform = `translate(${x * 3.4}px, ${y * 2.6}px)`; },
      move: (el, frames, options) => { const anim = el.animate(frames, options); track(anim); return anim; },
      busy: () => busy,
      async act(clips) {
        const mine = ++turn;
        busy = true;
        me.stop();
        for (const clip of clips) if (!await (typeof clip === 'function' ? clip() : play(clip)) || mine !== turn) return;
        busy = false;
      },
      nod(down, ms) {
        me.loop('_nod', [
          { transform: 'none', easing: 'cubic-bezier(.5,0,.7,.4)' },
          { transform: `translateY(${down * .5}px) rotate(${down}deg)`, offset: .38, easing: 'cubic-bezier(.2,.7,.4,1)' },
          { transform: `translateY(${down * -.08}px) rotate(${down * -.16}deg)`, offset: .8, easing: 'ease-in-out' },
          { transform: 'none' }], ms);
      },
      watch(box, start) {
        let met = false;
        me.pause(true);
        new IntersectionObserver(([entry]) => {
          me.pause(!(me.seen = entry.isIntersecting));
          // Most of it is in view, or it fills most of a short screen (a phone held sideways).
          if (!met && (entry.intersectionRatio >= .6 || entry.intersectionRect.height >= innerHeight * .5)) { met = true; start(); }
        }, { threshold: [0, .1, .2, .3, .4, .5, .6] }).observe(box);
      },
      followMouse(box, when = () => true) {
        if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        let queued = false, at;
        addEventListener('pointermove', e => {
          at = e;
          if (!me.seen || queued || e.pointerType !== 'mouse' || !when()) return;
          queued = true;
          requestAnimationFrame(() => {
            queued = false;
            if (!when()) return;
            const r = parts.head.getBoundingClientRect(), x = at.clientX - r.left - r.width / 2, y = at.clientY - r.top - r.height / 2;
            const far = Math.hypot(x, y) || 1, k = Math.min(1, far / 120);
            me.look(x / far * k, y / far * k);
          });
        }, { passive: true });
      }
    };
    return me;
  }
  window.Character = Object.assign(Character, { plant, reach, REST });
})();
