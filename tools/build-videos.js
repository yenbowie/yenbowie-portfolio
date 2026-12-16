// Encodes source films into web files + videos.js
// usage: node tools/build-videos.js "E:\Desktop\網站作品影片"
const ffmpeg = require('ffmpeg-static');
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const src = process.argv[2];
const root = path.join(__dirname, '..');
const out = path.join(root, 'vid');
fs.mkdirSync(out, { recursive: true });
const meta = JSON.parse(fs.readFileSync(path.join(root, 'videos.json'), 'utf8'));

const run = args => {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
};
const probe = file => {
  const o = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' }).stderr;
  const d = o.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const v = o.match(/Video: .*?(\d{3,5})x(\d{3,5})/);
  return { dur: +d[1] * 3600 + +d[2] * 60 + +d[3], w: +v[1], h: +v[2] };
};

const films = [];
for (const f of fs.readdirSync(src).filter(f => /\.(mp4|mov|webm)$/i.test(f))) {
  const name = f.replace(/\.[^.]+$/, '');
  const m = meta[name];
  if (!m) { console.log('skip (not in videos.json):', f); continue; }
  const file = path.join(src, f);
  const { dur, w, h } = probe(file);
  const full = path.join(out, m.id + '.mp4');
  const prev = path.join(out, m.id + '-preview.mp4');
  const poster = path.join(out, m.id + '.jpg');

  if (!fs.existsSync(full)) run(['-i', file, '-vf', "scale='min(1920,iw)':-2", '-c:v', 'libx264', '-preset', 'medium', '-crf', '24',
    '-maxrate', '5M', '-bufsize', '10M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', full]);
  if (!fs.existsSync(prev)) run(['-ss', String(m.preview), '-t', '10', '-i', file, '-an', '-vf', 'scale=960:-2,fps=30', '-c:v', 'libx264',
    '-preset', 'medium', '-crf', '28', '-maxrate', '1.2M', '-bufsize', '2.4M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', prev]);
  if (!fs.existsSync(poster)) run(['-ss', String(m.preview), '-i', file, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '3', poster]);

  const sw = Math.min(1920, w);
  films.push({ id: m.id, title: m.title, year: m.year, music: m.music, note: m.note || '', warn: !!m.warn, dur: +dur.toFixed(2), w: sw, h: Math.round(h * sw / w / 2) * 2 });
  console.log(m.id, dur.toFixed(1) + 's', w + 'x' + h);
}
// site order follows videos.json
const order = Object.values(meta).map(m => m.id);
films.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
fs.writeFileSync(path.join(root, 'videos.js'), 'window.FILMS = ' + JSON.stringify(films, null, 1) + ';\n');
