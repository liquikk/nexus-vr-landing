// Rasterises design/art/*.svg into AVIF/WebP images for the site.
// Usage: node design/render.cjs   (needs `playwright` and `sharp` installed)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const sharp = require('sharp');

const ART = path.join(__dirname, 'art');
const OUT = path.join(__dirname, '..', 'assets', 'img');
const WIDTHS = [480, 800];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 1200 } });
  for (const file of fs.readdirSync(ART).filter((f) => f.endsWith('.svg'))) {
    const name = file.replace(/\.svg$/, '');
    await page.goto('file://' + path.join(ART, file));
    const png = await page.screenshot({ type: 'png' });
    for (const w of WIDTHS) {
      await sharp(png).resize({ width: w }).avif({ quality: 52 }).toFile(path.join(OUT, `${name}-${w}.avif`));
      await sharp(png).resize({ width: w }).webp({ quality: 80 }).toFile(path.join(OUT, `${name}-${w}.webp`));
    }
    console.log('rendered', name);
  }
  await browser.close();
})();
