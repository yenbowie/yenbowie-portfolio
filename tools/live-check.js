// Load a URL, reload it, and report the loader state and any page errors: node tools/live-check.js <url>
const puppeteer = require('puppeteer-core');
const url = process.argv[2];
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new' });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  page.on('requestfailed', r => console.log('FAILED', r.url(), r.failure() && r.failure().errorText));
  page.on('response', r => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); });
  await page.setViewport({ width: 1440, height: 900 });
  for (const n of [1, 2]) {
    if (n === 1) await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    else await page.reload({ waitUntil: 'load', timeout: 60000 });
    await wait(4000);
    console.log(`load ${n}:`, await page.evaluate(() => ({
      ready: document.body.classList.contains('is-ready'),
      main: [...document.scripts].map(s => s.getAttribute('src')).filter(Boolean).join(' '),
    })));
  }
  await browser.close();
})();
