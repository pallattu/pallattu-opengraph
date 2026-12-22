import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildCardHtml({
  quote = '',
  reference = '',
  badge = '',
  brand = '',
  domain = '',
  isMalayalam = false,
  backgroundDataUrl = '',
}) {
  const cleanQuote = String(quote || '').replace(/\s+/g, ' ').trim();
  const len = cleanQuote.length;
  let fontSize = isMalayalam ? 34 : 42;
  if (len > 240) fontSize = isMalayalam ? 25 : 30;
  else if (len > 170) fontSize = isMalayalam ? 28 : 34;
  else if (len > 120) fontSize = isMalayalam ? 31 : 38;

  const fontStack = isMalayalam
    ? '"Noto Sans Malayalam", "Malayalam Sangam MN", "Kohinoor Malayalam", sans-serif'
    : '"Noto Serif", Georgia, "Times New Roman", serif';

  const bgCss = backgroundDataUrl
    ? `background-image: linear-gradient(180deg, rgba(9,13,22,0.58) 0%, rgba(9,13,22,0.70) 50%, rgba(9,13,22,0.84) 100%), url("${backgroundDataUrl}"); background-size: cover; background-position: center;`
    : 'background: linear-gradient(135deg, #152033 0%, #0b1220 100%);';

  return `<!doctype html>
<html lang="${isMalayalam ? 'ml' : 'en'}">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  .card {
    width: 1200px;
    height: 630px;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 58px 86px 52px;
    ${bgCss}
    color: #ffffff;
    font-family: ${fontStack};
    text-align: center;
  }
  .frame {
    position: absolute;
    inset: 30px;
    border: 1.5px solid rgba(243, 208, 138, 0.36);
    border-radius: 18px;
    pointer-events: none;
  }
  .badge {
    font-size: ${isMalayalam ? '20px' : '17px'};
    font-weight: 700;
    color: #f3d08a;
    letter-spacing: ${isMalayalam ? '0' : '0.18em'};
    text-transform: ${isMalayalam ? 'none' : 'uppercase'};
  }
  .body {
    max-width: 960px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
  }
  .quote {
    font-size: ${fontSize}px;
    line-height: ${isMalayalam ? '1.58' : '1.38'};
    font-weight: 400;
    color: #ffffff;
    text-wrap: balance;
    text-shadow: 0 2px 18px rgba(0, 0, 0, 0.45);
  }
  .divider {
    width: 84px;
    height: 2px;
    background: rgba(243, 208, 138, 0.8);
  }
  .reference {
    font-size: ${isMalayalam ? '27px' : '26px'};
    font-weight: 700;
    color: #f8fafc;
  }
  .footer {
    font-size: 17px;
    font-weight: 600;
    color: rgba(248, 250, 252, 0.78);
    letter-spacing: ${isMalayalam ? '0' : '0.02em'};
  }
</style>
</head>
<body>
  <div class="card">
    <div class="frame"></div>
    <div class="badge">${escapeHtml(badge)}</div>
    <div class="body">
      <div class="quote">&ldquo;${escapeHtml(cleanQuote)}&rdquo;</div>
      <div class="divider"></div>
      <div class="reference">${escapeHtml(reference)}</div>
    </div>
    <div class="footer">${escapeHtml(brand)}${domain ? ` &nbsp;&middot;&nbsp; ${escapeHtml(domain)}` : ''}</div>
  </div>
</body>
</html>`;
}

async function main() {
  const args = process.argv.slice(2);
  const manifestArg = args.find((a) => !a.startsWith('--'));
  const upload = args.includes('--upload');
  const playwrightFrom = args.find((a) => a.startsWith('--playwright-from='))?.split('=')[1]
    || process.env.PLAYWRIGHT_PACKAGE_JSON
    || '/Users/jacobgeorge/Projects/biblestudy/tests/e2e/package.json';
  const outDir = args.find((a) => a.startsWith('--out='))?.split('=')[1]
    || path.resolve('dist/cards');
  const bucket = args.find((a) => a.startsWith('--bucket='))?.split('=')[1] || 'pallattu-opengraph';

  if (!manifestArg) {
    console.error('Usage: node scripts/generate-card-batch.mjs <manifest.json> [--out=dir] [--upload] [--bucket=pallattu-opengraph]');
    process.exit(1);
  }

  const items = JSON.parse(fs.readFileSync(manifestArg, 'utf8'));
  const require = createRequire(playwrightFrom);
  const { chromium } = require('playwright');

  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

  try {
    for (const item of items) {
      let backgroundDataUrl = '';
      if (item.backgroundPath && fs.existsSync(item.backgroundPath)) {
        const b64 = fs.readFileSync(item.backgroundPath).toString('base64');
        const mime = item.backgroundPath.endsWith('.png') ? 'image/png' : 'image/jpeg';
        backgroundDataUrl = `data:${mime};base64,${b64}`;
      }
      const html = buildCardHtml({ ...item, backgroundDataUrl });
      await page.setContent(html, { waitUntil: 'load' });
      const filePath = path.join(outDir, item.outputFile);
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      await page.screenshot({ path: filePath, type: 'jpeg', quality: 86 });
      const sizeKb = Math.round(fs.statSync(filePath).size / 1024);
      console.log(`Rendered ${item.r2Key} (${sizeKb} KB)`);

      if (upload) {
        execFileSync(
          'npx',
          ['wrangler', 'r2', 'object', 'put', `${bucket}/${item.r2Key}`, '--file', filePath, '--content-type', 'image/jpeg', '--cache-control', 'public, max-age=31536000, immutable', '--remote'],
          { stdio: 'inherit' }
        );
      }
    }
  } finally {
    await browser.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
