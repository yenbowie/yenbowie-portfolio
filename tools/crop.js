// Stack zoomed crops of full images: node tools/crop.js <out.jpg> id:x0,y0,x1,y1 ...
const sharp = require('sharp');
const path = require('path');
const root = path.join(__dirname, '..');
const [out, ...specs] = process.argv.slice(2);
const W = 1800;

(async () => {
  const parts = [];
  for (const s of specs) {
    const [id, r] = s.split(':');
    const [x0, y0, x1, y1] = r.split(',').map(Number);
    const file = path.join(root, 'img/full', id + '.webp');
    const m = await sharp(file).metadata();
    const buf = await sharp(file)
      .extract({ left: Math.round(x0 * m.width), top: Math.round(y0 * m.height), width: Math.round((x1 - x0) * m.width), height: Math.round((y1 - y0) * m.height) })
      .resize({ width: W }).toBuffer();
    const h = (await sharp(buf).metadata()).height;
    const label = Buffer.from(`<svg width="${W}" height="30"><rect width="100%" height="100%" fill="#ff0"/><text x="8" y="22" font-size="20" font-family="monospace">${id}</text></svg>`);
    parts.push({ label, buf, h });
  }
  let y = 0;
  const comps = [];
  for (const p of parts) {
    comps.push({ input: p.label, left: 0, top: y }); y += 30;
    comps.push({ input: p.buf, left: 0, top: y }); y += p.h;
  }
  await sharp({ create: { width: W, height: y, channels: 3, background: '#fff' } }).composite(comps).jpeg({ quality: 85 }).toFile(out);
})();
