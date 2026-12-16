// Labelled contact sheets for reviewing works: node tools/sheet.js <outDir> [perSheet] [cols]
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
global.window = {};
eval(fs.readFileSync(path.join(root, 'works.js'), 'utf8'));
const works = window.WORKS;
const out = process.argv[2];
const per = +(process.argv[3] || 12), cols = +(process.argv[4] || 3);
const W = 680, H = 383, L = 28;

(async () => {
  for (let s = 0; s * per < works.length; s++) {
    const chunk = works.slice(s * per, s * per + per);
    const comps = [];
    for (const [i, w] of chunk.entries()) {
      const x = (i % cols) * W, y = Math.floor(i / cols) * (H + L);
      const n = s * per + i + 1;
      const svg = `<svg width="${W}" height="${L}"><text x="6" y="20" font-size="18" font-family="monospace">${String(n).padStart(3, '0')}  ${w.file}</text></svg>`;
      comps.push({ input: Buffer.from(svg), left: x, top: y });
      comps.push({ input: await sharp(path.join(root, 'img/thumb', w.id + '.webp')).resize(W - 8, H - 4, { fit: 'contain', background: '#888' }).toBuffer(), left: x, top: y + L });
    }
    const rows = Math.ceil(chunk.length / cols);
    await sharp({ create: { width: W * cols, height: rows * (H + L), channels: 3, background: '#fff' } })
      .composite(comps).jpeg({ quality: 82 }).toFile(path.join(out, `titles-${s + 1}.jpg`));
  }
})();
