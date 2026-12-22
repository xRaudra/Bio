const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const output = path.resolve(process.env.EVIDENCE_DIR || 'evidence-smoke');
const local = process.env.REPLICA_URL || 'http://127.0.0.1:4182/';
const widths = [1920, 1440, 1280, 1024, 768, 430, 390, 375];

async function onScreen(locator) {
  if (!await locator.count()) return false;
  return locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    let opacity = 1;
    for (let node = element; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
    return opacity > .05 && rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth && rect.width > 0 && rect.height > 0;
  });
}

async function inspectQuestion(question) {
  return question.evaluate(element => {
    const ancestors = [];
    for (let current = element, depth = 0; current && depth < 7; current = current.parentElement, depth++) {
      ancestors.push({ name: current.getAttribute('data-framer-name'), height: current.getBoundingClientRect().height, overflow: getComputedStyle(current).overflow });
    }
    return ancestors;
  });
}

(async () => {
  await fs.mkdir(output, { recursive: true });
  const server = process.env.REPLICA_URL ? null : spawn(process.execPath, ['scripts/serve.mjs', 'dist'], { stdio: 'ignore', env: { ...process.env, PORT: '4182' } });
  let browser;
  const report = [];
  try {
    await new Promise(resolve => setTimeout(resolve, 1200));
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--enable-unsafe-swiftshader'] });
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
      const page = await context.newPage(), errors = [], blocked = [], httpErrors = [];
      await context.route('**/*', route => {
        const url = route.request().url();
        if (url.startsWith(local) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
        blocked.push(url); return route.abort();
      });
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { if (response.status() >= 400) httpErrors.push(`${response.status()} ${response.url()}`); });
      const item = { width, errors, blocked, httpErrors };
      try {
        await page.goto(local, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(4500);
        assert.match(await page.locator('h1:visible').first().textContent(), /Your smart AI assist in pocket/);
        item.overflow = await page.evaluate(() => { scrollTo({ left: 1000, top: 0, behavior: 'instant' }); return { x: scrollX, width: document.documentElement.scrollWidth, viewport: innerWidth }; });
        assert.equal(item.overflow.x, 0, 'horizontal scrolling should be unavailable');
        if (width === 1440 || width === 390) {
          const cookie = page.locator('text=Okay').first();
          if (await onScreen(cookie)) { await cookie.click(); await page.waitForTimeout(1600); item.cookieDismissed = !await onScreen(cookie); assert.equal(item.cookieDismissed, true); }
          if (width === 390) {
            const menu = page.locator('.bio-menu-toggle:visible').first();
            const link = page.locator('.bio-nav a[href="#cerebo-showcase"]:visible').first();
            item.menuBefore = await onScreen(link);
            await menu.click(); await page.waitForTimeout(800);
            item.menuAfter = await onScreen(link);
            assert.equal(item.menuAfter, true);
            await menu.click(); await page.waitForTimeout(500);
          }
          const price = () => page.locator('[data-framer-name="Price"]:visible').allTextContents();
          item.monthly = await price();
          const yearly = page.locator('p:visible').filter({ hasText: /^Yearly$/ }).first();
          await yearly.click(); await page.waitForTimeout(700);
          item.yearly = await price();
          assert.notDeepEqual(item.monthly, item.yearly);
          const question = page.locator('[data-framer-name="Question"]:visible').first();
          await question.scrollIntoViewIfNeeded(); await page.waitForTimeout(700);
          item.faqBefore = await inspectQuestion(question);
          await question.click(); await page.waitForTimeout(800);
          item.faqAfter = await inspectQuestion(question);
          assert.ok(item.faqBefore.some((ancestor, index) => Math.abs(ancestor.height - item.faqAfter[index]?.height) > 20), 'FAQ container should change height');
        }
        const broken = await page.evaluate(() => [...document.images].filter(image => image.complete && !image.naturalWidth && image.getBoundingClientRect().width > 0).map(image => image.currentSrc));
        item.broken = broken;
        assert.deepEqual(broken, []);
        assert.deepEqual(errors, []);
        assert.deepEqual(httpErrors, []);
        assert.deepEqual(blocked, [], 'the homepage should not request an external asset');
        item.pass = true;
      } catch (error) { item.pass = false; item.failure = String(error); process.exitCode = 1; }
      await context.close();
      report.push(item);
      console.log(JSON.stringify(item));
      await fs.writeFile(path.join(output, 'smoke.json'), JSON.stringify(report, null, 2));
    }
  } finally { await browser?.close(); server?.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
