const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require(process.env.SHARP_MODULE || 'sharp');

const directory = path.resolve(process.argv[2] || 'evidence-interactions');

async function metric(reference, replica) {
  const [a, b] = await Promise.all([sharp(reference).removeAlpha().raw().toBuffer({ resolveWithObject: true }), sharp(replica).removeAlpha().raw().toBuffer({ resolveWithObject: true })]);
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) throw new Error('Screenshot dimensions differ');
  const width = a.info.width, height = a.info.height;
  let error = 0, ssim = 0, windows = 0;
  const delta = Buffer.alloc(a.data.length);
  for (let i = 0; i < delta.length; i++) { const difference = Math.abs(a.data[i] - b.data[i]); delta[i] = Math.min(255, difference * 4); error += difference; }
  for (let y = 0; y < height; y += 8) for (let x = 0; x < width; x += 8) {
    let u = 0, v = 0, uu = 0, vv = 0, uv = 0, n = 0;
    for (let yy = y; yy < Math.min(y + 8, height); yy++) for (let xx = x; xx < Math.min(x + 8, width); xx++) {
      const i = (yy * width + xx) * 3;
      const p = a.data[i] * .299 + a.data[i+1] * .587 + a.data[i+2] * .114;
      const q = b.data[i] * .299 + b.data[i+1] * .587 + b.data[i+2] * .114;
      u += p; v += q; uu += p*p; vv += q*q; uv += p*q; n++;
    }
    u /= n; v /= n;
    ssim += ((2*u*v + 6.5025) * (2*(uv/n-u*v) + 58.5225)) / ((u*u + v*v + 6.5025) * (uu/n-u*u + vv/n-v*v + 58.5225));
    windows++;
  }
  await sharp(delta, { raw: { width, height, channels: 3 } }).png().toFile(path.join(directory, path.basename(reference).replace('reference-', 'difference-')));
  return { ssim: ssim / windows, meanAbsoluteError: error / delta.length };
}

(async () => {
  const files = (await fs.readdir(directory)).filter(file => /^reference-.*\.png$/.test(file));
  const results = [];
  for (const file of files) {
    const counterpart = file.replace('reference-', 'replica-');
    try { await fs.access(path.join(directory, counterpart)); } catch { continue; }
    results.push({ file, ...await metric(path.join(directory, file), path.join(directory, counterpart)) });
  }
  await fs.writeFile(path.join(directory, 'frame-metrics.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
})().catch(error => { console.error(error); process.exitCode = 1; });
