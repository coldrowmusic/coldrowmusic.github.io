/* COLD ROW site: scroll engine (own code, scroll-craft method: dense-keyframe MP4 scrubbed by scroll,
   sticky stages, posters until a clip is near, nothing fetched under reduced motion or Save-Data). */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const tall = () => matchMedia('(max-aspect-ratio: 3/4)').matches;
  const wide = () => matchMedia('(min-width: 861px)').matches;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const progress = (el) => {
    const r = el.getBoundingClientRect();
    const span = r.height - innerHeight;
    return span > 0 ? clamp(-r.top / span) : clamp((innerHeight - r.top) / (innerHeight + r.height));
  };

  /* motorway light streaks behind the hero copy */
  const road = document.querySelector('.road');
  if (road && !reduce) {
    let h = '';
    for (let i = 0; i < 12; i++) {
      h += `<i class="${i % 2 ? 't' : 's'}" style="top:${10 + i * 6.5}%;animation-duration:${10 + (i * 7) % 11}s;animation-delay:-${(i * 3.3) % 10}s;opacity:${0.18 + (i % 4) * 0.12}"></i>`;
    }
    road.innerHTML = h;
  }

  /* scrubbed clips */
  const scrubs = [...document.querySelectorAll('[data-scrub]')].map((act) => {
    const v = act.querySelector('video');
    if (v && tall() && v.dataset.posterTall) v.poster = v.dataset.posterTall;
    return { act, v, cur: 0, ready: false };
  });
  const load = (s) => {
    if (!s.v || s.v.src || reduce || saveData) return;
    s.v.src = tall() ? s.v.dataset.srcTall : s.v.dataset.srcWide;
    s.v.addEventListener('loadedmetadata', () => { s.ready = true; }, { once: true });
    s.v.load();
  };
  const near = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { const s = scrubs.find((x) => x.act === en.target); if (s) load(s); near.unobserve(en.target); }
  }), { rootMargin: '100% 0px' });
  scrubs.forEach((s) => near.observe(s.act));
  /* iOS only allows seeking after a user gesture has touched the video once */
  const unlock = () => { scrubs.forEach((s) => { if (s.v && s.v.src) { const p = s.v.play(); if (p) p.then(() => s.v.pause()).catch(() => {}); } }); };
  addEventListener('touchstart', unlock, { once: true, passive: true });

  /* story: lines assemble, the night warms */
  const story = document.querySelector('[data-pin]');
  const lines = story ? [...story.querySelectorAll('.ln')] : [];
  if (story && (reduce || !wide())) {
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (en.isIntersecting) { lines.forEach((l, i) => setTimeout(() => l.classList.add('on'), reduce ? 0 : i * 350)); story.style.setProperty('--warm', 1); io.disconnect(); }
    }), { threshold: 0.3 });
    io.observe(story);
  }

  /* releases rail: scroll pans it on desktop; arrows everywhere */
  const rail = document.querySelector('[data-rail]');
  const track = rail && rail.querySelector('.track');
  if (rail) {
    rail.querySelectorAll('.arrows button').forEach((b) => b.addEventListener('click', () => {
      const step = track.querySelector('.rel').getBoundingClientRect().width + 24;
      const dir = Number(b.dataset.dir);
      if (wide() && !reduce) {
        const total = track.scrollWidth - track.clientWidth;
        const room = rail.offsetHeight - innerHeight;
        scrollBy({ top: dir * (step / Math.max(total, 1)) * room, behavior: 'smooth' });
      } else {
        track.scrollBy({ left: dir * step, behavior: reduce ? 'auto' : 'smooth' });
      }
    }));
  }

  /* one frame loop for everything scroll-driven */
  const tick = () => {
    scrubs.forEach((s) => {
      if (!s.ready) return;
      const r = s.act.getBoundingClientRect();
      if (r.bottom < -innerHeight || r.top > innerHeight * 2) return;
      const target = progress(s.act) * Math.max(0, s.v.duration - 0.05);
      s.cur += (target - s.cur) * 0.18;
      if (Math.abs(s.v.currentTime - s.cur) > 0.02 && !s.v.seeking) s.v.currentTime = s.cur;
    });
    if (!reduce && wide()) {
      if (story) {
        const p = progress(story);
        story.style.setProperty('--warm', p.toFixed(3));
        lines.forEach((l, i) => l.classList.toggle('on', p > 0.08 + i * 0.16));
      }
      if (track) {
        const total = track.scrollWidth - track.clientWidth;
        track.style.transform = `translateX(${-progress(rail) * Math.max(0, total)}px)`;
      }
    }
    requestAnimationFrame(tick);
  };
  if (!reduce) requestAnimationFrame(tick);

  /* click-to-load players (nothing from Spotify/YouTube until the visitor asks) */
  document.querySelectorAll('.player').forEach((p) => p.querySelector('button').addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = p.dataset.embed;
    f.title = p.dataset.kind === 'spotify' ? 'Spotify player' : 'YouTube video';
    f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    f.loading = 'lazy';
    p.replaceChildren(f);
  }));
}
