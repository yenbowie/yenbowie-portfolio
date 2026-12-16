// Info panel walkthrough: node tools/info-shot.js <outDir>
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

  // a work that has a note: open it from its slit
  const idx = await page.evaluate(() => window.WORKS.findIndex(w => w.title === 'Apocalypse'));
  const box = (await page.$$('.slit__box'))[idx];
  await box.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await wait(1500);
  await box.click();
  await wait(1600);
  await page.screenshot({ path: `${out}/i1-viewer.png` });
  await page.keyboard.press('i');
  await wait(900);
  await page.screenshot({ path: `${out}/i2-info.png` });
  await page.keyboard.press('ArrowRight');
  await wait(1000);
  await page.screenshot({ path: `${out}/i3-next.png` });
  await page.keyboard.press('Escape');
  await wait(1300);

  // a film: the panel stays open across viewer and player
  const filmsTop = await page.evaluate(() => document.getElementById('films').offsetTop);
  await page.evaluate(t => scrollTo({ top: t + 10, behavior: 'instant' }), filmsTop);
  await wait(1500);
  await page.click('.film.is-active .film__frame');
  await wait(1800);
  await page.screenshot({ path: `${out}/i4-film-info.png` });
  console.log('note open in player', await page.evaluate(() => document.getElementById('player').classList.contains('is-note')));

  const m = await browser.newPage();
  await m.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await m.goto(url, { waitUntil: 'load' });
  await wait(3000);
  const mb = (await m.$$('.slit__box'))[idx];
  await mb.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await wait(1200);
  await mb.evaluate(el => el.click());
  await wait(1600);
  await m.evaluate(() => document.querySelector('#viewer [data-info]').click());
  await wait(900);
  await m.screenshot({ path: `${out}/i5-mobile.png` });
  await browser.close();
})();
