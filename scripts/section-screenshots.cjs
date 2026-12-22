const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require(process.env.SHARP_MODULE || 'sharp');

const directory = path.resolve(process.argv[2] || 'evidence');
const output = path.join(directory, 'sections');
const widths = [1440, 390];

async function run() {
  await fs.mkdir(output, { recursive: true });
  const report = [];
  for (const width of widths) {
    const reference = JSON.parse(await fs.readFile(path.join(directory, `reference-${width}.json`), 'utf8'));
    const files = ['reference', 'replica'].map(label => path.join(directory, `${label}-${width}-full.png`));
    const metadata = await Promise.all(files.map(file => sharp(file).metadata()));
    const maxHeight = Math.min(...metadata.map(item => item.height));
    const regionWidth = Math.min(width, ...metadata.map(item => item.width));
    for (let index = 0; index < reference.sections.length; index++) {
      const section = reference.sections[index];
      const start = index === 0 ? 0 : Math.max(0, Math.floor(section.y - 120));
      const end = index + 1 < reference.sections.length ? Math.floor(reference.sections[index + 1].y - 120) : maxHeight;
      const height = Math.min(end, maxHeight) - start;
      if (height < 1) continue;
      const rect = { left: 0, top: start, width: regionWidth, height };
      const slug = `${width}-${String(index+1).padStart(2, '0')}`;
      const pixels = [];
      for (let side = 0; side < 2; side++) {
        const label = side === 0 ? 'reference' : 'replica';
        const image = sharp(files[side]).extract(rect).removeAlpha();
        await image.clone().png().toFile(path.join(output, `${label}-${slug}.png`));
        pixels.push(await image.raw().toBuffer());
      }
      const diff = Buffer.alloc(pixels[0].length), overlay = Buffer.alloc(diff.length);
      let absoluteError = 0;
      for (let index = 0; index < diff.length; index++) {
        const difference = Math.abs(pixels[0][index] - pixels[1][index]);
        diff[index] = Math.min(255, difference * 4);
        overlay[index] = Math.round((pixels[0][index] + pixels[1][index]) / 2);
        absoluteError += difference;
      }
      const raw = { width: regionWidth, height, channels: 3 };
      await sharp(diff, { raw }).png().toFile(path.join(output, `difference-${slug}.png`));
      await sharp(overlay, { raw }).png().toFile(path.join(output, `overlay-${slug}.png`));
      report.push({ width, section: section.text, slug, start, height, meanAbsoluteError: absoluteError / diff.length });
    }
  }
  await fs.writeFile(path.join(output, 'sections.json'), JSON.stringify(report, null, 2));
}
run().catch(error => { console.error(error); process.exitCode = 1; });
