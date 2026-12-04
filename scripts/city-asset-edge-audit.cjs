'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.CITY_PLAYWRIGHT_MODULE || 'playwright');
const assetDir = path.resolve(__dirname, '../public/party-lab/city-art/buildings');
const output = path.resolve(process.argv[2] || 'city-asset-edge-results');

async function main() {
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1320, height: 900 } });
    await page.route('http://city-edge.test/**', async route => {
      const file = new URL(route.request().url()).pathname.slice(1);
      if (!file) return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
      return route.fulfill({ contentType: 'image/webp', body: await fs.readFile(path.join(assetDir, file)) });
    });
    await page.goto('http://city-edge.test/');
    const files = [
      ...(await fs.readdir(path.join(assetDir, 'facades'))).filter(file => file.endsWith('.webp'))
        .map(file => 'facades/' + file),
      ...(await fs.readdir(assetDir)).filter(file => file.endsWith('.webp'))
    ];
    const rows = await page.evaluate(async files => {
      return Promise.all(files.map(async file => {
        const image = new Image();
        image.src = '/' + file;
        await image.decode();
        const { naturalWidth: width, naturalHeight: height } = image;
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, width, height).data;
        const alpha = (x, y) => pixels[(y * width + x) * 4 + 3];
        function inspectEdge(length, at) {
          let opaque = 0, longestOpaqueRun = 0, run = 0;
          for (let index = 0; index < length; index++) {
            if (at(index) >= 224) {
              opaque++;
              run++;
              longestOpaqueRun = Math.max(longestOpaqueRun, run);
            } else {
              run = 0;
            }
          }
          return { opaque, longestOpaqueRun };
        }
        const edge = {
          left: inspectEdge(height, i => alpha(0, i)),
          right: inspectEdge(height, i => alpha(width - 1, i)),
          top: inspectEdge(width, i => alpha(i, 0)),
          bottom: inspectEdge(width, i => alpha(i, height - 1))
        };
        let translucentContour = 0, nearWhiteContour = 0;
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            const i = (y * width + x) * 4;
            const a = pixels[i + 3];
            if (a < 32 || a > 223) continue;
            if (Math.min(alpha(x - 1, y), alpha(x + 1, y), alpha(x, y - 1), alpha(x, y + 1)) > 8) continue;
            translucentContour++;
            const min = Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
            const max = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
            if (min >= 220 && max - min <= 20) nearWhiteContour++;
          }
        }
        return { file, width, height, edge, translucentContour, nearWhiteContour };
      }));
    }, files);

    const byEdge = rows.slice().sort((a, b) =>
      Math.max(...Object.values(b.edge).map(edge => edge.longestOpaqueRun)) -
      Math.max(...Object.values(a.edge).map(edge => edge.longestOpaqueRun)));
    const group = [
      ['kenar-adaylari', [...new Set([...byEdge.slice(0, 8), ...rows.slice().sort(
        (a, b) => b.nearWhiteContour - a.nearWhiteContour).slice(0, 6)])]],
      ['tum-cepheler', rows]
    ];
    for (const [name, cards] of group) {
      const markup = cards.map(row => {
        const file = row.file.replace('facades/', '').replace('.webp', '');
        return '<figure><div><img src="/' + row.file + '"><img src="/' + row.file +
          '"></div><figcaption>' + file + '</figcaption></figure>';
      }).join('');
      await page.setContent('<style>body{background:#211c2c;color:#eee;margin:14px;font:14px system-ui}' +
        'main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;background:#393148}' +
        'figure>div{display:grid;grid-template-columns:1fr 1fr}img{width:100%;height:160px;object-fit:contain;' +
        'background:#151222}img+img{background:#f1eee8}figcaption{padding:6px 8px}</style><main>' +
        markup + '</main>');
      await page.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
      await page.screenshot({ path: path.join(output, name + '.png'), fullPage: true });
    }
    await fs.writeFile(path.join(output, 'kenar-denetimi.json'), JSON.stringify({
      thresholds: { opaqueAlpha: 224, translucentAlpha: [32, 223], neighborAlpha: 8,
        nearWhiteMinChannel: 220, nearWhiteMaxChannelRange: 20 },
      note: 'Screening signals; border contact and near-white pixels alone do not prove a crop or halo.',
      rows
    }, null, 2));
    console.log({ sources: rows.length, longest: byEdge.slice(0, 8).map(row =>
      [row.file, Math.max(...Object.values(row.edge).map(edge => edge.longestOpaqueRun))]),
      white: rows.slice().sort((a, b) => b.nearWhiteContour - a.nearWhiteContour).slice(0, 5)
        .map(row => [row.file, row.nearWhiteContour]) });
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });

