const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
(async () => {
  for (const f of fs.readdirSync(dir).filter(f => /\.(png|jpe?g|webp)$/i.test(f))) {
    const m = await sharp(path.join(dir, f), { limitInputPixels: false }).metadata();
    console.log(`${f}\t${m.width}x${m.height}`);
  }
})();
