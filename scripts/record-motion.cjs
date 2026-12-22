const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const output = path.resolve(process.env.EVIDENCE_DIR || 'evidence-motion');
const local = 'http://127.0.0.1:4181/';
const reference = 'https://geniai.framer.website/';
const executablePath = process.env.CHROME_PATH || undefined;

async function record(browser, width, url, label) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const folder = path.join(output, `${label}-${width}-frames`);
  await fs.mkdir(folder, { recursive: true });
  const frames = [], writes = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = `frame-${String(frames.length).padStart(5, '0')}.jpg`;
    frames.push({ file, timestamp: metadata.timestamp });
    writes.push(fs.writeFile(path.join(folder, file), Buffer.from(data, 'base64')));
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 78, maxWidth: 960, maxHeight: 900, everyNthFrame: 2 });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(4500);
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'smooth' }));
  await page.waitForTimeout(2300);
  await cdp.send('Page.stopScreencast');
  await Promise.all(writes);
  await context.close();
  if (frames.length < 2) throw new Error('Insufficient screencast frames');
  const concat = frames.flatMap((frame, index) => index + 1 < frames.length ? [`file '${frame.file}'`, `duration ${Math.max(.01, frames[index+1].timestamp-frame.timestamp)}`] : [`file '${frame.file}'`]).join('\n');
  await fs.writeFile(path.join(folder, 'frames.txt'), concat);
  await fs.writeFile(path.join(folder, 'timestamps.json'), JSON.stringify(frames, null, 2));
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(folder, 'frames.txt'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(output, `${label}-${width}.mp4`)], { stdio: 'inherit' });
  return { label, width, frames: frames.length, durationSeconds: frames.at(-1).timestamp - frames[0].timestamp };
}

(async () => {
  await fs.mkdir(output, { recursive: true });
  const server = spawn(process.execPath, ['scripts/serve.mjs', 'site'], { stdio: 'ignore', env: { ...process.env, PORT: '4181' } });
  let browser;
  try {
    await new Promise(resolve => setTimeout(resolve, 1200));
    browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-unsafe-swiftshader'] });
    const results = [];
    for (const width of [1440, 390]) for (const [url, label] of [[reference, 'reference'], [local, 'replica']]) {
      const item = await record(browser, width, url, label);
      results.push(item);
      console.log(JSON.stringify(item));
      await fs.writeFile(path.join(output, 'recordings.json'), JSON.stringify(results, null, 2));
    }
  } finally { await browser?.close(); server.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
