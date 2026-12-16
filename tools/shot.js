// Browser walkthrough screenshots: node tools/shot.js <outDir>
const puppeteer = require('puppeteer-core');
const path = require('path');
const out = process.argv[2];
const url = 'file:///' + path.join(__dirname, '..', 'index.html').replace(/\\/g, '/');
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new' });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  page.on('console', m => console.log('console:', m.text()));

  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: 'load' });
  await wait(3500);
  await page.screenshot({ path: `${out}/1-top.png` });

  await page.evaluate(() => scrollTo({ top: 700, behavior: 'instant' }));
  await wait(2000);
  const box = await page.$$('.slit__box');
  const b = await box[12].boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await wait(1200);
  await page.screenshot({ path: `${out}/2-hover.png` });

  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await wait(450);
  await page.screenshot({ path: `${out}/3-opening.png` });
  await wait(1500);
  await page.screenshot({ path: `${out}/4-viewer.png` });

  await page.keyboard.press('ArrowRight');
  await wait(1200);
  await page.keyboard.press('Escape');
  await wait(1300);
  await page.screenshot({ path: `${out}/5-closed.png` });

  await page.click('#orderBtn');
  await wait(1600);
  await page.screenshot({ path: `${out}/6-tone.png` });

  await page.click('[data-view="index"]');
  await wait(1200);
  const rows = await page.$$('.row button');
  const rb = await rows[3].boundingBox();
  await page.mouse.move(rb.x + 300, rb.y + rb.height / 2);
  await wait(1000);
  await page.screenshot({ path: `${out}/7-index.png` });

  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await wait(1000);
  await page.screenshot({ path: `${out}/8-footer.png` });
  const films = await page.$$('.loop-film');
  let fb;
  for (const f of films) { fb = await f.boundingBox(); if (fb.x > 600 && fb.x < 900) break; }
  await page.mouse.click(fb.x + fb.width / 2, fb.y + fb.height / 2);
  await wait(400);
  await page.screenshot({ path: `${out}/8b-film-open.png` });
  await wait(1200);
  await page.keyboard.press('Escape');
  await wait(1200);

  // films reel
  const filmsTop = await page.evaluate(() => document.getElementById('films').offsetTop);
  await page.evaluate(t => scrollTo({ top: t + 10, behavior: 'instant' }), filmsTop);
  await wait(1800);
  await page.screenshot({ path: `${out}/10-films.png` });
  await page.evaluate(t => scrollTo({ top: t + innerWidth * 1.3, behavior: 'instant' }), filmsTop);
  await wait(2500);
  await page.screenshot({ path: `${out}/11-films-mid.png` });
  const af = await page.$('.film.is-active .film__frame');
  const ab = await af.boundingBox();
  await page.mouse.click(ab.x + ab.width / 2, ab.y + ab.height / 2);
  await wait(500);
  await page.screenshot({ path: `${out}/12-player-opening.png` });
  await wait(2500);
  await page.mouse.move(700, 880);
  await wait(600);
  await page.screenshot({ path: `${out}/13-player.png` });
  console.log('player time', await page.evaluate(() => document.getElementById('pVideo').currentTime));
  await page.keyboard.press('Escape');
  await wait(1300);
  await page.screenshot({ path: `${out}/14-player-closed.png` });

  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(url, { waitUntil: 'load' });
  await wait(3500);
  await page.evaluate(() => scrollTo({ top: 500, behavior: 'instant' }));
  await wait(1800);
  await page.screenshot({ path: `${out}/9-mobile.png` });
  const mTop = await page.evaluate(() => document.getElementById('films').offsetTop);
  await page.evaluate(t => scrollTo({ top: t + 300, behavior: 'instant' }), mTop);
  await wait(1800);
  await page.screenshot({ path: `${out}/15-mobile-films.png` });

  await browser.close();
})();
