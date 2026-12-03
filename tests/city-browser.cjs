'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.CITY_PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const out = path.resolve(process.argv[2] || 'city-browser-results');
const baseline = process.argv[3] || '97a95ffd393e44ad4e8997e6d7d511d1664ab9b4';
const origin = 'http://city.test';
const entry = '/party-lab/city.html';
const compared = [
  entry,
  '/party-lab/city-world-1301.js',
  '/party-lab/city-atmosphere-1608.js',
  '/party-lab/city-art-1501.js'
];
const baselineFiles = new Map(compared.map(file => [
  file, execFileSync('git', ['show', baseline + ':public' + file], { cwd: root })
]));
const mime = {
  '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css'
};

async function serve(route, isBaseline) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const filename = path.resolve(publicDir, '.' + decodeURIComponent(url.pathname));
  if (!filename.startsWith(publicDir + path.sep)) return route.fulfill({ status: 404 });
  try {
    const body = (isBaseline && baselineFiles.get(url.pathname)) || await fs.readFile(filename);
    return route.fulfill({ body, contentType: mime[path.extname(filename)] || 'application/octet-stream' });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return route.fulfill({ status: 404 });
  }
}

async function checkRecovery(page) {
  const asset = '/party-lab/city-art/terrain/grass.webp';
  const requests = [];
  await page.route(url => url.pathname === asset && url.searchParams.has('qaAsset'), async route => {
    const url = new URL(route.request().url());
    requests.push(url);
    if (requests.length === 1) return route.fulfill({ status: 503 });
    return serve(route, false);
  });
  const result = await page.evaluate(async src => {
    const art = window.CityArt1501;
    const id = 'qa-retry';
    art.register(id, { src, width: 48 });
    const first = await art.load(id);
    const failure = art.assetDiagnostics().failures.find(item => item.src === src);
    const retries = art.retryFailed();
    const [second, concurrent] = await Promise.all([art.load(id), art.load(id)]);
    return { first, failure, retries, second, concurrent, final: art.releaseStatus().failed };
  }, asset + '?qaAsset=1');
  assert.deepEqual(result, {
    first: false,
    failure: { src: asset + '?qaAsset=1', reason: 'image-error' },
    retries: 1,
    second: true,
    concurrent: true,
    final: 0
  });
  assert.equal(requests.length, 2, 'concurrent requests must share the same retry');
  assert.equal(requests[0].searchParams.has('cityRetry'), false);
  assert.equal(requests[1].searchParams.get('qaAsset'), '1');
  assert.match(requests[1].searchParams.get('cityRetry') || '', /^\d+-\d+$/);
}

async function checkFrameScheduling(page) {
  const result = await page.evaluate(async () => {
    const draw = window.draw;
    const frames = [];
    const nextFrames = async () => {
      for (let i = 0; i < 4; i++) await new Promise(resolve => requestAnimationFrame(resolve));
    };
    const visibility = hidden => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    window.draw = time => {
      frames.push(time);
      return draw(time);
    };
    try {
      visibility(true);
      await nextFrames();
      const suspended = frames.length;
      visibility(false);
      visibility(false);
      visibility(false);
      await nextFrames();
      return { suspended, resumed: frames.length - suspended, distinct: new Set(frames).size };
    } finally {
      delete document.hidden;
      window.draw = draw;
    }
  });
  assert.equal(result.suspended, 0, 'hidden city should stop drawing');
  assert.equal(result.resumed, 4, 'visible city should resume one draw per frame');
  assert.equal(result.distinct, result.resumed, 'multiple visibility events must not queue duplicate draws');
}

async function checkBootstrap(page) {
  const boot = await page.evaluate(() => ({
    scripts: [...document.scripts].filter(script => script.src)
      .map(script => new URL(script.src).pathname.split('/').pop()),
    scene: window.CityRegions1601?.current,
    world: window.KekipCity?.sceneId,
    ordering: typeof window.CitySceneOrder?.orderScene,
    atmosphere: typeof window.CityAtmosphere1608?.create,
    fallbackArt: typeof window.CityAssets1306?.draw,
    scheduled: typeof window.draw === 'function' && window.draw.name === 'renderFrame'
  }));
  const dependencies = [
    'cosmetic-standard-570.js', 'motion-store-691.js', 'motion-assets-691.js',
    'party-avatar-600.js', 'city-world-1301.js', 'city-regions-1601.js',
    'city-assets-1306.js', 'city-atmosphere-1608.js', 'city-scene-order.js',
    'city-art-1501.js'
  ];
  assert.deepEqual(boot.scripts.filter(script => dependencies.includes(script)), dependencies);
  assert.equal(boot.scene, 'city');
  assert.equal(boot.world, 'city');
  assert.equal(boot.ordering, 'function');
  assert.equal(boot.atmosphere, 'function');
  assert.equal(boot.fallbackArt, 'function');
  assert.equal(boot.scheduled, true);
  await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gece hazır');
  await page.getByRole('button', { name: 'Ayarlar' }).click();
  await page.locator('#character').click();
  await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gölge hazır');
}

async function checkClassicFrontage(browser) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  try {
    let advertised = false;
    let failed = false;
    await page.route('**/*', async route => {
      if (new URL(route.request().url()).pathname.endsWith('/games-south-v2.webp')) {
        if (route.request().method() === 'HEAD') {
          advertised = true;
          return route.fulfill({ status: 200, contentType: 'image/webp' });
        }
        failed = true;
        return route.fulfill({ status: 503 });
      }
      return serve(route, false);
    });
    await page.goto(origin + entry);
    await page.waitForFunction(() => window.CityArt1501?.assetDiagnostics().fallbacks.some(
      item => item.id === 'games' && /games-south\.webp/.test(item.selected || '')
    ));
    assert.ok(advertised && failed, 'V2 must be advertised before its image request fails');
    const painted = await page.evaluate(async () => {
      const game = W.objects.find(object => object.id === 'games');
      Object.assign(p, game.entry);
      Object.assign(cam, W.project(p.x, p.y));
      const approach = CityArt1501.buildingFrontagePaving(game, W.parcelForBuilding(game.id).front);
      const corner = P(approach.path.x, approach.path.y);
      const ctx = document.querySelector('canvas').getContext('2d');
      const moveTo = ctx.moveTo;
      const fill = ctx.fill;
      let start;
      let matched = false;
      ctx.moveTo = function (x, y) {
        start = [x, y];
        return moveTo.call(this, x, y);
      };
      ctx.fill = function (...args) {
        if (this.fillStyle === '#a59788' && start &&
            Math.hypot(start[0] - corner[0], start[1] - corner[1]) < 0.5) matched = true;
        return fill.apply(this, args);
      };
      try {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return matched;
      } finally {
        ctx.moveTo = moveTo;
        ctx.fill = fill;
      }
    });
    assert.equal(painted, true, 'classic facade should retain game center entrance paving');
    await page.screenshot({ path: path.join(out, 'classic-frontage.png') });
  } finally {
    await page.close();
  }
}

async function checkMapEdges(browser) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 680 } });
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gece hazır');
    for (const [position, probe] of [[{ x: 12, y: 1.5 }, [12, -2]], [{ x: 60, y: 1.5 }, [66, -2]]]) {
      const sample = await page.evaluate(async ({ position, probe }) => {
        Object.assign(p, position);
        Object.assign(cam, W.project(p.x, p.y));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const [x, y] = P(...probe);
        const pixels = g.getImageData(Math.round(x * dpr) - 10, Math.round(y * dpr) - 10, 20, 20).data;
        const colors = new Set();
        for (let i = 0; i < pixels.length; i += 4) colors.add((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]);
        return { colors: colors.size, passable: W.free(...probe) };
      }, { position, probe });
      assert.ok(sample.colors > 8, 'expected textured surroundings outside the map');
      assert.equal(sample.passable, false, 'visual surroundings must remain outside the walkable world');
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function run(browser, viewport, label, isBaseline) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  try {
    const errors = [];
    const facadeVersions = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.pathname.includes('/buildings/facades/') && url.pathname.endsWith('.webp') &&
          !url.pathname.endsWith('/games-south-v2.webp')) {
        facadeVersions.push(url.searchParams.get('v'));
      }
    });
    await page.route('**/*', route => serve(route, isBaseline));
    await page.goto(origin + entry);
    await page.waitForFunction(() => {
      const status = window.CityArt1501?.releaseStatus();
      return status?.ready > 0 && status.queued === 0 && status.loading === 0;
    });
    const profile = page.waitForEvent('console', {
      predicate: message => message.text().startsWith('{\n  "release":')
    });
    const sampler = await fs.readFile(path.join(root, 'scripts/city-browser-profile.js'), 'utf8');
    const [message] = await Promise.all([profile, page.evaluate(sampler)]);
    const report = JSON.parse(message.text());
    assert.equal(errors.length, 0, errors.join('\n'));
    assert.equal(report.engine.assets.failed, 0);
    assert.ok(report.frames.count > 0);
    assert.ok(report.navigation.loadMs > 0);
    const name = label + '-' + viewport.width;
    await page.screenshot({ path: path.join(out, name + '.png') });
    if (!isBaseline) {
      assert.ok(facadeVersions.length > 0);
      for (const version of facadeVersions) assert.match(version || '', /^[0-9a-f]{64}$/);
      await checkRecovery(page);
      await checkFrameScheduling(page);
      await checkBootstrap(page);
      assert.equal(errors.length, 0, errors.join('\n'));
    }
    return report;
  } finally {
    await page.close();
  }
}

async function compareImages(browser, width) {
  const page = await browser.newPage();
  try {
    const images = await Promise.all(['baseline', 'candidate'].map(async label => {
      const file = path.join(out, label + '-' + width + '.png');
      return (await fs.readFile(file)).toString('base64');
    }));
    return await page.evaluate(async ([reference, candidate]) => {
      async function pixels(encoded) {
        const bytes = Uint8Array.from(atob(encoded), value => value.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const canvas = new OffscreenCanvas(image.width, image.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(0, 0, image.width, image.height);
      }
      const [a, b] = await Promise.all([pixels(reference), pixels(candidate)]);
      if (a.width !== b.width || a.height !== b.height) throw new Error('Screenshot size mismatch');
      let changed = 0;
      for (let i = 0; i < a.data.length; i += 4) {
        const red = Math.abs(a.data[i] - b.data[i]);
        const green = Math.abs(a.data[i + 1] - b.data[i + 1]);
        const blue = Math.abs(a.data[i + 2] - b.data[i + 2]);
        if (Math.max(red, green, blue) > 28) changed++;
      }
      return changed / (a.width * a.height);
    }, images);
  } finally {
    await page.close();
  }
}

async function main() {
  await fs.mkdir(out, { recursive: true });
  const executablePath = process.env.CITY_CHROMIUM_PATH;
  const browser = await chromium.launch({ headless: true, executablePath });
  try {
    const reports = [];
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const reference = await run(browser, viewport, 'baseline', true);
      const candidate = await run(browser, viewport, 'candidate', false);
      assert.notEqual(candidate.release, reference.release, 'expected different engine releases');
      const changedPixelRatio = await compareImages(browser, viewport.width);
      reports.push({ reference, candidate, changedPixelRatio });
      assert.ok(changedPixelRatio < .03, 'Unexpected visual difference: ' + changedPixelRatio);
    }
    await checkClassicFrontage(browser);
    await checkMapEdges(browser);
    const data = { browser: browser.version(), baseline, reports };
    await fs.writeFile(path.join(out, 'measurements.json'), JSON.stringify(data, null, 2));
    console.log(JSON.stringify(data, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
