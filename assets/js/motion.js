/* Reusable scroll-story components. The markup for each is listed in motion.css.
   Nothing here is needed to read or use the page: without GSAP, or with reduced motion
   turned on, this file does nothing and the static layout stays. */
(() => {
  const root = document.documentElement;
  const all = (sel, el = document) => [...el.querySelectorAll(sel)];

  // Close the phone menu after a choice (works with or without motion).
  all('.nav-menu').forEach(menu => {
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
    menu.addEventListener('keydown', e => {
      if (e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); }
    });
  });

  if (!window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // Where in the scroll something plays: from share a to share b of the time its scene is
  // held in place, or the given positions when it isn't in a pinned scene.
  const during = (el, a, b, start, end) => {
    const at = share => {
      const scene = el.closest('.scene.is-pinned');
      return scene && `top+=${(scene.offsetHeight - scene.firstElementChild.offsetHeight) * share} ${navHeight()}px`;
    };
    return { start: () => at(a) || start, end: () => at(b) || end };
  };
  const navHeight = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;

  /* Each component sets itself up and returns a function that undoes it. GSAP's own
     animations are undone by gsap.matchMedia. */
  const components = {
    scene() {
      // Like the cards, a scene is only held if all of it fits on screen.
      const fit = () => all('[data-scene]').forEach(scene => {
        scene.classList.remove('is-pinned');
        scene.classList.toggle('is-pinned', scene.firstElementChild.offsetHeight <= innerHeight - navHeight());
      });
      fit();
      ScrollTrigger.addEventListener('refreshInit', fit);
      return () => { ScrollTrigger.removeEventListener('refreshInit', fit); all('[data-scene]').forEach(s => s.classList.remove('is-pinned')); };
    },

    drift() {
      const undo = all('[data-drift]').map(wall => {
        const copies = all('.drift-col', wall).map(col => {
          const track = col.querySelector('.drift-track');
          const copy = track.firstElementChild.cloneNode(true);
          track.append(copy);
          col.style.setProperty('--drift-time', (col.dataset.speed || 70) + 's');
          gsap.to(col, { yPercent: -(col.dataset.scroll || 6), ease: 'none',
            scrollTrigger: { trigger: wall, start: 'top top', end: 'bottom top', scrub: true } });
          return copy;
        });
        const seen = new IntersectionObserver(([e]) => wall.classList.toggle('is-offscreen', !e.isIntersecting));
        seen.observe(wall);
        const button = document.querySelector(`[data-drift-pause="${wall.id}"]`);
        const toggle = () => {
          const paused = wall.classList.toggle('is-paused');
          button.textContent = paused ? 'Play motion' : 'Pause motion';
        };
        button?.addEventListener('click', toggle);
        return () => { copies.forEach(c => c.remove()); seen.disconnect(); button?.removeEventListener('click', toggle); };
      });
      return () => undo.forEach(f => f());
    },

    slide() {
      all('[data-slide]').forEach(box => {
        const line = box.querySelector('.slide-line');
        gsap.fromTo(line, { x: () => innerWidth * .4 },
          { x: () => -Math.max(0, line.offsetWidth - innerWidth * .9), ease: 'none',
            scrollTrigger: { trigger: box, start: 'top 70%', end: 'bottom 90%', scrub: .4, invalidateOnRefresh: true } });
      });
    },

    tint() {
      const marks = all('[data-tint]');
      if (!marks.length) return;
      const seen = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) document.body.style.backgroundColor = e.target.dataset.tint;
      }), { rootMargin: '-50% 0px -49% 0px' });
      marks.forEach(m => seen.observe(m));
      return () => { seen.disconnect(); document.body.style.backgroundColor = ''; };
    },

    stack() {
      // Cards only stack on wide screens, and only if all of the card fits. On a phone they're all
      // different heights, so half-covered text would show behind the next one: they just scroll.
      const fit = () => all('.stack-item').forEach(item =>
        item.classList.toggle('is-sticky', innerWidth > 820 && item.offsetHeight <= innerHeight - 84));
      fit();
      all('[data-stack]').forEach(stack => {
        const items = all('.stack-item', stack);
        items.forEach((item, i) => item.style.setProperty('--i', i));
        items.slice(0, -1).forEach((item, i) => {
          gsap.to(item.querySelector('.stack-card'), { scale: () => item.classList.contains('is-sticky') ? .94 : 1, ease: 'none',
            scrollTrigger: { trigger: items[i + 1], start: 'top 85%', end: 'top 15%', scrub: true, invalidateOnRefresh: true } });
        });
      });
      ScrollTrigger.addEventListener('refreshInit', fit);
      return () => { ScrollTrigger.removeEventListener('refreshInit', fit); all('.stack-item').forEach(i => i.classList.remove('is-sticky')); };
    },

    draw() {
      all('[data-draw]').forEach(chart => {
        gsap.timeline({ defaults: { ease: 'none' },
          scrollTrigger: { trigger: chart.closest('.stack-item, [data-scene]') || chart, scrub: .4, invalidateOnRefresh: true,
            ...during(chart, 0, +chart.dataset.draw || .4, 'top 75%', 'top 25%') } })
          .fromTo(chart.querySelectorAll('[data-draw-wipe]'), { clipPath: 'inset(-5% 100% -5% 0%)' }, { clipPath: 'inset(-5% -1% -5% 0%)', duration: 1 })
          .fromTo(chart.querySelectorAll('[data-draw-note]'), { opacity: 0 }, { opacity: 1, duration: .2 });
      });
    },

    zoom() {
      const undo = all('[data-zoom]').map(frame => {
        const inner = frame.querySelector('.zoom-inner');
        const target = inner.querySelector('[data-zoom-target]');
        const box = document.createElement('div');
        box.className = 'zoom-box';
        inner.append(box);
        frame.classList.add('is-live');
        // Layout position inside .zoom-inner, ignoring any transforms.
        const spot = () => {
          let x = 0, y = 0;
          for (let el = target; el && el !== inner; el = el.offsetParent) { x += el.offsetLeft; y += el.offsetTop; }
          return { x, y, w: target.offsetWidth, h: target.offsetHeight };
        };
        const grow = () => Math.min(+frame.dataset.zoom || 1.35, frame.clientWidth * .95 / (spot().w + 12));
        const story = gsap.timeline({ defaults: { ease: 'power1.inOut' },
          // Inside a stack or scene, follow that: the frame itself stops moving once it sticks.
          scrollTrigger: { trigger: frame.closest('.stack-item, [data-scene]') || frame, scrub: .5, invalidateOnRefresh: true,
            ...during(frame, .45, 1, 'top 50%', 'top 120px') } })
          .fromTo(box, { x: 0, y: 0, width: () => inner.offsetWidth, height: () => inner.offsetHeight, opacity: 0 },
            { x: () => spot().x - 6, y: () => spot().y - 6, width: () => spot().w + 12, height: () => spot().h + 12, opacity: 1 }, 0)
          .fromTo(inner, { scale: 1 }, { scale: grow,
            transformOrigin: () => {
              // Bring the target to the middle, left to right, without showing past the edges.
              const s = spot(), k = grow(), w = inner.offsetWidth;
              const x = Math.min(w, Math.max(0, ((s.x + s.w / 2) * k - w / 2) / (k - 1 || 1)));
              return `${x}px ${s.y + s.h / 2}px`;
            } }, .25);
        // In a scene there's room to hold on the detail, then pull back to the whole picture.
        if (frame.closest('[data-scene]')) story.to(inner, { scale: 1 }, 1.35);
        return () => { box.remove(); frame.classList.remove('is-live'); };
      });
      return () => undo.forEach(f => f());
    },

    smooth() {
      if (!window.Lenis) return;
      const lenis = new Lenis();            // touch screens keep their native scrolling
      lenis.on('scroll', ScrollTrigger.update);
      const tick = t => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      const jump = e => {
        const link = e.target.closest('a[href^="#"]');
        const to = link && document.getElementById(link.hash.slice(1));
        if (!to || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        history.pushState(null, '', link.hash);
        lenis.scrollTo(to, { offset: -navHeight() });
        to.setAttribute('tabindex', '-1');
        to.focus({ preventScroll: true });
      };
      document.addEventListener('click', jump);
      return () => { document.removeEventListener('click', jump); gsap.ticker.remove(tick); lenis.destroy(); };
    }
  };

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    root.classList.add('motion');
    const undo = Object.values(components).map(start => start()).filter(Boolean);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => { undo.forEach(f => f()); root.classList.remove('motion'); };
  });
})();
