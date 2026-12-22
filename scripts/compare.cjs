const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const sharp = require(process.env.SHARP_MODULE || 'sharp');

const reference = 'https://geniai.framer.website/';
const output = path.resolve(process.env.EVIDENCE_DIR || 'evidence');
const widths = (process.env.WIDTHS || '1920,1440,1280,1024,768,430,390,375').split(',').map(Number);
const executablePath = process.env.CHROME_PATH || undefined;
const local = process.env.REPLICA_URL || 'http://127.0.0.1:4173/';

async function capture(browser, width, url, prefix) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  const errors = [], failures = [], resources = new Map();
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => failures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => { resources.set(response.url(), response.status()); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: path.join(output, `${prefix}-${width}-hero.png`) });
  const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight, viewport: innerWidth, overflowX: getComputedStyle(document.documentElement).overflowX, fonts: [...document.fonts].map(font => ({ family: font.family, status: font.status, weight: font.weight })) }));
  const sections = await page.evaluate(() => [...document.querySelectorAll('h1,h2')].filter(el => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0).map(el => ({ text: el.textContent, x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y + scrollY, width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height, font: getComputedStyle(el).fontFamily, size: getComputedStyle(el).fontSize, weight: getComputedStyle(el).fontWeight, color: getComputedStyle(el).color })));
  for (let y = 0; y < dimensions.height; y += 700) {
    await page.evaluate(position => scrollTo({ top: position, behavior: 'instant' }), y);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1200);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(output, `${prefix}-${width}-full.png`), fullPage: true, timeout: 90000 });
  const brokenImages = await page.evaluate(() => [...document.images].filter(image => image.getBoundingClientRect().width && image.complete && !image.naturalWidth).map(image => image.currentSrc || image.src));
  await fs.writeFile(path.join(output, `${prefix}-${width}.json`), JSON.stringify({ dimensions, sections, errors, failures, brokenImages, resources: [...resources] }, null, 2));
  await context.close();
  return { dimensions, sections, errors, failures, brokenImages };
}

async function compare(width, kind) {
  const a = sharp(path.join(output, `reference-${width}-${kind}.png`));
  const b = sharp(path.join(output, `replica-${width}-${kind}.png`));
  const ma = await a.metadata(), mb = await b.metadata();
  const commonHeight = Math.min(ma.height, mb.height);
  const commonWidth = Math.min(ma.width, mb.width);
  const rect = { left: 0, top: 0, width: commonWidth, height: commonHeight };
  const [first, second] = await Promise.all([a.extract(rect).removeAlpha().raw().toBuffer(), b.extract(rect).removeAlpha().raw().toBuffer()]);
  const diff = Buffer.alloc(first.length), overlay = Buffer.alloc(first.length);
  let error = 0, exact = 0;
  for (let i = 0; i < first.length; i += 3) {
    let delta = 0;
    for (let j = 0; j < 3; j++) {
      const change = Math.abs(first[i+j] - second[i+j]);
      delta += change; error += change;
      diff[i+j] = Math.min(255, change * 4);
      overlay[i+j] = Math.round((first[i+j] + second[i+j]) / 2);
    }
    if (!delta) exact++;
  }
  let similarity = 0, windows = 0;
  for (let y = 0; y < commonHeight; y += 8) for (let x = 0; x < commonWidth; x += 8) {
    let u = 0, v = 0, uu = 0, vv = 0, uv = 0, n = 0;
    for (let yy = y; yy < Math.min(y+8, commonHeight); yy++) for (let xx = x; xx < Math.min(x+8, commonWidth); xx++) {
      const i = (yy * commonWidth + xx) * 3;
      const p = first[i] * .299 + first[i+1] * .587 + first[i+2] * .114;
      const q = second[i] * .299 + second[i+1] * .587 + second[i+2] * .114;
      u += p; v += q; uu += p*p; vv += q*q; uv += p*q; n++;
    }
    u /= n; v /= n;
    similarity += ((2*u*v + 6.5025) * (2*(uv/n-u*v) + 58.5225)) / ((u*u + v*v + 6.5025) * (uu/n-u*u + vv/n-v*v + 58.5225));
    windows++;
  }
  const raw = { width: commonWidth, height: commonHeight, channels: 3 };
  await sharp(diff, { raw }).png().toFile(path.join(output, `difference-${width}-${kind}.png`));
  await sharp(overlay, { raw }).png().toFile(path.join(output, `overlay-${width}-${kind}.png`));
  return { width, kind, reference: [ma.width, ma.height], replica: [mb.width, mb.height], exactPixelFraction: exact / (commonWidth * commonHeight), meanAbsoluteError: error / first.length, ssim: similarity / windows };
}

(async () => {
  await fs.mkdir(output, { recursive: true });
  const server = process.env.REPLICA_URL ? null : spawn(process.execPath, ['scripts/serve.mjs', 'site'], { stdio: 'ignore' });
  let browser;
  try {
    await new Promise(resolve => setTimeout(resolve, 1200));
    browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-unsafe-swiftshader'] });
    const report = [];
    for (const width of widths) {
      try {
        const original = await capture(browser, width, reference, 'reference');
        const replica = await capture(browser, width, local, 'replica');
        const hero = await compare(width, 'hero');
        const full = await compare(width, 'full');
        report.push({ width, original, replica, hero, full });
        console.log(JSON.stringify({ width, hero, full, errors: replica.errors, brokenImages: replica.brokenImages }));
      } catch (error) { report.push({ width, error: String(error) }); console.error(width, error); }
      await fs.writeFile(path.join(output, 'comparison.json'), JSON.stringify(report, null, 2));
    }
  } finally { await browser?.close(); server?.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
