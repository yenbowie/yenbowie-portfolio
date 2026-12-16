// Screenshot of the About section: node tools/about-shot.js <out.png>
const puppeteer = require('puppeteer-core');
const path = require('path');
const url = 'file:///' + path.join(__dirname, '..', 'index.html').replace(/\\/g, '/');

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new' });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 2500));
  await page.evaluate(() => scrollTo({ top: document.getElementById('about').offsetTop - 40, behavior: 'instant' }));
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: process.argv[2] });
  await browser.close();
})();
