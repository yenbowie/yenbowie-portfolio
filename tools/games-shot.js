// Walkthrough of the pixel transition + games page: node tools/games-shot.js <outDir>
const puppeteer = require('puppeteer-core');
const path = require('path');
const out = process.argv[2];
const url = 'file:///' + path.join(__dirname, '..', 'index.html').replace(/\\/g, '/');
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new' });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: 'load' });
  await wait(3000);
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await wait(800);
  await page.screenshot({ path: `${out}/g1-footer.png` });
  const before = await page.evaluate(() => scrollY);

  await page.click('.px-tag');
  await wait(330);
  await page.screenshot({ path: `${out}/g2-cover.png` });
  await wait(450);
  await page.screenshot({ path: `${out}/g2b-covered.png` });
  await page.waitForNavigation({ waitUntil: 'load' });
  await wait(520);
  await page.screenshot({ path: `${out}/g3-reveal.png` });
  await wait(1500);
  await page.screenshot({ path: `${out}/g4-games.png` });
  const stages = await page.$$eval('.stage', s => s.map(e => e.offsetTop));
  for (const [i, top] of stages.entries()) {
    await page.evaluate(t => scrollTo({ top: t, behavior: 'instant' }), top);
    await wait(700);
    await page.screenshot({ path: `${out}/g5-stage${i + 1}.png` });
  }
  await page.click('.stage__play');
  await wait(1500);
  console.log('lightbox video playing', await page.evaluate(() => { const v = document.querySelector('#lbFrame video'); return v && v.currentTime > 0; }));
  await page.screenshot({ path: `${out}/g5-video.png` });
  await page.keyboard.press('Escape');
  await page.evaluate(t => scrollTo({ top: t, behavior: 'instant' }), stages[0]);
  await wait(500);
  await page.click('.shots');
  await wait(600);
  await page.screenshot({ path: `${out}/g5-shot.png` });
  await page.click('#lbClose');
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await wait(500);
  await page.screenshot({ path: `${out}/g5-footer.png` });

  await page.click('.g-hd .g-btn');
  await page.waitForNavigation({ waitUntil: 'load' });
  await wait(1500);
  const after = await page.evaluate(() => scrollY);
  console.log('scroll before', before, 'after', after, 'loader hidden', await page.evaluate(() => document.body.classList.contains('no-loader')));
  await page.screenshot({ path: `${out}/g6-back.png` });

  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(url.replace('index.html', 'games.html'), { waitUntil: 'load' });
  await wait(1500);
  await page.screenshot({ path: `${out}/g7-mobile.png`, fullPage: true });
  await browser.close();
})();
