/* Gemarius McClain site (index.html).
   [data-in]        gets .in the first time it is 15% on screen.
   a[data-lb]       opens its href in the lightbox; arrows / keys / swipes cycle through the page's data-lb links.
   [data-speed]     drifts with scroll (translateY = speed × distance from the viewport centre), desktop only.
   .player + [data-play]  film picker: a button with data-play="<YouTube id>" loads that film into the player
                    (youtube-nocookie, only after a click) and marks itself "Now playing".
   [data-hscroll]   a tall section whose sticky child's .track slides sideways as you scroll through it (desktop). */
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 901px)');

  /* ---- In view ---- */
  const els = $$('[data-in]');
  if (still || !('IntersectionObserver' in window)) els.forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .15 });
    els.forEach(e => io.observe(e));
  }

  /* ---- Film player ---- */
  $$('.player').forEach(player => {
    const scope = player.closest('section') || document;
    const btns = $$('[data-play]', scope);
    const frame = player.querySelector('.player-frame');
    const label = player.querySelector('.player-now');
    const load = (b, auto) => {
      btns.forEach(x => { x.classList.toggle('on', auto && x === b); x.setAttribute('aria-pressed', auto && x === b); });
      if (label) label.textContent = b.dataset.title;
      if (!auto) { // poster + play button until someone presses play
        frame.innerHTML = `<button class="player-start" aria-label="Play ${b.dataset.title}"><img src="${b.dataset.poster}" alt=""><span class="player-btn"><i></i>Play</span></button>`;
        frame.querySelector('button').addEventListener('click', () => load(b, true));
        return;
      }
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.play}?autoplay=1&rel=0&modestbranding=1&playsinline=1"
        title="${b.dataset.title}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    };
    btns.forEach(b => b.addEventListener('click', () => {
      load(b, true);
      const r = player.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) player.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    }));
    if (btns[0]) load(btns[0], false);
  });

  /* ---- Lightbox ---- */
  const links = $$('a[data-lb]');
  if (links.length) {
    const box = document.createElement('div');
    box.className = 'lb'; box.hidden = true;
    box.innerHTML = '<button class="lb-x" aria-label="Close">&times;</button><button class="lb-p" aria-label="Previous">&#8249;</button>'
      + '<img alt=""><button class="lb-n" aria-label="Next">&#8250;</button>';
    document.body.append(box);
    const img = box.querySelector('img'); let i = 0;
    // A photo swapped in the client editor keeps its old href: open the thumb's largest srcset file instead.
    const base = s => (s || '').replace(/^.*\//, '').replace(/(-\d+)?\.\w+$/, '');
    const full = a => { const t = a.querySelector('img'); if (!t || base(t.getAttribute('src')) === base(a.getAttribute('href'))) return a.href;
      const best = (t.getAttribute('srcset') || '').split(',').map(x => x.trim().split(/\s+/)).filter(x => x[0]).sort((p, q) => parseInt(q[1]) - parseInt(p[1]))[0];
      return new URL(best ? best[0] : t.getAttribute('src'), location.href).href; };
    const show = n => { i = (n + links.length) % links.length; img.src = full(links[i]); img.alt = links[i].querySelector('img')?.alt || ''; };
    const close = () => { box.hidden = true; document.documentElement.style.overflow = ''; };
    links.forEach((a, n) => a.addEventListener('click', e => {
      e.preventDefault(); show(n); box.hidden = false; document.documentElement.style.overflow = 'hidden';
    }));
    box.addEventListener('click', e => { if (e.target === box || e.target.classList.contains('lb-x')) close(); });
    box.querySelector('.lb-p').addEventListener('click', () => show(i - 1));
    box.querySelector('.lb-n').addEventListener('click', () => show(i + 1));
    addEventListener('keydown', e => {
      if (box.hidden) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(i - 1); else if (e.key === 'ArrowRight') show(i + 1);
    });
    let x0 = null;
    box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
    });
  }

  /* ---- Scroll: parallax + sideways strip ---- */
  const drift = $$('[data-speed]');
  const hs = $$('[data-hscroll]');
  if ((drift.length || hs.length) && !still) {
    let ticking = false;
    const run = () => {
      ticking = false;
      const mid = innerHeight / 2;
      drift.forEach(el => {
        if (!wide.matches) { el.style.transform = ''; return; }
        const r = el.parentElement.getBoundingClientRect();
        const d = (r.top + r.height / 2) - mid;
        el.style.transform = `translate3d(0, ${(-d * +el.dataset.speed).toFixed(1)}px, 0)`;
      });
      hs.forEach(sec => {
        const track = sec.querySelector('.track');
        if (!wide.matches) { track.style.transform = ''; return; }
        const r = sec.getBoundingClientRect();
        const run = sec.offsetHeight - innerHeight;
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, run)));
        const max = track.scrollWidth - track.parentElement.clientWidth;
        track.style.transform = `translate3d(${(-p * Math.max(0, max)).toFixed(1)}px, 0, 0)`;
      });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener('resize', run); run();
  }
})();
