/* COLD ROW site v2 · Three Worlds. Own scroll engine (no libraries, no tracking, nothing fetched from
   anyone else until the visitor asks). Reduce motion: the muted hero loop still plays (it doesn't move the page);
   no drift, no scrub. Save-Data: no loops until tapped. Either way the page stays
   rich: slow opacity crossfades between our stills, the sky still changes colour, sound still plays. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const tall = () => matchMedia('(max-aspect-ratio: 3/4)').matches;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  let calm = false;                                  /* the "Pause visuals" button */
  const motion = () => !reduce && !calm;
  const loops = () => motion() && !saveData;
  if (reduce) root.classList.add('rm');

  /* ---------- the night passes (signature move): sky colours + the clock, in words ---------- */
  const SKY = {
    motel: [['#4a2240', '#d9774a'], ['#04060e', '#101934'], ['#26355a', '#e9a85c']],
    post: [['#0e1726', '#223552'], ['#0b1220', '#2a2a33'], ['#1a2436', '#6a4524']],
    aisle: [['#05080d', '#1a2c40'], ['#070b10', '#18222e'], ['#140d08', '#5a3414']],
  };
  const CLOCK = {
    aisle: ['Cold aisle', 'Between the racks', 'Warm end'],
    post: ['Sorted', 'Franked', 'Delivered'],
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
  const clockEl = $('[data-clock]');
  const motelTime = (p) => {
    const m = Math.round(19 * 60 + 52 + p * (10 * 60 - 4)) % (24 * 60);
    const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
    const tag = p < 0.1 ? ' · last light' : p > 0.9 ? ' · first light' : (p > 0.42 && p < 0.6 ? ' · Room 12' : '');
    return `${(h % 12) || 12}:${mm} ${h < 12 ? 'am' : 'pm'}${tag}`;
  };
  let world = root.dataset.world;
  let lastP = -1;
  const sky = (force) => {
    const span = document.documentElement.scrollHeight - innerHeight;
    const p = span > 0 ? clamp(scrollY / span) : 0;
    if (!force && Math.abs(p - lastP) < 0.002) return;
    lastP = p;
    const s = SKY[world] || SKY.motel;
    const [a, b, t] = p < 0.5 ? [s[0], s[1], p * 2] : [s[1], s[2], (p - 0.5) * 2];
    root.style.setProperty('--s1', mix(a[0], b[0], t));
    root.style.setProperty('--s2', mix(a[1], b[1], t));
    if (clockEl) clockEl.textContent = world === 'motel' ? motelTime(p) : CLOCK[world][p < 0.34 ? 0 : p < 0.8 ? 1 : 2];
  };

  /* ---------- hero: layered art. The ambient loop is muted and stays put (no drift, no zoom), so it plays
     in every mode, reduce motion included (Andrew, 8 Dec: he saw no motion at all). Only scroll-linked drift
     respects reduce motion. If the browser blocks play (iPhone Low Power, Save-Data), a clear button offers it. */
  const panels = $$('[data-panel]');
  const calmBtn = $('.calm');
  const offer = () => {
    if (!calmBtn) return;
    calm = true;
    calmBtn.hidden = false;
    calmBtn.classList.add('nudge');
    calmBtn.setAttribute('aria-pressed', 'true');
    calmBtn.textContent = '▶ Play visuals';
  };
  const wake = (p) => {
    $$('img[data-src]', p).forEach((im) => { im.srcset = im.dataset.srcset; im.src = im.dataset.src; im.removeAttribute('data-src'); });
    const v = $('video.loop', p);
    if (!v) return;
    const framed = !tall() && !v.dataset.srcWide && !!v.dataset.frame;
    const src = tall() ? v.dataset.srcTall : (v.dataset.srcWide || (framed ? v.dataset.srcTall : null));
    v.classList.toggle('framed', framed);
    if (!src) return;
    if (calm) return;
    if (saveData) { offer(); return; }
    v.muted = true;
    if (!v.src) { v.src = src; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); }
    const pr = v.play();
    if (pr) pr.then(() => v.classList.add('on')).catch(() => offer());
  };
  const sleep = (p) => { const v = $('video.loop', p); if (v && v.src) { v.pause(); } };
  const active = () => panels.find((p) => p.dataset.panel === world);
  setInterval(() => {
    const p = active();
    if (!p || calm || document.hidden) return;
    const v = $('video.loop.on', p);
    if (v && !v.paused && !v.classList.contains('framed')) return;   /* a full-bleed loop is the motion; stills rest */
    const shots = $$('.shot', p);
    if (shots.length < 2) return;
    const i = shots.findIndex((s) => s.classList.contains('on'));
    shots[i].classList.remove('on');
    shots[(i + 1) % shots.length].classList.add('on');
  }, 7000);

  const setWorld = (k, push) => {
    if (!SKY[k]) return;
    world = k;
    root.dataset.world = k;
    panels.forEach((p) => {
      const on = p.dataset.panel === k;
      p.classList.toggle('on', on);
      p.inert = !on;
      on ? wake(p) : sleep(p);
    });
    $$('[data-world-pick]').forEach((a) => {
      const on = a.dataset.worldPick === k;
      a.setAttribute('aria-pressed', String(on));
      $('.here', a).textContent = on ? 'You are here' : 'Visit';
    });
    if (push) history.replaceState(null, '', `?world=${k}`);
    sky(true);
  };
  const asked = new URLSearchParams(location.search).get('world');
  setWorld(SKY[asked] ? asked : world, false);
  $$('[data-world-pick]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); setWorld(a.dataset.worldPick, true);
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }));

  const hero = $('.hero');
  if (hero) {
    new IntersectionObserver(([en]) => { const p = active(); if (!p) return; en.isIntersecting ? wake(p) : sleep(p); }).observe(hero);
  }
  if (calmBtn) {
    calmBtn.addEventListener('click', () => {
      calmBtn.classList.remove('nudge');
      calm = !calm;
      root.classList.toggle('calm', calm);
      calmBtn.setAttribute('aria-pressed', String(calm));
      calmBtn.textContent = calm ? 'Play visuals' : 'Pause visuals';
      const p = active();
      if (p) { calm ? sleep(p) : wake(p); }
      if (calm) $$('video.loop', p).forEach((v) => v.classList.remove('on'));
    });
  }

  /* ---------- story: the lines assemble when they come into view ---------- */
  const lines = $$('.assemble .ln');
  if (lines.length) {
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (!en.isIntersecting) return;
      lines.forEach((l, i) => setTimeout(() => l.classList.add('on'), reduce ? 0 : i * 380));
      io.disconnect();
    }), { threshold: 0.35 });
    io.observe(lines[0].closest('h2'));
  }

  /* ---------- the stamp: scroll franks the date (scrubbed clip). Reduce motion: the poster shows the date ---------- */
  const scrubs = $$('[data-scrub]').map((act) => ({ act, v: $('video', act), cur: 0, ready: false }));
  const loadScrub = (s) => {
    if (!s.v || s.v.src || !loops()) return;
    s.v.src = tall() ? s.v.dataset.srcTall : s.v.dataset.srcWide;
    s.v.addEventListener('loadedmetadata', () => { s.ready = true; }, { once: true });
    s.v.load();
  };
  const near = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { const s = scrubs.find((x) => x.act === en.target); if (s) loadScrub(s); near.unobserve(en.target); }
  }), { rootMargin: '100% 0px' });
  scrubs.forEach((s) => near.observe(s.act));
  addEventListener('touchstart', () => scrubs.forEach((s) => {
    if (s.v && s.v.src) { const p = s.v.play(); if (p) p.then(() => s.v.pause()).catch(() => {}); }
  }), { once: true, passive: true });
  const progress = (el) => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height)); };

  /* ---------- one frame loop for everything scroll-driven ---------- */
  const tick = () => {
    sky(false);
    if (motion()) {
      scrubs.forEach((s) => {
        if (!s.ready || s.act.offsetParent === null) return;
        const target = progress(s.act) * Math.max(0, s.v.duration - 0.05);
        s.cur += (target - s.cur) * 0.18;
        if (Math.abs(s.v.currentTime - s.cur) > 0.02 && !s.v.seeking) s.v.currentTime = s.cur;
      });
      if (hero) {
        const h = clamp(scrollY / hero.offsetHeight);
        root.style.setProperty('--drift', `${(h * 60).toFixed(1)}px`);
        root.style.setProperty('--lift', `${(-h * 40).toFixed(1)}px`);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  /* ---------- the peak: press play, the reception bell rings once, the song plays here ---------- */
  let ctx = null, audio = null, curBtn = null;
  const bell = () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + 0.02, out = ctx.createGain();
      out.gain.value = 0.22; out.connect(ctx.destination);
      [[2350, 1, 1.9], [5450, 0.38, 0.9], [9160, 0.2, 0.45], [1175, 0.1, 1.2]].forEach(([f, a, d]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(a, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
      });
    } catch (e) { /* no sound card, no bell */ }
  };
  const bar = $('.playbar');
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const label = (b, playing) => {
    if (!b.dataset.label) b.dataset.label = b.textContent;
    b.textContent = playing ? '❚❚ Pause' : b.dataset.label;
    b.setAttribute('aria-pressed', String(playing));
  };
  const sync = () => {
    const playing = audio && !audio.paused;
    $$('[data-play]').forEach((b) => label(b, playing && b.dataset.play === curBtn.dataset.play));
    root.classList.toggle('lit', !!playing);
    if (bar) {
      $('.pb-toggle', bar).textContent = playing ? '❚❚' : '▶';
      $('.pb-toggle', bar).setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }
  };
  if (bar) {
    $('.pb-toggle', bar).addEventListener('click', () => { if (!audio) return; audio.paused ? audio.play() : audio.pause(); });
  }
  $$('[data-play]').forEach((b) => b.addEventListener('click', () => {
    if (audio && curBtn && curBtn.dataset.play === b.dataset.play) { audio.paused ? audio.play() : audio.pause(); return; }
    if (audio) { audio.pause(); audio = null; }
    curBtn = b;
    bell();
    root.classList.add('lit');
    audio = new Audio(b.dataset.play);
    audio.preload = 'auto';
    ['play', 'pause', 'ended'].forEach((ev) => audio.addEventListener(ev, sync));
    audio.addEventListener('timeupdate', () => { if (bar) $('.pb-time', bar).textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration || 45)}`; });
    if (bar) {
      bar.hidden = false;
      $('.pb-title', bar).textContent = b.dataset.title;
      $('.pb-full', bar).href = b.dataset.full;
    }
    setTimeout(() => { const pr = audio && audio.play(); if (pr) pr.catch(() => sync()); }, 650);   /* let the bell ring first */
    sync();
  }));

  /* ---------- Spotify / YouTube players: load only when the visitor asks ---------- */
  $$('[data-embed]').forEach((b) => b.addEventListener('click', () => {
    const slot = b.parentElement.nextElementSibling;
    const f = document.createElement('iframe');
    f.src = b.dataset.embed;
    f.className = b.dataset.kind;
    f.title = b.dataset.kind === 'spotify' ? 'Spotify player' : 'YouTube video';
    f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    if (audio) audio.pause();
    slot.replaceChildren(f);
    b.remove();
  }));

}
