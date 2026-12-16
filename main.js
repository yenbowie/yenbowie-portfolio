(() => {
  const $ = s => document.querySelector(s);
  const pad = n => String(n).padStart(3, '0');
  const works = window.WORKS.map((w, i) => ({ ...w, no: i + 1 }));
  const total = pad(works.length);
  const label = w => w.title || 'Untitled';
  const EASE = 'cubic-bezier(.7,0,.2,1)';
  const fine = matchMedia('(pointer: fine)').matches;

  const slitsEl = $('#slits');
  const indexEl = $('#index');
  let order = works.slice();

  $('#introCount').textContent = `001—${total}`;
  $('#aboutCount').textContent = total;

  /* ---------- build ---------- */
  works.forEach(w => {
    const li = document.createElement('li');
    li.className = 'slit';
    li.style.setProperty('--color', w.color);
    li.innerHTML =
      `<button class="slit__box" data-cursor="Open" aria-label="Open ${pad(w.no)} ${label(w)}">` +
      `<img src="img/thumb/${w.id}.webp" alt="" loading="${w.no <= 20 ? 'eager' : 'lazy'}" decoding="async"></button>` +
      `<span class="slit__cap"><b>${pad(w.no)}</b><em>${label(w)}</em></span>`;
    li.querySelector('button').addEventListener('click', () => openViewer(w));
    w.slit = li;
    slitsEl.append(li);

    const row = document.createElement('li');
    row.className = 'row';
    row.innerHTML =
      `<button data-cursor="Open"><span>${pad(w.no)}</span><span class="row__title">${label(w)}</span>` +
      `<span class="row__size">${w.w} × ${w.h}</span>` +
      `<span class="row__color"><i style="background:${w.color}"></i>${w.color}</span></button>`;
    const btn = row.querySelector('button');
    btn.addEventListener('click', () => openViewer(w));
    btn.addEventListener('pointerenter', () => showPreview(w));
    btn.addEventListener('pointerleave', hidePreview);
    w.row = row;
    indexEl.append(row);
  });

  const spec = (el, list, make) => { el.innerHTML = ''; list.forEach(w => el.append(make(w))); };
  spec($('#ftSpec'), works.slice().sort((a, b) => b.lum - a.lum), w => {
    const i = document.createElement('i');
    i.style.background = w.color;
    return i;
  });

  /* ---------- loop: footer film strip ---------- */
  function makeLoop(el, list, render, speed) {
    const track = el.querySelector('.marquee__track');
    for (let copy = 0; copy < 2; copy++) list.forEach(w => {
      const b = render(w);
      b.dataset.cursor = 'Open';
      if (copy) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
      b.addEventListener('click', () => openViewer(w, b));
      track.append(b);
    });
    const fit = () => track.style.setProperty('--dur', (track.scrollWidth / 2 / speed).toFixed(1) + 's');
    fit();
    addEventListener('resize', fit);
    document.fonts.ready.then(fit);
  }
  makeLoop($('#filmLoop'), works, w => {
    const b = document.createElement('button');
    b.className = 'loop-film';
    b.style.setProperty('--color', w.color);
    b.setAttribute('aria-label', `Open ${pad(w.no)} ${label(w)}`);
    b.innerHTML = `<img src="img/thumb/${w.id}.webp" alt="" loading="lazy" decoding="async">`;
    return b;
  }, 32);

  /* ---------- stagger by column ---------- */
  const setDelays = () => {
    const cols = getComputedStyle(slitsEl).gridTemplateColumns.split(' ').length;
    order.forEach((w, i) => w.slit.style.setProperty('--d', i % cols));
  };
  setDelays();
  addEventListener('resize', setDelays);

  /* ---------- loader ---------- */
  const first = works.slice(0, 20).map(w => w.slit.querySelector('img'));
  let loaded = 0;
  let isReady = false; // declared before the first tick: cached images can finish synchronously
  const tick = () => {
    loaded++;
    const p = Math.min(1, loaded / first.length);
    $('#loadNum').textContent = pad(Math.round(p * 100));
    $('#loadBar').style.transform = `scaleX(${p})`;
    if (p >= 1) ready();
  };
  first.forEach(img => (img.complete ? tick() : (img.onload = img.onerror = tick)));
  setTimeout(ready, 5000);

  function ready() {
    if (isReady) return;
    isReady = true;
    setTimeout(() => {
      document.body.classList.add('is-ready');
      order.forEach(w => io.observe(w.slit));
    }, 450);
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  // back from the games page: the pixel transition replaces the loader
  if (window.pixelArrived) { document.body.classList.add('no-loader'); ready(); }

  /* ---------- scroll parallax ---------- */
  let ticking = false;
  const parallax = () => {
    ticking = false;
    if (slitsEl.hidden) return;
    const vh = innerHeight;
    for (const w of works) {
      const r = w.slit.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const p = Math.max(-1, Math.min(1, ((r.top + r.height / 2) / vh) * 2 - 1));
      w.slit.style.setProperty('--p', p.toFixed(3));
    }
  };
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { parallax(); scrollFilms(); headerState(); });
  }, { passive: true });
  parallax();

  /* ---------- clock ---------- */
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const clock = () => { $('#clock').textContent = fmt.format(new Date()); };
  clock();
  setInterval(clock, 1000);

  /* ---------- view switch ---------- */
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.view;
    document.querySelectorAll('[data-view]').forEach(x => x.classList.toggle('is-on', x === b));
    slitsEl.hidden = v !== 'slit';
    indexEl.hidden = v !== 'index';
    hidePreview();
    parallax();
    $('#works').scrollIntoView();
  }));

  /* ---------- order: number / tone (FLIP) ---------- */
  let byTone = false;
  $('#orderBtn').addEventListener('click', () => {
    byTone = !byTone;
    $('#orderLabel').textContent = byTone ? 'Tone' : 'No.';
    order = byTone ? works.slice().sort((a, b) => b.lum - a.lum) : works.slice();
    const before = new Map(order.map(w => [w, w.slit.getBoundingClientRect()]));
    order.forEach(w => { slitsEl.append(w.slit); indexEl.append(w.row); });
    setDelays();
    const vh = innerHeight;
    order.forEach(w => {
      const a = before.get(w);
      const b = w.slit.getBoundingClientRect();
      if ((a.bottom < 0 || a.top > vh) && (b.bottom < 0 || b.top > vh)) return;
      w.slit.animate(
        [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }],
        { duration: 1100, easing: EASE, delay: Math.random() * 140, fill: 'backwards' }
      );
    });
    parallax();
  });

  /* ---------- index hover preview ---------- */
  const preview = $('#preview');
  const previewImg = preview.querySelector('img');
  function showPreview(w) {
    if (!fine) return;
    previewImg.src = `img/thumb/${w.id}.webp`;
    preview.classList.add('is-on');
  }
  function hidePreview() { preview.classList.remove('is-on'); }

  /* ---------- cursor ---------- */
  const cursor = $('#cursor');
  const cLabel = cursor.querySelector('span');
  let mx = -100, my = -100, cx = mx, cy = my, px = mx, py = my;
  if (fine) {
    document.documentElement.classList.add('has-cursor');
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor]');
      cursor.classList.toggle('is-label', !!t);
      if (t) cLabel.textContent = t.dataset.cursor;
    });
    (function loop() {
      cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
      px += (mx - px) * 0.12; py += (my - py) * 0.12;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      preview.style.transform = `translate(${px + 28}px, ${py - preview.offsetHeight / 2}px)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- viewer ---------- */
  const viewer = $('#viewer');
  const vImg = $('#vImg');
  const vSpec = $('#vSpec');
  let cur = null;
  let busy = false;

  // with the Info panel open (desktop), the work fits in the space left of it.
  // Open by default on desktop; on phones it would cover the work, so it starts closed there.
  let noteOpen = innerWidth > 640;
  const noteSide = () => (noteOpen && innerWidth > 640 ? Math.min(360, innerWidth * .86) : 0);
  function fitRect(w) {
    const mx = innerWidth < 640 ? 16 : 72, side = noteSide();
    const top = 64, bottom = innerWidth < 640 ? 80 : 96;
    const aw = innerWidth - side - mx * 2, ah = innerHeight - top - bottom;
    const s = Math.min(aw / w.w, ah / w.h);
    const width = w.w * s, height = w.h * s;
    return { left: (innerWidth - side - width) / 2, top: top + (ah - height) / 2, width, height };
  }
  function fillNote(panel, no, title, text, meta) {
    panel.querySelector('.note__no').textContent = no;
    panel.querySelector('.note__title').textContent = title;
    const t = panel.querySelector('.note__text');
    t.textContent = text;
    t.hidden = !text;
    panel.querySelector('.note__meta').innerHTML = meta.filter(m => m[1])
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  function place(w, el = vImg) {
    const r = fitRect(w);
    Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    return r;
  }

  // transform + clip that make the viewer image (rect r) sit on a visible band of height `band` centred in rect b
  function frame(b, band, r) {
    const s = b.width / r.width;
    const dx = b.left + b.width / 2 - (r.left + r.width / 2);
    const dy = b.top + b.height / 2 - (r.top + r.height / 2);
    const iy = Math.max(0, (r.height - band / s) / 2);
    return { transform: `translate(${dx}px, ${dy}px) scale(${s})`, clipPath: `inset(${iy}px 0px ${iy}px 0px)` };
  }
  function slitFrame(w, r) {
    const b = w.slit.querySelector('.slit__box').getBoundingClientRect();
    const cs = getComputedStyle(w.slit);
    const open = w.slit.matches(':hover') ? parseFloat(cs.getPropertyValue('--open')) : (1 - (16 / 9) / parseFloat(cs.getPropertyValue('--ratio'))) / 2;
    return frame(b, b.height * (1 - 2 * open), r);
  }
  // footer film thumbs fly open from their own box
  function originFrame(el, r) {
    const b = el.getBoundingClientRect();
    return frame(b, b.height, r);
  }
  const flat = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px)' };
  const slitVisible = w => {
    if (slitsEl.hidden) return false;
    const r = w.slit.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  };

  function setSrc(w) {
    vImg.src = `img/thumb/${w.id}.webp`;
    const full = new Image();
    full.src = `img/full/${w.id}.webp`;
    full.decode().then(() => { if (cur === w) vImg.src = full.src; }).catch(() => {});
  }

  function setMeta(w) {
    $('#vNo').textContent = `${pad(w.no)} / ${total}`;
    $('#vTitle').textContent = label(w);
    $('#vSize').textContent = `${w.w} × ${w.h}`;
    vSpec.querySelectorAll('button').forEach(b => b.classList.toggle('is-cur', b._w === w));
    fillNote($('#vNote'), `${pad(w.no)} / ${total}`, label(w), w.note,
      [['Size', `${w.w} × ${w.h}`], ['Tone', `<i style="background:${w.color}"></i>${w.color}`]]);
  }

  function buildSpec() {
    spec(vSpec, order, w => {
      const b = document.createElement('button');
      b._w = w;
      b.style.setProperty('--color', w.color);
      b.setAttribute('aria-label', `${pad(w.no)} ${label(w)}`);
      b.addEventListener('pointerenter', () => { $('#vHover').textContent = `${pad(w.no)} — ${label(w)}`; });
      b.addEventListener('pointerleave', () => { $('#vHover').textContent = '← → / Esc'; });
      b.addEventListener('click', () => show(w, 1));
      return b;
    });
  }

  function openViewer(w, origin) {
    if (busy || cur) return;
    busy = true;
    cur = w;
    buildSpec();
    setMeta(w);
    setSrc(w);
    const r = place(w);
    document.body.classList.add('is-locked');
    viewer.classList.add('is-open');
    viewer.setAttribute('aria-hidden', 'false');
    hidePreview();
    const from = origin ? originFrame(origin, r) : slitVisible(w) ? slitFrame(w, r) : null;
    const anim = from
      ? vImg.animate([from, flat], { duration: 1000, easing: EASE })
      : vImg.animate([{ clipPath: 'inset(50% 0px 50% 0px)' }, { clipPath: 'inset(0% 0px 0% 0px)' }], { duration: 900, easing: EASE });
    w.slit.classList.add('is-lifted');
    anim.onfinish = () => { busy = false; viewer.classList.add('is-ui'); };
  }

  function closeViewer() {
    if (busy || !cur) return;
    busy = true;
    const w = cur;
    viewer.classList.remove('is-ui');
    const r = place(w);
    const done = () => {
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-locked');
      w.slit.classList.remove('is-lifted');
      vImg.removeAttribute('src');
      cur = null;
      busy = false;
    };
    viewer.classList.remove('is-open'); // fades the backdrop while the image flies back
    viewer.style.visibility = 'visible';
    const anim = slitVisible(w)
      ? vImg.animate([flat, slitFrame(w, r)], { duration: 900, easing: EASE, fill: 'forwards' })
      : vImg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
    anim.onfinish = () => {
      viewer.style.visibility = '';
      anim.cancel();
      done();
    };
  }

  function show(w, dir) {
    if (busy || !cur || w === cur) return;
    cur.slit.classList.remove('is-lifted');
    cur = w;
    w.slit.classList.add('is-lifted');
    // keep the page behind in sync so closing flies back to the right slit
    if (!slitsEl.hidden) {
      const r = w.slit.getBoundingClientRect();
      scrollTo({ top: scrollY + r.top - innerHeight / 2 + r.height / 2, behavior: 'instant' });
    }
    setMeta(w);
    setSrc(w);
    place(w);
    vImg.animate(
      [{ clipPath: dir > 0 ? 'inset(0px 0px 0px 100%)' : 'inset(0px 100% 0px 0px)' }, { clipPath: 'inset(0px 0px 0px 0%)' }],
      { duration: 900, easing: EASE }
    );
  }
  const step = dir => {
    const i = order.indexOf(cur);
    show(order[(i + dir + order.length) % order.length], dir);
  };

  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => step(+b.dataset.go)));
  $('#vClose').addEventListener('click', closeViewer);
  addEventListener('keydown', e => {
    if (!cur) return;
    if (e.key === 'Escape') closeViewer();
    if (e.key === 'i' || e.key === 'I') toggleNote();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  addEventListener('resize', () => { if (cur) place(cur); });

  /* ---------- films: pinned horizontal reel ---------- */
  const pad2 = n => String(n).padStart(2, '0');
  const mmss = s => `${pad2(Math.floor(s / 60))}:${pad2(Math.floor(s % 60))}`;
  const timecode = s => [s / 3600, (s / 60) % 60, s % 60, (s % 1) * 24].map(n => pad2(Math.floor(n))).join(':');
  const films = (window.FILMS || []).map((f, i) => ({ ...f, no: i + 1 }));
  const filmsEl = $('#films');
  const track = $('#filmTrack');
  const pinned = matchMedia('(min-width: 641px)');
  let activeFilm = null;
  let curFilm = null;

  $('#filmTotal').textContent = pad2(films.length);
  $('#aboutFilms').textContent = pad2(films.length);
  films.forEach(f => {
    const li = document.createElement('li');
    li.className = 'film';
    li.innerHTML =
      `<button class="film__frame" data-cursor="Play" aria-label="Play ${f.title}">` +
      `<img src="vid/${f.id}.jpg" alt="" loading="lazy" decoding="async">` +
      `<video muted loop playsinline preload="none"></video>` +
      `<span class="film__hud"><i></i><i></i><i></i><i></i>` +
      `<span class="film__no">F/${pad2(f.no)}</span><span class="film__tc">00:00:00:00</span>` +
      `<span class="film__rec">Preview</span><span class="film__len">${mmss(f.dur)}</span></span></button>` +
      `<div class="film__meta"><h3 class="film__title">${f.title}</h3><span class="film__info">` +
      `${f.warn ? '<em class="film__warn">⚠ Flashing imagery</em>' : ''}${f.year} — ${mmss(f.dur)}</span></div>` +
      (f.music ? `<p class="film__music">Music — ${f.music}</p>` : '');
    f.el = li;
    f.frameEl = li.querySelector('.film__frame');
    f.video = li.querySelector('video');
    f.tcEl = li.querySelector('.film__tc');
    f.frameEl.addEventListener('click', () => openPlayer(f));
    track.append(li);
  });

  function playPreview(f) {
    const v = f.video;
    if (!v.src) {
      v.src = `vid/${f.id}-preview.mp4`;
      v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
    }
    v.play().catch(() => {});
  }
  function setActiveFilm(f) {
    if (f === activeFilm) return;
    if (activeFilm) { activeFilm.el.classList.remove('is-active'); activeFilm.video.pause(); }
    activeFilm = f;
    if (!f) return;
    f.el.classList.add('is-active');
    $('#filmNo').textContent = pad2(f.no);
    if (!curFilm) playPreview(f);
  }

  // the section is as tall as the reel is wide, so vertical scroll drives the horizontal track
  function layoutFilms() {
    if (!pinned.matches) { filmsEl.style.height = ''; track.style.transform = ''; return; }
    filmsEl.style.height = innerHeight + track.offsetWidth - innerWidth + 'px';
    scrollFilms();
  }
  function scrollFilms() {
    if (!pinned.matches || !films.length) return;
    const r = filmsEl.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, -r.top / (filmsEl.offsetHeight - innerHeight)));
    track.style.transform = `translateX(${-p * (track.offsetWidth - innerWidth)}px)`;
    $('#filmBar').style.transform = `scaleX(${p})`;
    if (r.bottom < innerHeight * .3 || r.top > innerHeight * .7) return setActiveFilm(null);
    let best = null, bd = Infinity;
    for (const f of films) {
      const b = f.el.getBoundingClientRect();
      const d = Math.abs(b.left + b.width / 2 - innerWidth / 2);
      if (d < bd) { bd = d; best = f; }
    }
    setActiveFilm(best);
  }
  // header: frosted glass once anything scrolls under it, dark glass while over the films section
  const hd = $('.hd');
  function headerState() {
    const h = hd.offsetHeight, r = filmsEl.getBoundingClientRect();
    hd.classList.toggle('is-glass', scrollY > 8);
    hd.classList.toggle('is-dark', r.top < h && r.bottom > h / 2);
  }

  layoutFilms();
  addEventListener('resize', layoutFilms);
  if (window.pixelScroll) scrollTo({ top: +window.pixelScroll, behavior: 'instant' });
  headerState();
  pinned.addEventListener('change', layoutFilms);

  // stacked layout on phones: the card most in view plays
  const fio = new IntersectionObserver(entries => {
    if (pinned.matches) return;
    entries.forEach(e => {
      const f = films.find(x => x.el === e.target);
      if (e.isIntersecting) setActiveFilm(f);
      else if (f === activeFilm) setActiveFilm(null);
    });
  }, { threshold: .6 });
  films.forEach(f => fio.observe(f.el));

  /* ---------- film player ---------- */
  const player = $('#player');
  const pv = $('#pVideo');
  const filmFrame = f => {
    const b = f.frameEl.getBoundingClientRect();
    return b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth ? b : null;
  };

  function openPlayer(f) {
    if (curFilm || busy) return;
    curFilm = f;
    if (activeFilm) activeFilm.video.pause();
    $('#pNo').textContent = `F/${pad2(f.no)} — ${f.year}`;
    $('#pTitle').textContent = f.title;
    $('#pMusic').textContent = f.music ? `Music — ${f.music}` : '';
    fillNote($('#pNote'), `F/${pad2(f.no)}`, f.title, f.note, [['Year', f.year], ['Length', mmss(f.dur)], ['Music', f.music]]);
    pv.poster = `vid/${f.id}.jpg`;
    pv.src = `vid/${f.id}.mp4`;
    pv.muted = false;
    $('#pMute').textContent = 'Sound on';
    const r = place(f, pv);
    document.body.classList.add('is-locked');
    player.classList.add('is-open');
    player.setAttribute('aria-hidden', 'false');
    hidePreview();
    const b = filmFrame(f);
    const anim = b
      ? pv.animate([frame(b, b.height, r), flat], { duration: 1000, easing: EASE })
      : pv.animate([{ clipPath: 'inset(50% 0px 50% 0px)' }, { clipPath: 'inset(0% 0px 0% 0px)' }], { duration: 900, easing: EASE });
    anim.onfinish = () => player.classList.add('is-ui');
    pv.play().catch(() => {});
  }

  function closePlayer() {
    if (!curFilm) return;
    const f = curFilm;
    pv.pause();
    player.classList.remove('is-ui', 'is-open');
    player.style.visibility = 'visible';
    const r = place(f, pv);
    const b = filmFrame(f);
    const anim = b
      ? pv.animate([flat, frame(b, b.height, r)], { duration: 900, easing: EASE, fill: 'forwards' })
      : pv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
    anim.onfinish = () => {
      player.style.visibility = '';
      player.setAttribute('aria-hidden', 'true');
      anim.cancel();
      pv.removeAttribute('src');
      pv.load();
      document.body.classList.remove('is-locked');
      curFilm = null;
      if (activeFilm) playPreview(activeFilm);
    };
  }

  const togglePlay = () => (pv.paused ? pv.play() : pv.pause());
  const syncToggle = () => {
    $('#pToggle').textContent = pv.paused ? 'Play' : 'Pause';
    pv.dataset.cursor = pv.paused ? 'Play' : 'Pause';
    cLabel.textContent = pv.dataset.cursor;
  };
  const toggleMute = () => { pv.muted = !pv.muted; $('#pMute').textContent = pv.muted ? 'Sound off' : 'Sound on'; };
  pv.addEventListener('play', syncToggle);
  pv.addEventListener('pause', syncToggle);
  pv.addEventListener('click', togglePlay);
  $('#pToggle').addEventListener('click', togglePlay);
  $('#pMute').addEventListener('click', toggleMute);
  $('#pClose').addEventListener('click', closePlayer);

  const scrub = $('#pScrub');
  const seek = e => {
    const b = scrub.getBoundingClientRect();
    if (pv.duration) pv.currentTime = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * pv.duration;
  };
  scrub.addEventListener('pointerdown', e => { scrub.setPointerCapture(e.pointerId); seek(e); });
  scrub.addEventListener('pointermove', e => { if (scrub.hasPointerCapture(e.pointerId)) seek(e); });

  addEventListener('keydown', e => {
    if (!curFilm) return;
    if (e.key === 'Escape') closePlayer();
    if (e.key === 'i' || e.key === 'I') toggleNote();
    if (e.key === ' ') { e.preventDefault(); togglePlay(); }
    if (e.key === 'm' || e.key === 'M') toggleMute();
  });
  addEventListener('resize', () => { if (curFilm) place(curFilm, pv); });

  /* ---------- Info panel toggle (shared by viewer and player) ---------- */
  function syncNote() {
    document.querySelectorAll('[data-info]').forEach(b => { b.textContent = noteOpen ? 'Info −' : 'Info +'; });
    viewer.classList.toggle('is-note', noteOpen);
    player.classList.toggle('is-note', noteOpen);
  }
  syncNote();
  function toggleNote() {
    noteOpen = !noteOpen;
    syncNote();
    const [el, w, root] = curFilm ? [pv, curFilm, player] : cur ? [vImg, cur, viewer] : [];
    if (!el) return;
    // slide the work over to make room (or back), instead of covering it
    root.classList.add('is-moving');
    place(w, el);
    setTimeout(() => root.classList.remove('is-moving'), 750);
  }
  document.querySelectorAll('[data-info]').forEach(b => b.addEventListener('click', toggleNote));

  // live timecodes: preview viewfinder + player scrubber
  (function tick() {
    if (activeFilm && activeFilm.video.src) activeFilm.tcEl.textContent = timecode(activeFilm.video.currentTime);
    if (curFilm) {
      const t = pv.currentTime;
      $('#pTime').textContent = `${mmss(t)} / ${mmss(curFilm.dur)}`;
      $('#pProg').style.transform = `scaleX(${t / curFilm.dur})`;
    }
    requestAnimationFrame(tick);
  })();

  // swipe on touch
  let sx = null;
  viewer.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  viewer.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    sx = null;
  });
})();
