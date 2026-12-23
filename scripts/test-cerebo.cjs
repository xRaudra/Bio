const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const sharp = require(process.env.SHARP_MODULE || 'sharp');

const output = path.resolve(process.env.EVIDENCE_DIR || '../cerebo-evidence');
const base = process.env.REPLICA_URL || 'http://127.0.0.1:4190/';
const widths = (process.env.WIDTHS || '1440,768,390').split(',').map(Number);

async function screenshotDifference(first, second) {
  const a = await sharp(first).resize(240, 240, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const b = await sharp(second).resize(240, 240, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
  return total / a.length;
}

async function check(browser, width, mode = 'normal') {
  const page = await browser.newPage({ viewport: { width, height: width <= 500 ? 844 : 900 }, deviceScaleFactor: width <= 500 ? 2 : 1, hasTouch: width <= 500, isMobile: width <= 500, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
  const result = { width, mode, errors: [], failures: [], external: [], assetHits: 0, consoleErrors: [] };
  page.on('pageerror', error => result.errors.push(error.message));
  page.on('requestfailed', request => result.failures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => { if (response.status() >= 400) result.failures.push({ url: response.url(), status: response.status() }); });
  page.on('request', request => {
    if (request.url().includes('CEREBO_v37.glb')) result.assetHits++;
    if (/^https?:/.test(request.url()) && !request.url().startsWith(base)) result.external.push(request.url());
  });
  page.on('console', message => { if (message.type() === 'error') result.consoleErrors.push(message.text()); });
  const delayedImage = { requested: false, released: false };
  if (width === 1440 && mode === 'normal' && !process.env.REPLICA_URL) {
    await page.route('**/cerebo/assets/bioscan-logo.webp?scale-down-to=512*', async route => {
      delayedImage.requested = true;
      await new Promise(resolve => setTimeout(resolve, 15000));
      await route.continue();
      delayedImage.released = true;
    });
  }
  try {
    await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.evaluate(() => document.fonts.ready);
    const section = page.locator('#cerebo-showcase');
    await section.waitFor({ state: 'visible' });
    if (mode !== 'reduced') {
      const journey = page.locator('.bio-journey-stage');
      await journey.waitFor({state:'attached', timeout:60000});
      await page.waitForFunction(() => ['ready','fallback'].includes(document.querySelector('.bio-journey-stage')?.dataset.state),null,{timeout:60000});
      if (mode === 'fallback') {
        assert.equal(await journey.getAttribute('data-state'),'fallback');
        assert.equal(await journey.locator('.bio-journey-poster').isVisible(),true);
      } else {
        assert.equal(await journey.getAttribute('data-state'),'ready');
        assert.equal(await page.locator('.bio-journey-stage canvas').count(),1);
        assert.equal(await page.locator('.bio-hero-canvas canvas,.ce-canvas canvas,.bio-footer-model-canvas canvas').count(),0);
        await journey.locator('canvas').evaluate(canvas => { canvas.dataset.testIdentity='persistent'; });
        const checkpoints = ['.bio-trust .bio-journey-slot','#screening-challenge .bio-journey-slot','.ce-media','#product-benefits .bio-journey-slot','#technology-research .bio-journey-slot','#clinical-evidence .bio-journey-slot','#who-we-serve .bio-journey-slot','.bio-impact .bio-journey-slot','#about-us .bio-journey-slot','#resources .bio-journey-slot','#faq .bio-journey-slot'];
        for (const selector of checkpoints) {
          await page.locator(selector).evaluate(element => { const r=element.getBoundingClientRect(); window.scrollTo(0,scrollY+r.top+r.height/2-innerHeight*.52); });
          await page.waitForTimeout(350);
          assert.equal(await journey.locator('canvas').getAttribute('data-test-identity'),'persistent');
          assert.equal(await journey.locator('canvas').count(),1);
          const placement=await journey.evaluate(el=>({location:el.dataset.location,zone:el.dataset.zone}));
          assert.ok(placement.location==='section'||placement.location==='showcase', 'Model should reach '+selector+'; got '+JSON.stringify(placement));
        }
        await page.locator('.ce-media').evaluate(element=>{const r=element.getBoundingClientRect();scrollTo(0,scrollY+r.top+r.height/2-innerHeight*.52);});
        await page.waitForTimeout(500);
        await section.locator('[data-view="02_display"]').click();
        assert.equal(await section.locator('.ce-poster').isVisible(),true);
        await section.locator('[data-view="3d"]').click();
        assert.equal(await section.locator('.ce-poster').isVisible(),false);
        assert.equal(await section.locator('[data-action="in"],[data-action="out"]').count(),0);
        await page.locator('footer.bio-compact-footer').evaluate(element=>scrollTo(0,scrollY+element.getBoundingClientRect().top-innerHeight*.52+2));
        await page.waitForTimeout(500);
        assert.equal(await journey.getAttribute('data-location'),'footer');
        assert.equal(await journey.locator('canvas').getAttribute('data-test-identity'),'persistent');
        assert.equal(result.assetHits,1,'Only one CEREBO model should load');
        await page.evaluate(()=>scrollTo(0,0));
        await page.waitForTimeout(500);
        assert.equal(await journey.getAttribute('data-location'),'hero');
      }
      result.overflow=await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
      assert.equal(result.overflow.viewport,result.overflow.scrollWidth);
      assert.deepEqual(result.errors,[]);
      result.pass=true;
      return result;
    }

    if (width === 1440 && mode === 'normal' && !process.env.REPLICA_URL) {
      result.mountedBeforeUnrelatedImage = delayedImage.requested && !delayedImage.released;
      assert.equal(result.mountedBeforeUnrelatedImage, true, 'Showcase must mount without waiting for unrelated page imagery');
    }
    assert.equal(await section.count(), 1);
    assert.equal(await page.locator('header[data-framer-name="Hero"]').count(),1);
    assert.match(await page.locator('header[data-framer-name="Hero"] h1:visible').first().textContent(), /Brain injury screening at the point of care\./);
    const initialGLB = result.assetHits;
    const media = section.locator('.ce-media');
    const stage = section.locator('.ce-stage');
    const host = section.locator('.ce-canvas');
    await section.scrollIntoViewIfNeeded();
    await media.scrollIntoViewIfNeeded();
    if (mode === 'fallback') {
      await page.waitForFunction(() => document.querySelector('.ce-stage')?.dataset.state === 'fallback', null, { timeout: 60000 });
      assert.equal(await section.locator('.ce-poster').isVisible(), true);
      await section.locator('[data-view="02_display"]').click();
      await page.locator('.ce-poster').evaluate(image => image.decode());
      assert.equal(await stage.getAttribute('data-mode'), '02_display');
      result.fallback = true;
    } else {
      await page.waitForFunction(() => document.querySelector('.ce-stage')?.dataset.state === 'ready', null, { timeout: 60000 });
      await page.waitForTimeout(900);
      const initial = await host.evaluate(element => ({ yaw: +element.dataset.yaw, distance: +element.dataset.distance, azimuth: +element.dataset.azimuth, frames: +element.dataset.frames, triangles: +element.dataset.triangles, drawCalls: +element.dataset.drawCalls, dpr: element.querySelector('canvas').width / element.clientWidth }));
      assert.ok(initial.triangles >= 100000, `Expected complete evaluated mesh, got ${initial.triangles} triangles`);
      assert.ok(initial.dpr <= (width <= 500 ? 1.3 : 1.7));
      const original = await media.screenshot({ path: path.join(output, `cerebo-${width}-${mode}-3d.png`) });
      await page.evaluate(() => scrollBy({ top: 120, behavior: 'instant' }));
      await page.waitForTimeout(900);
      const scrolled = Number(await host.getAttribute('data-yaw'));
      if (mode !== 'reduced') assert.ok(Math.abs(scrolled - initial.yaw) > .005, 'Scroll must change orbit yaw');
      else assert.ok(Math.abs(scrolled - initial.yaw) < .0001, 'Reduced motion must leave yaw stable');
      await section.locator('[data-action="right"]').click();
      await page.waitForTimeout(700);
      const rotated = Number(await host.getAttribute('data-azimuth'));
      assert.ok(Math.abs(rotated - initial.azimuth) > .1, 'Rotation button must move the camera');
      const rotatedImage = await media.screenshot();
      assert.ok(await screenshotDifference(original, rotatedImage) > .5, 'Rotated render should visibly change');
      assert.equal(await section.locator('[data-action="in"], [data-action="out"]').count(), 0, 'Zoom controls must be absent');
      const beforeZoom = Number(await host.getAttribute('data-distance'));
      await host.locator('canvas').press('+');
      await page.waitForTimeout(500);
      const afterZoomKey = Number(await host.getAttribute('data-distance'));
      assert.ok(Math.abs(afterZoomKey - beforeZoom) < .001, 'Zoom shortcut must not change camera distance');
      await section.locator('[data-action="reset"]').click();
      await page.waitForTimeout(600);
      await media.scrollIntoViewIfNeeded();
      const canvas = host.locator('canvas');
      const bounds = await canvas.boundingBox();
      const x = bounds.x + bounds.width * .42, y = bounds.y + bounds.height * .5;
      const beforeDrag = Number(await host.getAttribute('data-azimuth'));
      if (width <= 500) {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let step = 1; step <= 6; step++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + step * 11, y }] });
          await page.waitForTimeout(25);
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await cdp.detach();
      } else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 90, y + 8, { steps: 10 });
        await page.mouse.up();
      }
      await page.waitForTimeout(800);
      const afterDrag = Number(await host.getAttribute('data-azimuth'));
      assert.ok(Math.abs(afterDrag - beforeDrag) > .08, 'Pointer or touch dragging must actually orbit the model');
      await canvas.focus();
      const beforeKey = Number(await host.getAttribute('data-azimuth'));
      await canvas.press('ArrowRight');
      await page.waitForTimeout(400);
      assert.ok(Math.abs(Number(await host.getAttribute('data-azimuth')) - beforeKey) > .1, 'Keyboard orbit must work');
      await section.locator('[data-action="reset"]').click();
      await page.waitForTimeout(400);
      result.viewer = { initial, scrolled, rotatedAzimuth: rotated, zoomDisabled: true, rotationImageDifference: await screenshotDifference(original, rotatedImage), initiallyFetched: initialGLB };
      result.dragAzimuthChange = Math.abs(afterDrag - beforeDrag);
      result.keyboardOrbit = true;
      if (width === 1440) {
        for (let step = 0; step < 9; step++) await section.locator('[data-action="right"]').click();
        await page.waitForTimeout(600);
        await media.screenshot({ path: path.join(output, 'cerebo-1440-rear-3d.png') });
        await section.locator('[data-action="reset"]').click();
      }
      for (const id of ['01_side_three_quarter','02_display','03_sensor','04_side_profile','05_opposite']) {
        await section.locator(`[data-view="${id}"]`).click();
        const poster = section.locator('.ce-poster');
        await poster.evaluate(image => image.decode());
        assert.ok((await poster.getAttribute('src')).includes(id));
        assert.equal(await poster.isVisible(), true);
        assert.equal(await stage.getAttribute('data-state'), 'image');
      }
      await section.locator('[data-view="3d"]').click();
      await page.waitForTimeout(600);
      assert.equal(await stage.getAttribute('data-state'), 'ready');
      assert.equal(result.assetHits, 1, 'Model should be loaded only once');
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(800);
      const before = Number(await host.getAttribute('data-frames'));
      await page.waitForTimeout(350);
      assert.equal(Number(await host.getAttribute('data-frames')), before, 'Offscreen viewer should stop rendering');
      await section.scrollIntoViewIfNeeded();
      await media.scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(output, `cerebo-${width}-${mode}-viewport.png`) });
      if (width === 1440 && mode === 'normal') {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(1000);
        assert.equal(await section.count(), 1);
        assert.equal(await page.locator('header[data-framer-name="Hero"]').count(),1);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(1000);
        result.responsiveResize = true;
      }
    }
    result.overflow = await page.evaluate(() => ({ viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    assert.equal(result.overflow.viewport, result.overflow.scrollWidth);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.external, []);
    assert.deepEqual(result.failures, []);
    result.pass = true;
  } catch (error) {
    result.pass = false;
    result.failure = String(error);
    await page.screenshot({ path: path.join(output, `cerebo-${width}-${mode}-error.png`) }).catch(() => {});
  } finally { await page.close(); }
  return result;
}

(async () => {
  await fs.mkdir(output, { recursive: true });
  const server = process.env.REPLICA_URL ? null : spawn(process.execPath, ['scripts/serve.mjs', 'dist'], { env: { ...process.env, PORT: '4190' }, stdio: 'ignore' });
  let browser;
  const results = [];
  const save = async result => { results.push(result); console.log(JSON.stringify(result)); await fs.writeFile(path.join(output, 'results.json'), JSON.stringify(results, null, 2)); };
  try {
    await new Promise(resolve => setTimeout(resolve, 1000));
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ['--enable-unsafe-swiftshader'] });
    for (const width of widths) await save(await check(browser, width));
    if (process.env.CEREBO_QUICK !== '1') {
      await save(await check(browser, 390, 'reduced'));
      await browser.close();
      browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ['--disable-webgl', '--disable-webgl2'] });
      await save(await check(browser, 390, 'fallback'));
    }
    if (results.some(result => !result.pass)) process.exitCode = 1;
  } finally { await browser?.close(); server?.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
