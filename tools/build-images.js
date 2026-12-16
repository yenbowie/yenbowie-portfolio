// Converts source artworks into web-sized files + works.js
// usage: node tools/build-images.js "E:\Desktop\網站作品圖片"
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const src = process.argv[2];
const root = path.join(__dirname, '..');
const out = path.join(root, 'img');
for (const d of ['thumb', 'full']) fs.mkdirSync(path.join(out, d), { recursive: true });

const slug = s => s.toLowerCase().replace(/\.[^.]+$/, '').replace(/\s+/g, '-');
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });
// titles.json maps file name -> display title (null = untitled)
const titles = JSON.parse(fs.readFileSync(path.join(root, 'titles.json'), 'utf8'));
// notes.json maps file name -> description shown in the viewer's Info panel
const notes = JSON.parse(fs.readFileSync(path.join(root, 'notes.json'), 'utf8'));
// file names like "10F", "61F2", "100C", "TZ1" are working codes, not titles
const isCode = name => /^(\d.*|TZ\d+|CITYF)$/i.test(name);

(async () => {
  const base = f => f.replace(/\.[^.]+$/, '');
  // hidden.json lists file names kept out of the site (e.g. duplicates)
  const hidden = new Set(JSON.parse(fs.readFileSync(path.join(root, 'hidden.json'), 'utf8')));
  const plain = s => /^\d+$/.test(s);
  // numbered pieces first (the plain-number 光影 series ahead of the rest), titled pieces after
  const files = fs.readdirSync(src).filter(f => /\.(png|jpe?g|webp)$/i.test(f) && !hidden.has(base(f)))
    .sort((a, b) => (isCode(base(b)) - isCode(base(a))) || (plain(base(b)) - plain(base(a))) || natural(a, b));
  const works = [];
  for (const f of files) {
    const id = slug(f);
    const name = f.replace(/\.[^.]+$/, '');
    const img = () => sharp(path.join(src, f), { limitInputPixels: false });
    const meta = await img().metadata();
    const thumb = path.join(out, 'thumb', id + '.webp');
    const full = path.join(out, 'full', id + '.webp');
    if (!fs.existsSync(thumb)) await img().resize({ width: 960 }).webp({ quality: 74 }).toFile(thumb);
    if (!fs.existsSync(full)) await img().resize({ width: 2560, withoutEnlargement: true }).webp({ quality: 84 }).toFile(full);

    // average colour of the central band (skips letterbox / frame margins)
    const t = await sharp(thumb).metadata();
    const [r, g, b] = await sharp(thumb)
      .extract({ left: Math.round(t.width * 0.1), top: Math.round(t.height * 0.2), width: Math.round(t.width * 0.8), height: Math.round(t.height * 0.6) })
      .resize(1, 1).raw().toBuffer();
    const color = '#' + [r, g, b].map(n => n.toString(16).padStart(2, '0')).join('');
    const lum = +(0.2126 * r + 0.7152 * g + 0.0722 * b).toFixed(1);

    const title = name in titles ? titles[name] : isCode(name) ? null : name;
    works.push({ id, title, file: name, w: meta.width, h: meta.height, color, lum, note: notes[name] || '' });
  }
  fs.writeFileSync(path.join(root, 'works.js'), 'window.WORKS = ' + JSON.stringify(works, null, 1) + ';\n');
  fs.rmSync(path.join(root, 'works.json'), { force: true });
  console.log(works.length, 'works');
})();
