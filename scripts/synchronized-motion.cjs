const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const output = path.resolve(process.env.EVIDENCE_DIR || 'evidence-synchronized');
const local = process.env.REPLICA_URL || 'http://127.0.0.1:4183/';
const reference = 'https://geniai.framer.website/';

async function capture(browser, width, url, label) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const time = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(time.getTime() + 1000));
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  const frames = [];
  let previous = 0;
  async function snapshot(name, elapsed) {
    const screenshot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    await fs.writeFile(path.join(output, `${label}-${width}-${name}.png`), Buffer.from(screenshot.data, 'base64'));
    frames.push({ name, elapsed, time: await page.evaluate(() => performance.now()) });
  }
  for (const elapsed of [0, 400, 800, 1600, 2400, 4000]) {
    if (elapsed > previous) await page.clock.runFor(elapsed - previous);
    await snapshot(`entrance-${elapsed}`, elapsed);
    previous = elapsed;
  }
  await page.evaluate(() => scrollTo({ top: 1600, behavior: 'instant' }));
  previous = 0;
  for (const elapsed of [100, 400, 800]) {
    await page.clock.runFor(elapsed - previous);
    await snapshot(`scroll-${elapsed}`, elapsed);
    previous = elapsed;
  }
  await context.close();
  return { label, width, errors, frames };
}

(async () => {
  await fs.mkdir(output, { recursive: true });
  const server = process.env.REPLICA_URL ? null : spawn(process.execPath, ['scripts/serve.mjs', 'site'], { stdio: 'ignore', env: { ...process.env, PORT: '4183' } });
  let browser;
  try {
    await new Promise(resolve => setTimeout(resolve, 1200));
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--enable-unsafe-swiftshader'] });
    const results = [];
    for (const width of [1440, 390]) for (const [url, label] of [[reference, 'reference'], [local, 'replica']]) {
      try { results.push(await capture(browser, width, url, label)); }
      catch (error) { results.push({ width, label, error: String(error) }); }
      console.log(JSON.stringify(results.at(-1)));
      await fs.writeFile(path.join(output, 'synchronized.json'), JSON.stringify(results, null, 2));
    }
  } finally { await browser?.close(); server?.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
