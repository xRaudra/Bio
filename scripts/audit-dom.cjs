const fs = require('node:fs/promises');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const { spawn } = require('node:child_process');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const output = path.resolve(process.env.EVIDENCE_DIR || 'evidence-dom');
const local = 'http://127.0.0.1:4184/';
const reference = 'https://geniai.framer.website/';
const computedStyles = ['display', 'visibility', 'position', 'z-index', 'width', 'height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'gap', 'flex-direction', 'align-items', 'justify-content', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'color', 'background-color', 'background-image', 'background-size', 'background-position', 'border-radius', 'border-top-width', 'border-top-color', 'box-shadow', 'filter', 'backdrop-filter', 'opacity', 'transform', 'transform-origin', 'animation-name', 'animation-duration', 'animation-delay', 'animation-timing-function', 'transition-property', 'transition-duration', 'transition-delay', 'transition-timing-function', 'overflow-x', 'overflow-y', 'object-fit', 'object-position', 'cursor', 'pointer-events'];

(async () => {
  await fs.mkdir(output, { recursive: true });
  const server = spawn(process.execPath, ['scripts/serve.mjs', 'site'], { stdio: 'ignore', env: { ...process.env, PORT: '4184' } });
  let browser;
  try {
    await new Promise(resolve => setTimeout(resolve, 1200));
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--enable-unsafe-swiftshader'] });
    const summary = [];
    for (const width of [1440, 390]) for (const [url, label] of [[reference, 'reference'], [local, 'replica']]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await page.goto(url, { waitUntil: 'load', timeout: 90000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(5000);
      const snapshot = await cdp.send('DOMSnapshot.captureSnapshot', { computedStyles, includePaintOrder: true, includeDOMRects: true });
      const html = await page.content();
      await fs.writeFile(path.join(output, `${label}-${width}-dom.json.gz`), gzipSync(JSON.stringify({ computedStyles, ...snapshot })));
      await fs.writeFile(path.join(output, `${label}-${width}-runtime.html.gz`), gzipSync(html));
      summary.push({ label, width, nodeCount: snapshot.documents.reduce((count, document) => count + document.nodes.nodeName.length, 0), layoutCount: snapshot.documents.reduce((count, document) => count + document.layout.nodeIndex.length, 0), computedStyles: computedStyles.length });
      await context.close();
      console.log(JSON.stringify(summary.at(-1)));
    }
    await fs.writeFile(path.join(output, 'dom-summary.json'), JSON.stringify(summary, null, 2));
  } finally { await browser?.close(); server.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
