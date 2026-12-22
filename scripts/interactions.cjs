const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const output = path.resolve(process.env.EVIDENCE_DIR || 'evidence-interactions');
const local = 'http://127.0.0.1:4180/';
const reference = 'https://geniai.framer.website/';
const executablePath = process.env.CHROME_PATH || undefined;

async function visibleNamed(page, name) {
  return page.locator(`[data-framer-name="${name}"]:visible`).first();
}

async function readState(page) {
  return page.evaluate(() => {
    const visible = element => element.getBoundingClientRect().width > 0 && element.getBoundingClientRect().height > 0;
    const inspect = element => {
      const style = getComputedStyle(element), rect = element.getBoundingClientRect();
      return { text: element.textContent?.trim().slice(0, 100), opacity: style.opacity, transform: style.transform, height: Math.round(rect.height * 100) / 100, width: Math.round(rect.width * 100) / 100 };
    };
    const heading = [...document.querySelectorAll('h1')].find(visible);
    const effectiveOpacity = element => {
      let opacity = 1;
      for (let node = element; node && node !== document.body; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
      return opacity;
    };
    const headingLeaves = heading ? [...heading.querySelectorAll('span')].filter(element => element.textContent?.trim() && !element.querySelector('span')) : [];
    const questions = [...document.querySelectorAll('[data-framer-name="Question"]')].filter(visible).map(inspect);
    const answers = [...document.querySelectorAll('[data-framer-name="Answer"]')].filter(visible).map(inspect);
    const prices = [...document.querySelectorAll('[data-framer-name="Price"]')].filter(visible).map(inspect);
    return { scroll: scrollY, heading: heading && inspect(heading), headingText: heading?.textContent, headingOpacity: heading && effectiveOpacity(heading), headingLeafOpacity: headingLeaves.map(effectiveOpacity), questions, answers, prices };
  });
}

async function run(browser, width, url, label) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const result = { width, label, errors, events: [] };
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    await page.evaluate(() => document.fonts.ready);
    const animationStart = performance.now();
    for (const delay of [0, 400, 800, 1600, 2400, 4000]) {
      await page.waitForTimeout(Math.max(0, delay - (performance.now() - animationStart)));
      const elapsedMs = performance.now() - animationStart;
      result.events.push({ name: `entrance-${delay}`, elapsedMs, state: await readState(page) });
      await page.screenshot({ path: path.join(output, `${label}-${width}-entrance-${delay}.png`) });
    }
    const cookie = page.getByText('Okay', { exact: true }).first();
    if (await cookie.isVisible()) {
      await cookie.click(); await page.waitForTimeout(400);
      result.events.push({ name: 'cookie-dismiss', visible: await cookie.isVisible() });
    }
    if (width > 500) {
      const link = page.locator('a[href$="/features"]:visible').first();
      if (await link.isVisible()) {
        await link.hover(); await page.waitForTimeout(400);
        await page.screenshot({ path: path.join(output, `${label}-${width}-nav-hover.png`) });
        await link.click(); await page.waitForTimeout(1600);
        result.events.push({ name: 'features-navigation', pathname: new URL(page.url()).pathname, url: page.url() });
        await page.goto(url, { waitUntil: 'load', timeout: 90000 });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(2000);
      }
    } else {
      const candidates = await page.evaluate(() => [...document.querySelectorAll('[data-framer-name]')].filter(element => /menu|hamburger|navigation/i.test(element.getAttribute('data-framer-name')) && element.getBoundingClientRect().width && element.getBoundingClientRect().height).map(element => ({ name: element.getAttribute('data-framer-name'), role: element.getAttribute('role'), tag: element.tagName, text: element.textContent?.slice(0, 80) })));
      result.events.push({ name: 'mobile-navigation-candidates', candidates });
      const menu = page.locator('[data-framer-name*="Menu" i]:visible, [aria-label*="menu" i]:visible, [data-framer-name*="Hamburger" i]:visible').first();
      if (await menu.count()) {
        await menu.click(); await page.waitForTimeout(600);
        result.events.push({ name: 'mobile-open-menu', state: await readState(page), links: await page.locator('a:visible').allTextContents() });
        await page.screenshot({ path: path.join(output, `${label}-${width}-mobile-menu.png`) });
        if (await menu.isVisible()) { await menu.click(); await page.waitForTimeout(600); }
      }
    }
    const toggle = page.locator('p:visible').filter({ hasText: /^Yearly$/ }).first();
    if (await toggle.count()) {
      await toggle.scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
      result.events.push({ name: 'pricing-before', state: await readState(page) });
      await toggle.click(); await page.waitForTimeout(800);
      result.events.push({ name: 'pricing-after', state: await readState(page) });
      await page.screenshot({ path: path.join(output, `${label}-${width}-pricing.png`) });
    }
    const question = await visibleNamed(page, 'Question');
    if (await question.count()) {
      await question.scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
      result.events.push({ name: 'faq-before', state: await readState(page) });
      await question.click(); await page.waitForTimeout(700);
      result.events.push({ name: 'faq-after', state: await readState(page) });
      await page.screenshot({ path: path.join(output, `${label}-${width}-faq.png`) });
    }
  } catch (error) { result.failure = String(error); }
  await context.close();
  return result;
}

(async () => {
  await fs.mkdir(output, { recursive: true });
  const server = spawn(process.execPath, ['scripts/serve.mjs', 'site'], { stdio: 'ignore', env: { ...process.env, PORT: '4180' } });
  let browser;
  try {
    await new Promise(resolve => setTimeout(resolve, 1200));
    browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-unsafe-swiftshader'] });
    const results = [];
    for (const width of [1440, 390]) {
      for (const [url, label] of [[reference, 'reference'], [local, 'replica']]) {
        const result = await run(browser, width, url, label);
        results.push(result);
        console.log(JSON.stringify({ width, label, errors: result.errors, events: result.events.map(event => event.name), failure: result.failure }));
        await fs.writeFile(path.join(output, 'interactions.json'), JSON.stringify(results, null, 2));
      }
    }
  } finally { await browser?.close(); server.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
