// Pixel page transition, shared by index.html and games.html.
// Links marked data-pixel wipe the screen with an ordered-dither of dark pixels
// spreading from the click, show a big pixel ▶ / ◀, then navigate; the page they
// land on starts covered and dithers open from its centre.
(() => {
  const SIZE = 24;
  const INK = '#1b1b2f';
  const ACCENTS = ['#ff5fa2', '#ffd23f', '#3ec1ff', '#2ee59d', '#7b5cff'];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const ICONS = {
    play: ['#....', '##...', '###..', '####.', '#####', '####.', '###..', '##...', '#....'],
    back: ['....#', '...##', '..###', '.####', '#####', '.####', '..###', '...##', '....#'],
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { sessionStorage.removeItem(k); } catch (e) {} },
  };
  let cv, ctx, cols, rows, cells = [];

  // one canvas pixel per cell, scaled up with crisp edges
  function setup(ox, oy) {
    if (!cv) {
      cv = document.createElement('canvas');
      cv.setAttribute('aria-hidden', 'true');
      Object.assign(cv.style, { position: 'fixed', left: 0, top: 0, zIndex: 300, pointerEvents: 'none', imageRendering: 'pixelated' });
      document.body.append(cv);
      ctx = cv.getContext('2d');
    }
    cols = Math.ceil(innerWidth / SIZE);
    rows = Math.ceil(innerHeight / SIZE);
    cv.width = cols;
    cv.height = rows;
    cv.style.width = cols * SIZE + 'px';
    cv.style.height = rows * SIZE + 'px';
    cv.style.display = 'block';
    const cx = ox / SIZE, cy = oy / SIZE;
    const far = Math.max(Math.hypot(cx, cy), Math.hypot(cols - cx, cy), Math.hypot(cx, rows - cy), Math.hypot(cols - cx, rows - cy));
    cells = [];
    // distance from the origin, broken up by a 4×4 Bayer matrix: an ordered-dither wipe
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
      cells.push({ x, y, k: Math.hypot(x - cx, y - cy) / far * 0.8 + BAYER[(y % 4) * 4 + (x % 4)] / 16 * 0.2 });
  }

  const paint = (p, c) => { ctx.fillStyle = c; ctx.fillRect(p.x, p.y, 1, 1); };

  function icon(name) {
    const map = ICONS[name] || ICONS.play;
    const x0 = Math.floor((cols - map[0].length) / 2), y0 = Math.floor((rows - map.length) / 2);
    ctx.fillStyle = '#fff';
    map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') ctx.fillRect(x0 + x, y0 + y, 1, 1); }));
  }

  function animate(dur, step, done) {
    const t0 = performance.now();
    (function frame(now) {
      const t = Math.min(1.08, (now - t0) / dur);
      step(t);
      if (t < 1.08) requestAnimationFrame(frame);
      else if (done) done();
    })(t0);
  }

  // a thin band of accent colour rides the edge of the wipe, everything behind it is ink
  function cover(ox, oy, name, done) {
    setup(ox, oy);
    const accent = ACCENTS[Math.random() * ACCENTS.length | 0];
    animate(reduce ? 1 : 650, t => {
      for (const p of cells) {
        if (p.k <= t - 0.03) { if (p.s !== 2) { p.s = 2; paint(p, INK); } }
        else if (p.k <= t && !p.s) { p.s = 1; paint(p, accent); }
      }
    }, () => { icon(name); setTimeout(done, 260); });
  }

  function reveal(name) {
    setup(innerWidth / 2, innerHeight / 2);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, cols, rows);
    icon(name);
    const accent = ACCENTS[Math.random() * ACCENTS.length | 0];
    setTimeout(() => animate(reduce ? 1 : 750, t => {
      for (const p of cells) {
        if (p.k <= t - 0.03) { if (p.s !== 2) { p.s = 2; ctx.clearRect(p.x, p.y, 1, 1); } }
        else if (p.k <= t && !p.s) { p.s = 1; paint(p, accent); }
      }
    }, () => { cv.style.display = 'none'; }), 180);
  }

  // arriving through a pixel link
  const scrollKey = 'px-scroll:' + location.pathname;
  const arrived = store.get('px');
  window.pixelArrived = !!arrived;
  window.pixelScroll = store.get(scrollKey);
  store.del('px');
  store.del(scrollKey);
  if (arrived) reveal(arrived);

  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-pixel]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const name = a.dataset.pixel === 'back' ? 'back' : 'play';
    store.set('px', name);
    store.set(scrollKey, String(Math.round(scrollY)));
    cover(e.clientX, e.clientY, name, () => { location.href = a.href; });
  });

  // coming back through the browser's history cache: the cover is still drawn
  addEventListener('pageshow', e => { if (e.persisted && cv && cv.style.display !== 'none') reveal('back'); });
})();
