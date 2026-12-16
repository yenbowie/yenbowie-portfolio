// Duel stage: key visual first, then video. node tools/duel-shot.js <outDir>
const puppeteer = require('puppeteer-core');
const path = require('path');
const out = process.argv[2];
const url = 'file:///' + path.join(__dirname, '..', 'games.html').replace(/\\/g, '/');
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new' });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => scrollTo({ top: document.querySelector('.stage--duel').offsetTop, behavior: 'instant' }));
  await wait(1200);
  await page.screenshot({ path: `${out}/duel-kv.png` });
  await wait(3500);
  await page.screenshot({ path: `${out}/duel-video.png` });
  console.log('video playing', await page.evaluate(() => !document.querySelector('.stage__video').paused));
  await browser.close();
})();
