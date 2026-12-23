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
        assert.match(await page.locator('h1:visible').first().textContent(), /Brain injury screening at the point of care\./);
        assert.equal(await page.title(), 'Bioscan Research');
        assert.equal(await page.locator('#bio-home-content h2:not(#book-demo)').count(), 12);
        assert.equal(await page.locator('#enquiry-form:visible').count(), 1);
        assert.equal(await page.locator('.bio-support-button:visible').count(), 2);
        assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'), 'https://bio-three-beta.vercel.app/cerebo/assets/bioscan-social-preview.jpg');
        item.overflow = await page.evaluate(() => { scrollTo({ left: 1000, top: 0, behavior: 'instant' }); return { x: scrollX, width: document.documentElement.scrollWidth, viewport: innerWidth }; });
        assert.equal(item.overflow.x, 0, 'horizontal scrolling should be unavailable');
        if (width === 1440 || width === 390) {
          const cookie = page.locator('text=Okay').first();
          if (await onScreen(cookie)) { await cookie.click(); await page.waitForTimeout(1600); item.cookieDismissed = !await onScreen(cookie); assert.equal(item.cookieDismissed, true); }
          if (width === 390) {
            const menu = page.locator('.bio-menu-toggle:visible').first();
            const trigger = page.locator('.bio-nav [data-mega-group="cerebo"]');
            item.menuBefore = await onScreen(trigger);
            await menu.click(); await page.waitForTimeout(800);
            item.menuAfter = await onScreen(trigger);
            assert.equal(item.menuAfter, true);
            await trigger.click();
            assert.equal(await page.locator('#bio-mega-menu').isVisible(), true);
            assert.equal(await page.locator('#bio-mega-menu a[href="#cerebo-showcase"]').count(), 1);
            await menu.click(); await page.waitForTimeout(500);
          }
          if (width === 1440) {
            await page.locator('[data-mega-group="technology"]').hover();
            const dropdown = page.locator('#bio-mega-menu');
            await dropdown.waitFor();
            const initial = await dropdown.locator('img').getAttribute('src');
            await dropdown.locator('.bio-mega-item').nth(1).hover();
            assert.notEqual(await dropdown.locator('img').getAttribute('src'), initial);
            await page.mouse.move(30, 700);
            await dropdown.waitFor({ state: 'hidden' });
            item.megaPreviewChanged = true;
          }
          if (width === 390) await page.locator('.bio-menu-toggle').click();
          await page.locator('.bio-demo-link').click();
          await page.waitForFunction(() => document.querySelector('#enquiry-type')?.value === 'demo');
          const form = page.locator('#enquiry-form');
          await form.getByLabel('Full name').fill('Preview test');
          await form.getByLabel('Work email').fill('preview@example.test');
          await form.getByRole('button', { name: 'Send enquiry' }).click();
          assert.match(await form.getByRole('status').textContent(), /not been sent/);
          item.enquiryPreview = true;
          await page.getByRole('button', { name: 'Chat with Us' }).click();
          assert.match(await page.locator('#bio-support-panel').innerText(), /Chat preview/);
          await page.getByRole('button', { name: 'Close support panel' }).click();
          const question = page.locator('#faq details').first();
          await question.scrollIntoViewIfNeeded();
          assert.equal(await question.getAttribute('open'), null);
          await question.locator('summary').click();
          item.faqExpanded = await question.getAttribute('open') !== null;
          assert.equal(item.faqExpanded, true);
          await question.locator('summary').click();
          assert.equal(await question.getAttribute('open'), null);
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
