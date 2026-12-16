// Load the home page twice (second time from cache) and check the loader clears.
const puppeteer = require('puppeteer-core');
const path = require('path');
const url = 'file:///' + path.join(__dirname, '..', 'index.html').replace(/\\/g, '/');
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new' });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await page.setViewport({ width: 1440, height: 900 });
  for (const n of [1, 2]) {
    if (n === 1) await page.goto(url, { waitUntil: 'load' });
    else await page.reload({ waitUntil: 'load' });
    await wait(2500);
    console.log(`load ${n}: ready =`, await page.evaluate(() => document.body.classList.contains('is-ready')));
  }
  await browser.close();
})();
