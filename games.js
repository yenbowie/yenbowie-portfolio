(() => {
  const INK = '#1b1b2f';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

  // '#' = sprite colour, 'o' = white highlight, 'k' = ink outline
  const SPRITES = {
    star:  ['...k...', '..k#k..', 'kk###kk', 'k#####k', '.k###k.', 'k##k##k', 'kk...kk'],
    heart: ['.kk.kk.', 'k##k##k', 'k#o###k', 'k#####k', '.k###k.', '..k#k..', '...k...'],
    drop:  ['...k...', '..k#k..', '.k###k.', 'k#o###k', 'k##o##k', 'k#####k', '.kkkkk.'],
    spark: ['...#...', '...#...', '.......', '##.#.##', '.......', '...#...', '...#...'],
    ball:  null, // drawn as a pixel circle
  };

  function svg(map, color) {
    const w = map[0].length, h = map.length;
    const fill = { '#': color, o: '#fff', k: INK };
    let rects = '';
    map.forEach((row, y) => [...row].forEach((ch, x) => {
      if (fill[ch]) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${fill[ch]}"/>`;
    }));
    return { w, html: `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects}</svg>` };
  }

  // a filled pixel circle with an ink rim and an optional highlight
  function circleMap(n, shine) {
    const r = n / 2, rows = [];
    for (let y = 0; y < n; y++) {
      let row = '';
      for (let x = 0; x < n; x++) {
        const d = Math.hypot(x + .5 - r, y + .5 - r);
        row += d > r ? '.' : d > r - 1.1 ? 'k' : shine && Math.hypot(x + .5 - r * .6, y + .5 - r * .6) < r * .22 ? 'o' : '#';
      }
      rows.push(row);
    }
    return rows;
  }

  document.querySelectorAll('.spr').forEach(el => {
    const map = SPRITES[el.dataset.spr] || circleMap(9, true);
    const s = svg(map, el.dataset.c);
    el.style.setProperty('--w', s.w);
    el.innerHTML = s.html;
  });
  document.querySelectorAll('.ball').forEach(el => { el.innerHTML = svg(circleMap(14, true), el.dataset.c).html; });

  // a stair-stepped edge where the media meets the text side
  document.querySelectorAll('[data-stairs]').forEach(el => {
    const left = el.dataset.stairs === 'left', N = 9, pts = [];
    for (let i = N - 1; i >= 0; i--) {
      const x = i * .45, a = (i + 1) / N * 100, b = i / N * 100;
      pts.push(`${left ? x : 100 - x}% ${a}%`, `${left ? x : 100 - x}% ${b}%`);
    }
    const outer = left ? ['100% 0', '100% 100%'] : ['0 0', '0 100%'];
    el.style.clipPath = `polygon(${outer.join(',')},${pts.join(',')})`;
  });

  /* ---------- lightbox ---------- */
  const lb = document.getElementById('lb');
  const lbFrame = document.getElementById('lbFrame');
  const lbSteps = [...lb.querySelectorAll('.lb__step')];
  let lbShots = false; // lightbox is showing the witch screenshots (arrows enabled)
  function openLB(node, shots = false) {
    lbFrame.replaceChildren(node);
    lbShots = shots;
    lbSteps.forEach(b => { b.hidden = !shots; });
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeLB() {
    const v = lbFrame.querySelector('video');
    if (v) v.pause();
    lb.hidden = true;
    lbShots = false;
    lbFrame.replaceChildren();
    document.body.style.overflow = '';
    if (kvDone && inView(preview)) preview.play().catch(() => {});
  }
  document.getElementById('lbClose').addEventListener('click', closeLB);
  lb.addEventListener('click', e => { if (e.target === lb) closeLB(); });
  /* ---------- witch: screenshot slideshow ---------- */
  const shots = document.querySelector('.shots');
  const media = shots.parentElement;
  const imgs = [...shots.querySelectorAll('img')];
  let cur = 0, paused = false, timer;
  const big = () => {
    const img = new Image();
    img.src = imgs[cur].src;
    img.alt = imgs[cur].alt;
    return img;
  };
  const show = i => {
    imgs[cur].classList.remove('is-on');
    cur = (i + imgs.length) % imgs.length;
    imgs[cur].classList.add('is-on');
    document.getElementById('shotNo').textContent = String(cur + 1).padStart(2, '0');
    if (lbShots) lbFrame.replaceChildren(big());
  };
  // auto-advance; any manual step restarts the clock
  const restart = () => {
    clearInterval(timer);
    if (!reduce) timer = setInterval(() => { if (!paused && lb.hidden) show(cur + 1); }, 3600);
  };
  const step = d => { show(cur + d); restart(); };
  restart();
  media.addEventListener('pointerenter', () => { paused = true; });
  media.addEventListener('pointerleave', () => { paused = false; });
  shots.addEventListener('click', () => openLB(big(), true));
  document.querySelectorAll('.shots__btn').forEach(b => b.addEventListener('click', () => step(+b.dataset.step)));

  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLB();
    if (lbShots && e.key === 'ArrowLeft') step(-1);
    if (lbShots && e.key === 'ArrowRight') step(1);
  });

  /* ---------- duel: muted preview loop, full video with sound on demand ---------- */
  // the key visual shows first; ~3s after the stage is first seen it dissolves into the video
  const preview = document.querySelector('.stage__video');
  const kv = document.querySelector('.stage__kv');
  let kvDone = !kv || reduce, kvTimer = null;
  if (kvDone && kv) kv.classList.add('is-hidden');
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || !lb.hidden) { preview.pause(); return; }
    if (kvDone) { preview.play().catch(() => {}); return; }
    kvTimer = kvTimer || setTimeout(() => {
      kvDone = true;
      kv.classList.add('is-hidden');
      if (inView(preview) && lb.hidden) preview.play().catch(() => {});
    }, 3000);
  }, { threshold: .25 }).observe(preview);
  document.querySelector('.stage__play').addEventListener('click', e => {
    const v = document.createElement('video');
    v.src = e.currentTarget.dataset.video;
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    preview.pause();
    openLB(v);
  });
})();
