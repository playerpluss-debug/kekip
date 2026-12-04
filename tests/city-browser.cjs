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

async function checkFacadeDimensionRecovery(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 760 } });
  const requests = [];
  let release;
  const allowRetry = new Promise(resolve => { release = resolve; });
  try {
    await page.route('**/*', route => serve(route, false));
    await page.route('**/qa-frontage.svg?*', async route => {
      const url = new URL(route.request().url());
      const preferred = url.searchParams.get('type') === 'preferred';
      const retry = url.searchParams.has('cityRetry');
      if (preferred) requests.push(retry);
      if (retry) await allowRetry;
      const width = preferred && !retry ? 16 : 32;
      const body = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width +
        '" height="24"><rect width="100%" height="100%" fill="red"/></svg>';
      await route.fulfill({ contentType: 'image/svg+xml', body });
    });
    await page.goto(origin + entry + '?cityDebug=1');
    const initial = await page.evaluate(async () => {
      const renderer = CityArt1501;
      const src = '/party-lab/qa-frontage.svg?type=preferred';
      renderer.register('qa-dimension', { src: '/party-lab/qa-frontage.svg?type=fallback', width: 48,
        facade: { src, expectedWidth: 32, expectedHeight: 24, width: 48, anchorX: .5, anchorY: 1 } });
      await renderer.load('qa-dimension');
      return renderer.assetDiagnostics().fallbacks.find(item => item.id === 'qa-dimension');
    });
    assert.equal(initial.selected, '/party-lab/qa-frontage.svg?type=fallback');
    assert.equal(initial.rejected[0].reason, 'dimension-mismatch');

    const painted = () => page.evaluate(() => {
      const ctx = document.createElement('canvas').getContext('2d');
      let imageUrl = '';
      const drawImage = ctx.drawImage.bind(ctx);
      ctx.drawImage = (image, ...args) => { imageUrl = image.src; return drawImage(image, ...args); };
      CityArt1501.draw(ctx, 'qa-dimension', 150, 75, 1);
      return new URL(imageUrl).searchParams.get('type');
    });
    await page.getByRole('button', { name: 'Ayarlar', exact: true }).click();
    await page.getByText('Geliştirici teşhisleri', { exact: true }).click();
    await page.getByText(/1 boyut uyuşmazlığı/).waitFor();
    const retry = page.getByRole('button', { name: 'Görselleri yeniden yükle' });
    await retry.click();
    assert.equal(await page.evaluate(() => CityArt1501.retryFailed()), 0);
    assert.equal(await painted(), 'fallback');
    release();
    await page.waitForFunction(() => {
      const stats = CityArt1501.releaseStatus();
      return stats.loading + stats.queued === 0;
    });
    assert.equal(await painted(), 'preferred');
    assert.deepEqual(requests, [false, true]);
    await retry.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => {
      const renderer = CityArt1501;
      renderer.register('qa-shared-dimension', { src: '/party-lab/qa-frontage.svg?type=fallback', width: 48,
        facade: { src: '/party-lab/qa-frontage.svg?type=preferred', expectedWidth: 16, expectedHeight: 24, width: 48 } });
      return renderer.retryFailed();
    }), 0);
    assert.equal(await painted(), 'preferred');
  } finally {
    release();
    await page.close();
  }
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

async function checkAvatarLocomotion(page, character) {
  const { samples, cadence, refresh } = await page.evaluate(() => {
    const directions = [
      ['front', 1, 1], ['back', -1, -1], ['right', 1, -1], ['left', -1, 1]
    ];
    const original = { phase, dir, running, frame, frameAt, frameKey, frameFoot };
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 54;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const sole = document.createElement('canvas');
    sole.width = 320;
    sole.height = 100;
    const soleCtx = sole.getContext('2d', { willReadFrequently: true });
    const frames = [];
    const binding = avatar.binding;
    const render = binding.render;
    let renderedState;
    binding.render = state => {
      renderedState = state;
      return render.call(binding, state);
    };
    try {
      for (const mode of ['walk', 'run']) {
        running = mode === 'run';
        for (const [expectedDirection, dx, dy] of directions) {
          const hashes = [];
          const states = [];
          const footGaps = [];
          for (const step of [.06, .29, .55, .8]) {
            phase = step;
            frameKey = '';
            frame = null;
            renderedState = null;
            const image = cityFrame(performance.now(), dx, dy, 0);
            if (!image || !renderedState) throw Error('Missing locomotion frame');
            states.push([renderedState.dir, renderedState.mode]);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
            const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            if (!pixels.some((value, index) => index % 4 === 3 && value > 0)) {
              throw Error('Empty locomotion frame');
            }
            let hash = 2166136261;
            for (const value of pixels) hash = Math.imul(hash ^ value, 16777619);
            hashes.push(hash >>> 0);
            soleCtx.clearRect(0, 0, sole.width, sole.height);
            soleCtx.drawImage(image, 160, 415, sole.width, sole.height, 0, 0, sole.width, sole.height);
            const solePixels = soleCtx.getImageData(0, 0, sole.width, sole.height).data;
            for (let row = sole.height - 1; row >= 0; row--) {
              let opaque = 0;
              for (let column = 0; column < sole.width; column++) {
                if (solePixels[(row * sole.width + column) * 4 + 3] > 155) opaque++;
              }
              if (opaque < 3) continue;
              footGaps.push(frameFoot - (416 + row));
              break;
            }
          }
          frames.push({ expectedDirection, mode, states, hashes, footGaps });
        }
      }
      const measure = (distance, run) => {
        phase = 0;
        return motion(distance, 0, run);
      };
      const speed = CITY_MOVE_SPEED;
      const building = W.objects.find(object => object.kind === 'building');
      const edge = building.x + building.w / 2;
      const blockedX = Array.from({ length: 81 }, (_, i) => edge + i * .025)
        .find(x => W.free(x, building.y) && !W.free(x - .05, building.y));
      if (blockedX === undefined) throw Error('Missing wall for movement check');
      const blocked = { x: blockedX, y: building.y };
      W.move(blocked, -.05, 0);
      const cadence = {
        fullWalk: measure(speed.walk * .1, false).phase,
        slowWalk: measure(speed.walk * .05, false).phase,
        fullRun: measure(speed.run * .1, true).phase,
        stopped: measure(blocked.x - blockedX, true)
      };
      const schedule = (mode, detail) => {
        const ticks = [];
        running = mode === 'run';
        frameKey = '';
        for (let tick = 0; tick <= 480; tick += 16) {
          renderedState = null;
          cityFrame(1000 + tick, mode === 'idle' ? 0 : .05, 0, .016, detail);
          if (renderedState) ticks.push(tick);
        }
        return ticks;
      };
      const refresh = {
        low: schedule('walk', 0),
        balanced: schedule('walk', 1),
        high: schedule('walk', 2),
        idle: schedule('idle', 2)
      };
      frameKey = '';
      cityFrame(2000, .05, 0, .016, 2);
      renderedState = null;
      cityFrame(2001, -.05, .05, .001, 2);
      refresh.directionChanged = renderedState?.dir;
      return { samples: frames, cadence, refresh };
    } finally {
      binding.render = render;
      ({ phase, dir, running, frame, frameAt, frameKey, frameFoot } = original);
    }
  });
  assert.equal(samples.length, 8);
  assert.ok(Math.abs(cadence.fullWalk - .135) < 1e-9);
  assert.ok(Math.abs(cadence.slowWalk * 2 - cadence.fullWalk) < 1e-9);
  assert.ok(Math.abs(cadence.fullRun - .21) < 1e-9);
  assert.equal(cadence.stopped.mode, 'idle');
  assert.equal(cadence.stopped.phase, 0);
  assert.deepEqual(refresh.low, [0, 80, 160, 240, 320, 400, 480]);
  assert.equal(refresh.balanced.length, 8);
  assert.equal(refresh.high.length, 11);
  assert.equal(refresh.idle.length, 5);
  assert.equal(refresh.directionChanged, 'left');
  for (const { expectedDirection, mode, states, hashes, footGaps } of samples) {
    const label = character + ' ' + mode + ' ' + expectedDirection;
    assert.ok(states.every(([dir, actualMode]) => dir === expectedDirection && actualMode === mode), label);
    assert.ok(new Set(hashes).size > 1, label + ' must animate');
    assert.equal(footGaps.length, 4, label + ' foot samples');
    assert.ok(Math.min(...footGaps) >= -2 && Math.min(...footGaps) <= 6, label + ' ground contact ' + footGaps);
  }
}

async function checkAvatarRecovery(page) {
  await page.waitForFunction(() => avatar?.ch === 'gece');
  await page.evaluate(() => {
    const create = PartyAvatar600.create;
    window.avatarRecovery = { create, fail: true, hold: false, disposed: 0 };
    PartyAvatar600.create = (ch, ...args) => {
      const state = window.avatarRecovery;
      if (ch === 'golge' && state.fail) {
        state.fail = false;
        return Promise.reject(Error('Simulated avatar load failure'));
      }
      if (ch === 'gece' && state.hold) {
        state.hold = false;
        return new Promise(resolve => {
          state.release = () => resolve({ dispose() { state.disposed++; } });
        });
      }
      return create(ch, ...args);
    };
  });
  const settings = page.getByRole('button', { name: 'Ayarlar' });
  await settings.click();
  try {
    const character = page.locator('#character');
    const retry = page.locator('#avatarRetry');
    await character.click();
    await page.waitForFunction(() => avatarStatus.textContent === 'Karakter yüklenemedi.');
    assert.equal(await page.evaluate(() => avatar?.ch), 'gece');
    await retry.click();
    await page.waitForFunction(() => avatarStatus.textContent === 'Gölge hazır');
    assert.equal(await retry.isVisible(), false);

    await page.evaluate(() => {
      avatar.binding.render = () => { throw Error('Simulated avatar draw failure'); };
      frameKey = '';
    });
    await page.waitForFunction(() => avatarStatus.textContent === 'Karakter çizilemedi.');
    await retry.click();
    await page.waitForFunction(() => avatarStatus.textContent === 'Gölge hazır');

    if (await settings.getAttribute('aria-expanded') === 'false') await settings.click();
    await page.evaluate(() => { window.avatarRecovery.hold = true; });
    await character.click();
    await page.waitForFunction(() => typeof window.avatarRecovery.release === 'function');
    await character.click();
    await page.waitForFunction(() => avatarStatus.textContent === 'Gölge hazır');
    await page.evaluate(() => window.avatarRecovery.release());
    await page.waitForFunction(() => window.avatarRecovery.disposed === 1);
    assert.equal(await page.evaluate(() => avatar?.ch), 'golge');
    await character.click();
    await page.waitForFunction(() => avatarStatus.textContent === 'Gece hazır');
  } finally {
    await page.evaluate(() => {
      PartyAvatar600.create = window.avatarRecovery.create;
      delete window.avatarRecovery;
    });
    if (await settings.getAttribute('aria-expanded') === 'true') await settings.click();
  }
}

async function checkAvatarSeating(page, character) {
  const results = await page.evaluate(() => {
    const previous = { activity, frame, frameAt, frameKey, frameFoot, phase, dir, running };
    const samples = [];
    try {
      for (const kind of ['bench', 'cafeSeat']) {
        const seat = W.objects.find(object => object.kind === kind);
        if (!seat) throw Error('Missing seat fixture');
        activity = null;
        dir = seat.facing === 'south' || seat.facing === 'west' ? 'left' : 'right';
        frameKey = '';
        const standing = PartyPose661.bounds(cityFrame(performance.now(), 0, 0, 0));
        activity = { kind: 'sit', id: seat.id };
        frameKey = '';
        const image = cityFrame(performance.now(), 0, 0, 0);
        const seated = PartyPose661.bounds(image);
        samples.push({ kind, standing, seated, approximated: image === citySeatCanvas, foot: frameFoot });
      }
      return samples;
    } finally {
      ({ activity, frame, frameAt, frameKey, frameFoot, phase, dir, running } = previous);
    }
  });
  for (const result of results) {
    const label = character + ' ' + result.kind;
    assert.ok(result.standing && result.seated, label + ' occupies visible pixels');
    assert.ok(result.seated.t > result.standing.t + 12, label + ' lowers the standing silhouette');
    assert.equal(result.approximated, character === 'Gölge', label + ' uses the expected pose source');
    assert.equal(result.foot, 460);
  }
}

async function checkAvatarCosmetics(page, character) {
  const result = await page.evaluate(() => {
    const ch = avatar.ch, binding = avatar.binding, originalLook = binding.snapshot();
    const saved = { activity, running, phase, dir, frame, frameAt, frameKey, frameFoot };
    const originalExtras = avatar.extras;
    const selection = ch === 'gece'
      ? { av_hair: 'gece_hair_pony', av_top: 'gece_top_hoodie', av_shoes: 'gece_shoe_purple', av_ear: 'gece_ear_hoop' }
      : { av_hair: 'golge_hair_side', av_top: 'golge_top_hoodie', av_shoes: 'golge_shoes_chunky', av_glasses: 'golge_glasses_shade' };
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 135;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const draw = (dx, dy, step, t) => {
      phase = step;
      frameKey = '';
      const image = cityFrame(t, dx, dy, 0);
      if (!image) throw Error('Missing cosmetic frame');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const difference = (a, b) => {
      const result = { upper: 0, lower: 0 };
      for (let i = 0; i < a.length; i += 4) {
        if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2] && a[i + 3] === b[i + 3]) continue;
        const row = Math.floor(i / (4 * canvas.width));
        if (row < 76) result.upper++; else result.lower++;
      }
      return result;
    };
    try {
      activity = null;
      const testLook = CosmeticStandard570.snapshot(ch, selection);
      const overlays = binding.apply(testLook).overlays;
      const cases = [];
      for (const [facing, dx, dy] of [['front', 1, 1], ['back', -1, -1], ['left', -1, 1], ['right', 1, -1]]) {
        for (const [run, step] of [[false, .18], [true, .62]]) {
          running = run;
          const t = 1500 + 200 * step;
          binding.apply(originalLook);
          avatar.extras = {};
          const base = draw(dx, dy, step, t);
          binding.apply(testLook);
          const outfit = draw(dx, dy, step, t);
          avatar.extras = overlays;
          const decorated = draw(dx, dy, step, t);
          cases.push({ facing, run, native: difference(base, outfit), overlay: difference(outfit, decorated) });
        }
      }
      return cases;
    } finally {
      binding.apply(originalLook);
      avatar.extras = originalExtras;
      ({ activity, running, phase, dir, frame, frameAt, frameKey, frameFoot } = saved);
    }
  });
  assert.equal(result.length, 8);
  for (const row of result) {
    assert.ok(row.native.upper > 10 && row.native.lower > 10,
      character + ' ' + row.facing + ' ' + (row.run ? 'run' : 'walk') + ' keeps the selected outfit');
    if (character === 'Gölge') {
      assert.equal(row.overlay.upper > 0, row.facing !== 'back', 'glasses follow visible face');
      assert.equal(row.overlay.lower, 0, 'glasses stay on the head');
    }
  }
  if (character === 'Gece') {
    assert.ok(result.some(row => row.facing !== 'back' && row.overlay.upper > 0), 'visible earring must draw');
    assert.ok(result.every(row => row.overlay.lower === 0), 'earring stays on the head');
  }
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
    'cosmetic-standard-570.js', 'party-game-650.js', 'motion-store-691.js', 'motion-assets-691.js',
    'party-avatar-600.js', 'party-pose-661.js', 'city-world-1301.js', 'city-regions-1601.js',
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
  await checkAvatarLocomotion(page, 'Gece');
  await checkAvatarSeating(page, 'Gece');
  await checkAvatarCosmetics(page, 'Gece');
  await page.getByRole('button', { name: 'Ayarlar' }).click();
  await page.locator('#character').click();
  await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gölge hazır');
  await checkAvatarLocomotion(page, 'Gölge');
  await checkAvatarSeating(page, 'Gölge');
  await checkAvatarCosmetics(page, 'Gölge');
}

async function checkAccountAvatar(browser) {
  const appearance = {
    character: 'golge',
    items: { av_hair: 'golge_hair_side', av_top: 'golge_top_hoodie', av_glasses: 'golge_glasses_shade', av_shoes: 'unsupported-id' }
  };
  for (const viewport of [{ width: 1080, height: 760 }, { width: 390, height: 760 }]) {
    const page = await browser.newPage({ viewport });
    try {
      let requests = 0;
      await page.route('**/*', route => serve(route, false));
      await page.route('**/api/account/avatar', route => {
        requests++;
        assert.equal(route.request().method(), 'POST');
        assert.deepEqual(route.request().postDataJSON(), {});
        return route.fulfill({ status: 200, json: { appearance } });
      });
      await page.goto(origin + entry);
      await page.waitForFunction(() => avatar?.ch === 'golge' && avatar.extras.glasses566 === 'shade');
      assert.deepEqual(await page.evaluate(() => avatar.binding.snapshot().selection), {
        av_hair: 'golge_hair_side', av_top: 'golge_top_hoodie', av_glasses: 'golge_glasses_shade'
      });
      await page.getByRole('button', { name: 'Ayarlar' }).click();
      await page.locator('#character').click();
      await page.waitForFunction(() => avatar?.ch === 'gece');
      assert.deepEqual(await page.evaluate(() => avatar.binding.snapshot().selection), {});
      await page.locator('#character').click();
      await page.waitForFunction(() => avatar?.ch === 'golge' && avatar.extras.glasses566 === 'shade');
      assert.equal(requests, 1);
      await page.route('**/api/account/avatar', route => route.fulfill({ status: 401, json: { error: 'signed out' } }));
      await page.reload();
      await page.waitForFunction(() => avatar?.ch === 'gece');
      assert.deepEqual(await page.evaluate(() => avatar.binding.snapshot().selection), {});

      let release, received;
      const pending = new Promise(resolve => { release = resolve; });
      const requestArrived = new Promise(resolve => { received = resolve; });
      await page.route('**/api/account/avatar', async route => {
        received();
        await pending;
        return route.fulfill({ status: 200, json: { appearance: { character: 'gece', items: {} } } });
      });
      await page.reload();
      await requestArrived;
      await page.getByRole('button', { name: 'Ayarlar' }).click();
      await page.locator('#character').click();
      await page.waitForFunction(() => avatar?.ch === 'golge');
      release();
      await page.waitForFunction(() => cityAccountLook?.character === 'gece');
      assert.equal(await page.evaluate(() => avatar.ch), 'golge');
    } finally {
      await page.close();
    }
  }
}

async function checkCityActivities(browser) {
  for (const width of [390, 1080]) {
    const page = await browser.newPage({ viewport: { width, height: 760 } });
    try {
      await page.route('**/*', route => serve(route, false));
      await page.goto(origin + entry);
      const blocked = await page.evaluate(() => {
        const bench = W.objects.find(o => o.id === 'plaza-royal-bench');
        const point = { x: 15.42, y: 19.36 };
        Object.assign(p, point);
        Object.assign(cam, W.project(p.x, p.y));
        return { free: W.free(point.x, point.y), distance: Math.hypot(point.x - bench.entry.x, point.y - bench.entry.y),
          approach: W.interactionApproach(point, bench), nearby: W.nearby(point)?.id };
      });
      assert.ok(blocked.free && blocked.distance < 1.3);
      assert.equal(blocked.approach, null);
      assert.equal(blocked.nearby, undefined);
      await page.locator('#act').waitFor({ state: 'hidden' });
      await page.keyboard.press('e');
      assert.equal(await page.evaluate(() => activity), null);

      const cases = [
        ['bench', 'sit', 'Otur', 'Kalk', 'Bankta oturuyorsun.'],
        ['cafeSeat', 'sit', 'Otur', 'Kalk', 'Sandalyede oturuyorsun.'],
        ['gazebo', 'rest', 'Dinlen', 'Dinlenmeyi bitir', 'Çardak yanında dinleniyorsun.'],
        ['pier', 'fish', 'Balık tut', 'Oltayı topla', 'Olta atıldı…']
      ];
      for (const [kind, action, start, stop, message] of cases) {
        const expected = await page.evaluate(({ kind, action }) => {
          const item = W.objects.find(o => o.kind === kind && o.action === action &&
            W.free(o.entry.x, o.entry.y) && W.nearby(o.entry)?.id === o.id);
          if (!item) throw Error('Missing walkable activity ' + kind);
          const offset = [[.12, 0], [-.12, 0], [0, .12], [0, -.12]]
            .map(([dx, dy]) => ({ x: item.entry.x + dx, y: item.entry.y + dy }))
            .find(position => W.free(position.x, position.y) && W.nearby(position)?.id === item.id);
          if (!offset) throw Error('Missing approach position ' + kind);
          Object.assign(p, offset);
          Object.assign(cam, W.project(p.x, p.y));
          return { id: item.id, x: item.entry.x, y: item.entry.y, direction: interactionDirection(item) };
        }, { kind, action });
        await page.getByRole('button', { name: start, exact: true }).click();
        await page.waitForFunction(({ id, x, y, direction, message }) => activity?.id === id &&
          p.x === x && p.y === y && dir === direction &&
          document.getElementById('msg').textContent === message, { ...expected, message });
        if (kind === 'cafeSeat') assert.equal(expected.direction, 'left');
        if (kind === 'pier') assert.equal(expected.direction, 'right');
        if (kind === 'gazebo') {
          await page.evaluate(() => { Object.assign(p, { x: 15.42, y: 19.36 }); });
          assert.equal(await page.getByRole('button', { name: stop, exact: true }).isVisible(), true);
        }
        await page.getByRole('button', { name: stop, exact: true }).click();
        await page.waitForFunction(() => !activity);
        assert.ok(await page.evaluate(() => W.free(p.x, p.y)));
      }
    } finally {
      await page.close();
    }
  }
}

async function checkMobileQualityCeiling(browser) {
  for (const { hasTouch, width, memory, cores, ceiling } of [
    { hasTouch: true, width: 820, memory: 2, cores: 8, ceiling: 0 },
    { hasTouch: true, width: 390, memory: undefined, cores: 4, ceiling: 0 },
    { hasTouch: true, width: 390, memory: undefined, cores: undefined, ceiling: 1 },
    { hasTouch: false, width: 1080, memory: 2, cores: 4, ceiling: 2 }
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 760 }, hasTouch, isMobile: hasTouch });
    try {
      await page.addInitScript(({ memory, cores }) => {
        Object.defineProperty(navigator, 'deviceMemory', { value: memory });
        Object.defineProperty(navigator, 'hardwareConcurrency', { value: cores });
      }, { memory, cores });
      await page.route('**/*', route => serve(route, false));
      await page.goto(origin + entry);
      await page.waitForFunction(() => window.CityArt1501?.perfStatus().paintCount > 0);
      const mode = await page.evaluate(() => CityArt1501.perfStatus());
      assert.equal(mode.autoCeiling, ceiling);
      assert.ok(mode.level <= ceiling);
      if (hasTouch && ceiling === 0) {
        await page.getByRole('button', { name: 'Ayarlar', exact: true }).tap();
        await page.getByRole('button', { name: 'Grafik kalitesi' }).tap();
        await page.waitForFunction(() => CityArt1501.perfStatus().level === 2);
      }
    } finally {
      await page.close();
    }
  }
}

async function checkDeveloperDiagnostics(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 760 } });
  try {
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    const settings = page.getByRole('button', { name: 'Ayarlar', exact: true });
    await settings.click();
    assert.equal(await page.locator('#fps').isVisible(), false);
    assert.equal(await page.locator('#cityDiagnostics').count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Görselleri yeniden yükle' }).count(), 0);

    await page.goto(origin + entry + '?cityDebug=1');
    await settings.click();
    const diagnostics = page.locator('#cityDiagnostics');
    assert.equal(await page.locator('#fps').isVisible(), false);
    await diagnostics.getByText('Geliştirici teşhisleri', { exact: true }).click();
    await diagnostics.locator('#fps').waitFor({ state: 'visible' });
    await diagnostics.getByText(/^Görseller: \d+\/\d+/).waitFor();
    await diagnostics.getByText('Geliştirici teşhisleri', { exact: true }).click();
    assert.equal(await page.locator('#fps').isVisible(), false);
  } finally {
    await page.close();
  }
}

async function checkSettingsPanel(browser) {
  for (const viewport of [{ width: 390, height: 360 }, { width: 1080, height: 760 }]) {
    const page = await browser.newPage({ viewport });
    try {
      await page.route('**/*', route => serve(route, false));
      await page.goto(origin + entry);
      const trigger = page.getByRole('button', { name: 'Ayarlar', exact: true });
      const panel = page.getByRole('region', { name: 'Şehir ayarları' });
      await trigger.click();
      assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'city-settings-title');
      const graphics = panel.getByRole('group', { name: 'Görünüm' });
      await graphics.getByRole('button', { name: 'Grafik kalitesi' }).click();
      await panel.getByRole('group', { name: 'Ses' }).waitFor();
      await panel.getByRole('group', { name: 'Karakter' }).getByRole('button').waitFor();
      const bounds = await panel.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= viewport.width);
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height);
      if (viewport.height === 360) assert.ok(await panel.evaluate(node => node.scrollHeight > node.clientHeight));
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden' });
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      assert.equal(await trigger.evaluate(node => node === document.activeElement), true);
      await trigger.click();
      await panel.getByRole('button', { name: 'Kapat', exact: true }).click();
      await panel.waitFor({ state: 'hidden' });
    } finally {
      await page.close();
    }
  }
}

async function checkMobileControls(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  try {
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => typeof joy !== 'undefined');
    const client = await page.context().newCDPSession(page);
    const bounds = await page.locator('#joystick').boundingBox();
    const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
    const touch = (type, dx) => client.send('Input.dispatchTouchEvent', {
      type, touchPoints: dx === undefined ? [] : [{ x: x + dx, y }]
    });
    await touch('touchStart', 3);
    assert.equal(await page.evaluate(() => joyX), 0);
    await touch('touchMove', 28);
    await page.waitForFunction(() => joyX > .5);
    await touch('touchCancel');
    await page.waitForFunction(() => joyX === 0 && joyY === 0);
    await touch('touchStart', 28);
    await page.waitForFunction(() => joyX > .5);
    await touch('touchEnd');
    await page.waitForFunction(() => joyX === 0 && joyY === 0);

    const run = page.getByRole('button', { name: 'Koş', exact: true });
    const idleColor = await run.evaluate(button => getComputedStyle(button).backgroundColor);
    assert.ok((await run.boundingBox()).height >= 52);
    await run.tap();
    assert.equal(await run.getAttribute('aria-pressed'), 'true');
    assert.notEqual(await run.evaluate(button => getComputedStyle(button).backgroundColor), idleColor);
    assert.equal(await page.evaluate(() => running), true);
    await run.tap();
    assert.equal(await run.getAttribute('aria-pressed'), 'false');

    const benchId = await page.evaluate(() => {
      const bench = W.objects.find(item => item.kind === 'bench' && W.nearby(item.entry)?.id === item.id);
      Object.assign(p, bench.entry);
      return bench.id;
    });
    const sit = page.getByRole('button', { name: 'Otur', exact: true });
    await sit.waitFor();
    assert.ok((await sit.boundingBox()).height >= 52);
    await sit.tap();
    await page.waitForFunction(id => activity?.id === id, benchId);
    await page.getByRole('button', { name: 'Kalk', exact: true }).tap();
    await page.waitForFunction(() => !activity);
  } finally {
    await page.close();
  }
}

async function checkCityPlayerJourney(browser) {
  for (const touch of [false, true]) {
    const page = await browser.newPage({ viewport: { width: touch ? 390 : 1080, height: 760 }, hasTouch: touch, isMobile: touch });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.route('**/*', route => serve(route, false));
      await page.goto(origin + entry);
      await page.waitForFunction(() => document.getElementById('avatarStatus').textContent === 'Gece hazır');
      const press = locator => touch ? locator.tap() : locator.click();
      const client = touch ? await page.context().newCDPSession(page) : null;
      const moveUntil = async (direction, predicate, value) => {
        const key = direction > 0 ? 'ArrowRight' : 'ArrowLeft';
        if (client) {
          const pad = await page.locator('#joystick').boundingBox();
          const x = pad.x + pad.width / 2 + direction * 36, y = pad.y + pad.height / 2;
          await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        } else await page.keyboard.down(key);
        try {
          await page.waitForFunction(predicate, value, { timeout: 5000 });
        } finally {
          if (client) await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          else await page.keyboard.up(key);
        }
        assert.ok(await page.evaluate(() => W.free(p.x, p.y)));
      };
      const setPosition = (x, y) => page.evaluate(({ x, y }) => {
        Object.assign(p, { x, y });
        Object.assign(cam, W.project(x, y));
      }, { x, y });

      const run = page.getByRole('button', { name: 'Koş', exact: true });
      for (const mode of ['walk', 'run']) {
        await setPosition(17.5, 16.3);
        if (mode === 'run') await press(run);
        await moveUntil(1, mode => p.x > 17.65 && frameKey.includes(':' + mode + ':'), mode);
      }
      await press(run);

      for (const [kind, action, start, stop] of [
        ['bench', 'sit', 'Otur', 'Kalk'],
        ['pier', 'fish', 'Balık tut', 'Oltayı topla']
      ]) {
        const expected = await page.evaluate(({ kind, action }) => {
          const target = W.objects.find(object => object.kind === kind && object.action === action &&
            W.free(object.entry.x, object.entry.y) && W.nearby(object.entry)?.id === object.id);
          Object.assign(p, target.entry);
          Object.assign(cam, W.project(p.x, p.y));
          return { id: target.id, action, entry: target.entry, direction: interactionDirection(target) };
        }, { kind, action });
        const startButton = page.getByRole('button', { name: start, exact: true });
        await startButton.waitFor();
        if (touch) await startButton.tap();
        else await page.keyboard.press('e');
        await page.waitForFunction(({ id, action, entry, direction }) =>
          activity?.id === id && activity.kind === action && p.x === entry.x && p.y === entry.y &&
          dir === direction && frameKey.endsWith(':' + action), expected);
        const stopButton = page.getByRole('button', { name: stop, exact: true });
        await stopButton.waitFor();
        if (touch) await stopButton.tap();
        else await page.keyboard.press('e');
        await page.waitForFunction(() => !activity);
      }

      for (const [direction, target] of [[-1, 'forest'], [1, 'city']]) {
        await page.waitForFunction(() => performance.now() >= CityRegions1601.arrivalAt + 910);
        const gate = await page.evaluate(() => W.gates[0]);
        await setPosition(direction < 0 ? gate.x + gate.w + .12 : gate.x - .12, gate.y + gate.h / 2);
        await moveUntil(direction, scene => W.sceneId === scene, target);
        const arrival = await page.evaluate(() => ({ x: p.x, y: p.y }));
        assert.ok(Math.hypot(arrival.x - gate.spawn.x, arrival.y - gate.spawn.y) < .5);
        await press(page.getByRole('button', { name: 'Büyük haritayı aç' }));
        const dialog = page.getByRole('dialog', { name: 'Şehir haritası' });
        assert.equal(await dialog.getByRole('button', { name: 'KEKIP Pazarı' }).count(), target === 'city' ? 1 : 0);
        await press(dialog.getByRole('button', { name: 'Kapat', exact: true }));
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}

async function checkMarketEntry(browser) {
  for (const width of [390, 1080]) {
    const page = await browser.newPage({ viewport: { width, height: 760 } });
    try {
      await page.route('**/*', route => serve(route, false));
      await page.goto(origin + entry);
      const point = await page.evaluate(() => {
        const market = W.objects.find(o => o.id === 'market-stall');
        const door = W.marketDoorPoint(market);
        Object.assign(p, { x: market.entry.x + 1.6, y: market.entry.y });
        Object.assign(cam, W.project(p.x, p.y));
        return { entry: market.entry, door, solid: !W.free(market.x, market.y) };
      });
      assert.equal(point.solid, true);
      assert.ok(point.entry.x > point.door.x);
      const action = page.getByRole('button', { name: 'Pazar girişi', exact: true });
      await action.waitFor({ state: 'hidden' });
      await page.evaluate(() => {
        const market = W.objects.find(o => o.id === 'market-stall');
        W.move(p, market.entry.x + .6 - p.x, 0);
        document.getElementById('lightMode').click();
      });
      await page.waitForFunction(() => cityLight(performance.now()).hour === 12);
      await action.click();
      await page.waitForFunction(() => document.getElementById('msg').textContent === 'Pazar girişindesin.');
      assert.deepEqual(await page.evaluate(() => ({ x: p.x, y: p.y, dir })), { ...point.entry, dir: 'left' });
      await page.evaluate(() => document.getElementById('lightMode').click());
      await page.waitForFunction(() => cityLight(performance.now()).hour === 0);
      await action.click();
      await page.waitForFunction(() => document.getElementById('msg').textContent === 'Pazar kapalı. Çalışma saatleri 08.00–20.00.');
      assert.equal(await page.evaluate(() => activity), null);
    } finally {
      await page.close();
    }
  }
}

async function checkMiniMap(browser) {
  for (const width of [390, 1080]) {
    const page = await browser.newPage({ viewport: { width, height: 760 } });
    try {
      await page.route('**/*', route => serve(route, false));
      await page.goto(origin + entry);
      await page.waitForFunction(() => {
        const mini = document.getElementById('mini'), ctx = mini.getContext('2d');
        const { left, top, scale } = CityArt1501.miniMapLayout(W, mini.width, mini.height);
        const pixel = ctx.getImageData(Math.round(left + p.x * scale), Math.round(top + p.y * scale), 1, 1).data;
        return pixel[0] > 240 && pixel[1] > 240 && pixel[2] > 240;
      });
      const directionIsPainted = ({ canvasId, dx, dy }) => {
        const canvas = document.getElementById(canvasId), ctx = canvas.getContext('2d');
        const { left, top, scale } = CityArt1501.miniMapLayout(W, canvas.width, canvas.height);
        const x = left + p.x * scale, y = top + p.y * scale;
        const isCyan = (offsetX, offsetY) => {
          const [r, g, b] = ctx.getImageData(Math.floor(x + offsetX), Math.floor(y + offsetY), 1, 1).data;
          return r >= 100 && r <= 135 && g >= 210 && b >= 225;
        };
        return isCyan(dx, dy) && !isCyan(-dx, -dy);
      };
      await page.waitForFunction(directionIsPainted, { canvasId: 'mini', dx: 8, dy: 8 });
      await page.keyboard.down('ArrowRight');
      try {
        await page.waitForFunction(() => dir === 'right');
      } finally {
        await page.keyboard.up('ArrowRight');
      }
      await page.waitForFunction(directionIsPainted, { canvasId: 'mini', dx: 8, dy: -8 });
      const map = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 192;
        const ctx = canvas.getContext('2d');
        const layout = CityArt1501.paintRegionMap(ctx, W, 192, 192);
        const { left, top, scale } = layout;
        const sample = (x, y) => [...ctx.getImageData(Math.floor(left + x * scale),
          Math.floor(top + y * scale), 1, 1).data].slice(0, 3);
        const pond = W.objects.find(o => o.kind === 'water');
        let roadPixels = 0;
        for (let x = 0; x < W.WIDTH; x++) {
          for (let y = 0; y < W.HEIGHT; y++) {
            if (W.roadRoleAt(x+.5,y+.5) === 'main' && sample(x+.5,y+.5).join(',') === '241,212,162') roadPixels++;
          }
        }
        const markers = CityArt1501.miniMapLocations(W, layout);
        const samples = markers.map(marker => [...ctx.getImageData(Math.round(marker.x), Math.round(marker.y), 1, 1).data].slice(0, 3));
        return { layout, roadPixels, water: sample(pond.x + 4.9, pond.y), markers, samples,
          forestLayout: CityArt1501.miniMapLayout({ WIDTH: 32, HEIGHT: 24 }, 192, 192) };
      });
      assert.ok(map.water.every((channel, i) => Math.abs(channel - [56, 127, 157][i]) <= 7), 'pond retains its water color');
      assert.ok(map.roadPixels > 20, 'primary roads retain their high-contrast color');
      assert.ok(map.markers.some(mark => mark.id === 'shop' && mark.icon === 'shop' && !mark.region));
      assert.ok(map.markers.some(mark => mark.id === 'pond' && mark.icon === 'water' && mark.region));
      for (const [i, mark] of map.markers.entries()) {
        for (const other of map.markers.slice(i + 1))assert.ok(Math.hypot(mark.x - other.x, mark.y - other.y) >= 13.2);
      }
      assert.ok(map.samples.some(pixel => pixel[0] < 75 && pixel[1] < 75), 'marker backgrounds are painted');
      assert.ok(map.forestLayout.top > map.forestLayout.left);
      const toggle = page.getByRole('button', { name: 'Harita', exact: true });
      await toggle.click();
      assert.equal(await page.locator('#mini').isVisible(), false);
      await toggle.click();
      assert.equal(await page.locator('#mini').isVisible(), true);
      const expand = page.getByRole('button', { name: 'Büyük haritayı aç' });
      await expand.click();
      const dialog = page.getByRole('dialog', { name: 'Şehir haritası' });
      assert.equal(await dialog.isVisible(), true);
      assert.equal(await dialog.getByRole('img', { name: 'Büyük şehir haritası' }).isVisible(), true);
      await page.waitForFunction(directionIsPainted, { canvasId: 'cityMapCanvas', dx: 8, dy: -8 });
      await page.evaluate(() => {
        window.mapDraws = { mini: 0, cityMapCanvas: 0 };
        for (const id of Object.keys(window.mapDraws)) {
          const ctx = document.getElementById(id).getContext('2d');
          const drawImage = ctx.drawImage.bind(ctx);
          ctx.drawImage = (...args) => { window.mapDraws[id]++; return drawImage(...args); };
        }
      });
      await page.waitForFunction(() => window.mapDraws.mini >= 2);
      assert.equal(await page.evaluate(() => window.mapDraws.cityMapCanvas), 0);
      await page.evaluate(() => { dir = 'left'; });
      await page.waitForFunction(directionIsPainted, { canvasId: 'cityMapCanvas', dx: -8, dy: 8 });
      assert.equal(await page.evaluate(() => window.mapDraws.cityMapCanvas), 1);
      await page.evaluate(() => { p.x += .5; });
      await page.waitForFunction(() => window.mapDraws.cityMapCanvas === 2);
      const market = dialog.getByRole('button', { name: 'KEKIP Pazarı' });
      await market.click();
      assert.equal(await market.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.evaluate(() => window.mapDraws.cityMapCanvas), 3);
      await market.click();
      assert.equal(await page.evaluate(() => window.mapDraws.cityMapCanvas), 3);
      await dialog.getByRole('button', { name: 'Gölet' }).click();
      assert.equal(await page.evaluate(() => window.mapDraws.cityMapCanvas), 4);
      assert.equal(await market.getAttribute('aria-pressed'), 'false');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForFunction(() => document.activeElement?.id === 'expandCityMap');
    } finally {
      await page.close();
    }
  }
}

async function checkBuildingEntrances(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 760 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => CityArt1501.perfStatus().paintCount > 0);
    const ids = await page.evaluate(() => W.objects.filter(object => object.kind === 'building').map(object => object.id));
    assert.equal(ids.length, 14);
    await page.evaluate(() => {
      const moveTo = g.moveTo.bind(g), fill = g.fill.bind(g);
      let start;
      g.moveTo = (x, y) => { start = { x, y }; return moveTo(x, y); };
      g.fill = (...args) => {
        const target = window.frontageProbe;
        if (target && start && g.fillStyle === target.color) {
          const [x, y] = P(target.threshold.x, target.threshold.y);
          if (Math.hypot(start.x - x, start.y - y) < .5) target.painted = true;
        }
        return fill(...args);
      };
    });
    for (const id of ids) {
      const result = await page.evaluate(async id => {
        const building = W.objects.find(object => object.id === id);
        const parcel = W.parcelForBuilding(id), { front } = parcel;
        await CityArt1501.load(id);
        const { facade } = CityArt1501.specFor(building, W);
        const paving = CityArt1501.buildingFrontagePaving(building, front);
        Object.assign(p, front.road);
        let reachable = W.pedestrianAt(p.x, p.y);
        for (const point of [...front.approach].reverse()) {
          W.move(p, point.x - p.x, point.y - p.y);
          reachable &&= Math.hypot(p.x - point.x, p.y - point.y) < 1e-6 && W.free(p.x, p.y);
        }
        W.move(p, building.x - p.x, building.y - p.y);
        const blocked = !W.free(building.x, building.y) && W.free(p.x, p.y) &&
          (Math.abs(p.x - building.x) >= building.w / 2 || Math.abs(p.y - building.y) >= building.h / 2);
        Object.assign(p, front.door);
        Object.assign(cam, W.project(p.x, p.y));
        const { x, y, w, h } = paving.threshold;
        const [ax, ay] = P(x, y), [bx, by] = P(x + w, y), [cx, cy] = P(x, y + h);
        window.frontageProbe = {
          threshold: paving.threshold, painted: false,
          color: parcel.use === 'residential' ? W.homeStyles?.[id]?.edge || '#9c8a78' : '#a59788'
        };
        return { reachable, blocked, facing: front.facing, facadeFacing: facade.facing,
          slopes: [(by - ay) / (bx - ax), (cy - ay) / (cx - ax)] };
      }, id);
      assert.equal(result.reachable, true, id + ' pedestrian approach');
      assert.equal(result.blocked, true, id + ' solid footprint');
      assert.equal(result.facing, result.facadeFacing, id + ' facade direction');
      assert.ok(Math.abs(result.slopes[0] - .5) < 1e-8 && Math.abs(result.slopes[1] + .5) < 1e-8, id + ' threshold projection');
      await page.waitForFunction(() => window.frontageProbe.painted, null, { timeout: 5000 });
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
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

async function checkViewportZoomMatrix(browser) {
  const profiles = [
    { width: 320, height: 568, touch: true, dpr: 2 },
    { width: 390, height: 844, touch: true, dpr: 3 },
    { width: 667, height: 320, touch: true, dpr: 2 },
    { width: 768, height: 1024, touch: true, dpr: 2 },
    { width: 1440, height: 900, touch: false, dpr: 1 }
  ];
  for (const { width, height, touch, dpr } of profiles) {
    const page = await browser.newPage({
      viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: dpr
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.route('**/*', route => serve(route, false));
      await page.goto(origin + entry);
      await page.waitForFunction(() => window.CityArt1501?.perfStatus().paintCount > 0);
      const press = locator => touch ? locator.tap() : locator.click();
      const checkBounds = async locator => {
        const bounds = await locator.boundingBox();
        const viewport = page.viewportSize();
        assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0 &&
          bounds.x + bounds.width <= viewport.width && bounds.y + bounds.height <= viewport.height,
        'control should fit within ' + JSON.stringify(viewport) + ': ' + JSON.stringify(bounds));
      };
      const verifyZoom = async factor => {
        const actual = await page.evaluate(() => {
          const tileWidth = P(p.x + 1, p.y)[0] - P(p.x, p.y)[0];
          return { factor: zoomFactor, ratio: zoom / (innerWidth < 600 ? CITY_SCALE.mobileZoom : CITY_SCALE.desktopZoom),
            projectedScale: tileWidth / W.TILE, zoom, canvasPixels: c.width, expectedPixels: Math.round(c.clientWidth * dpr) };
        });
        assert.ok(Math.abs(actual.factor - factor) < 1e-6 && Math.abs(actual.ratio - factor) < 1e-6);
        assert.ok(Math.abs(actual.zoom - actual.projectedScale) < 1e-6);
        assert.equal(actual.canvasPixels, actual.expectedPixels);
      };
      const plus = page.getByRole('button', { name: 'Yakınlaştır', exact: true });
      const minus = page.getByRole('button', { name: 'Uzaklaştır', exact: true });
      const expand = page.getByRole('button', { name: 'Büyük haritayı aç' });
      const joystick = page.locator('#joystick');
      await checkBounds(plus);
      await checkBounds(minus);
      await checkBounds(expand);
      await checkBounds(page.getByRole('button', { name: 'Koş', exact: true }));
      if (touch) await checkBounds(joystick);
      else assert.equal(await joystick.isVisible(), false);
      await verifyZoom(1);
      for (let i = 0; i < 5; i++) await press(plus);
      await verifyZoom(1.6);
      for (let i = 0; i < 8; i++) await press(minus);
      await verifyZoom(.65);
      await press(plus);
      await verifyZoom(.8);

      if (width === 667) {
        await page.setViewportSize({ width: 320, height: 667 });
        await page.waitForFunction(() => window.innerWidth === 320 && c.clientWidth === 320 && Math.abs(zoom - CITY_SCALE.mobileZoom * zoomFactor) < 1e-6);
        await verifyZoom(.8);
        await checkBounds(joystick);
        await checkBounds(expand);
      }
      await press(expand);
      const dialog = page.getByRole('dialog', { name: 'Şehir haritası' });
      await checkBounds(dialog);
      await press(dialog.getByRole('button', { name: 'Kapat', exact: true }));
      await dialog.waitFor({ state: 'hidden' });
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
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

async function checkPlazaActivity(browser, viewport, touch = false) {
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
  const suffix = touch ? '-mobile' : '';
  const press = control => touch ? control.tap() : control.click();
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gece hazır');

    const settings = page.getByRole('button', { name: 'Ayarlar' });
    const lighting = page.getByRole('button', { name: 'Şehir ışık modu' });
    const action = page.locator('#act');
    const clock = page.locator('#cityClockLabel');
    const moveToBench = id => page.evaluate(id => {
      const bench = W.objects.find(object => object.id === id);
      const startingPoint = { x: bench.entry.x, y: 16.5 };
      Object.assign(p, startingPoint);
      W.move(p, 0, bench.entry.y - startingPoint.y);
      Object.assign(cam, W.project(17, 19.2));
      return W.nearby(p)?.id;
    }, id);

    const approaches = await page.evaluate(() => {
      const { northSouth, eastWest } = W.plazaPlan.entrances;
      const x = (northSouth[0] + northSouth[1]) / 2;
      const y = (eastWest[0] + eastWest[1]) / 2;
      return [
        [x, 11.5, x, 16.4], [x, 25.5, x, 22.5],
        [9.5, y, 14.5, y], [26.5, y, 22.5, y],
      ].map(([sx, sy, tx, ty]) => {
        const walker = { x: sx, y: sy };
        W.move(walker, tx - sx, ty - sy);
        return Math.hypot(walker.x - tx, walker.y - ty) < 1e-8;
      });
    });
    assert.deepEqual(approaches, [true, true, true, true]);

    await press(settings);
    await press(lighting);
    await page.waitForFunction(() => document.getElementById('cityClockLabel')?.textContent.startsWith('12:00'));
    await press(settings);
    assert.equal(await moveToBench('plaza-royal-bench'), 'plaza-royal-bench');
    await page.waitForFunction(() => document.getElementById('act')?.textContent === 'Otur');
    await press(action);
    await page.waitForFunction(() => activity?.id === 'plaza-royal-bench');
    await page.screenshot({ path: path.join(out, 'plaza-day-seat' + suffix + '.png') });

    await press(settings);
    await press(lighting);
    await page.waitForFunction(() => lightFrame?.transitioning && lightFrame.night > .02 && lightFrame.night < .42);
    await page.waitForFunction(() => document.getElementById('cityClockLabel')?.textContent.startsWith('00:00') && !lightFrame?.transitioning);
    await press(settings);
    assert.equal(await action.textContent(), 'Kalk');
    assert.equal(await page.evaluate(() => activity?.id), 'plaza-royal-bench');
    await press(action);
    await page.waitForFunction(() => !activity);

    assert.equal(await moveToBench('plaza-east-apron-bench'), 'plaza-east-apron-bench');
    await page.waitForFunction(() => document.getElementById('act')?.textContent === 'Otur');
    await press(action);
    await page.waitForFunction(() => activity?.id === 'plaza-east-apron-bench');
    await page.screenshot({ path: path.join(out, 'plaza-night-seat' + suffix + '.png') });
    await press(action);
    await page.waitForFunction(() => !activity);
    assert.match(await clock.textContent(), /^00:00/);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function checkMarketFacades(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 760 }, reducedMotion: 'reduce' });
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gece hazır');
    await page.evaluate(() => {
      document.getElementById('lightMode').click();
      Object.assign(p, { x: 38.4, y: 19 });
      Object.assign(cam, W.project(35, 18));
    });

    for (const [facing, view, sourceWidth, sourceHeight] of [
      ['east', 'front', 680, 460], ['north', 'right', 615, 480],
      ['west', 'back', 680, 476], ['south', 'left', 596, 480],
    ]) {
      await page.evaluate(facing => {
        W.objects.find(object => object.id === 'market-stall').facing = facing;
        W.rebuildSpatial();
      }, facing);
      const src = '/market-' + view + '.webp';
      await page.waitForFunction(src => CityArt1501.status().some(
        asset => asset.id === 'market-stall' && asset.src.includes(src) && asset.state === 'ready'
      ), src);
      const projection = await page.evaluate(async () => {
        const market = W.objects.find(object => object.id === 'market-stall');
        const image = new Image();
        const spec = CityArt1501.marketBuildingSpec(market);
        image.src = spec.src;
        await image.decode();
        const m = CityArt1501.marketProjection(market, image);
        const door = W.inverse(m.tx + m.sx * 382, m.ty + m.shear * 382 + m.sy * 441);
        const [u,v]=[8,463];
        const base=W.inverse(m.tx+m.sx*u,m.ty+m.shear*u+m.sy*v);
        const pond=W.objects.find(object=>object.id==='pond');
        const pondClearance=pond.y-pond.h/2-.32-(market.y+base.y);
        const walker = { x: 38.4, y: market.y };
        W.move(walker, -1.6, 0);
        return {
          source: [image.naturalWidth, image.naturalHeight], widthMatch: spec.width === m.width,
          stretch: m.sy / m.sx, anchorY: m.ty + m.height + Math.max(0, m.shear * m.sourceW),
          expectedY: m.width / 4, door, walker, pondClearance, eastEdge: market.w / 2,
        };
      });
      assert.deepEqual(projection.source, [sourceWidth, sourceHeight]);
      assert.equal(projection.widthMatch, true);
      assert.ok(projection.stretch >= 1 && projection.stretch <= 1.100000001, facing);
      if (facing === 'east') {
        assert.ok(Math.abs(projection.door.x - projection.eastEdge) < 1e-8);
        assert.ok(Math.abs(projection.door.y) < 1e-8);
        assert.ok(Math.abs(projection.walker.x - 36.8) < 1e-8);
      } else if (facing === 'north') {
        assert.ok(projection.pondClearance > .25, 'north market plinth clears the pond rim');
      } else {
        assert.ok(Math.abs(projection.anchorY - projection.expectedY) < 1e-8, facing);
      }
      await page.screenshot({ path: path.join(out, 'market-' + facing + '.png') });
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function checkCafeSeating(browser, viewport, touch = false) {
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
  const press = control => touch ? control.tap() : control.click();
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gece hazır');

    const action = page.locator('#act');
    for (const id of ['cafe-table-0-seat-east', 'cafe-table-1-seat-east']) {
      const nearest = await page.evaluate(id => {
        const seat = W.objects.find(object => object.id === id);
        Object.assign(p, { x: 5.5, y: seat.entry.y });
        W.move(p, seat.entry.x - p.x, 0);
        Object.assign(cam, W.project(4.2, 23.8));
        return W.nearby(p)?.id;
      }, id);
      assert.equal(nearest, id);

      await page.waitForFunction(() => document.getElementById('act')?.textContent === 'Otur' && document.getElementById('msg')?.textContent === 'Kafe sandalyesi');
      await press(action);
      await page.waitForFunction(id => activity?.id === id &&
        document.getElementById('msg')?.textContent === 'Sandalyede oturuyorsun.', id);
      if (id === 'cafe-table-1-seat-east') {
        await page.screenshot({ path: path.join(out, touch ? 'cafe-seat-mobile.png' : 'cafe-seat.png') });
      }
      await press(action);
      await page.waitForFunction(() => !activity);
      assert.ok(await page.evaluate(() => W.free(p.x, p.y)));
    }

    const exit = await page.evaluate(() => {
      const start = { ...p };
      W.move(p, 5.5 - p.x, 0);
      W.move(p, 0, 26.5 - p.y);
      return { x: p.x, y: p.y, path: W.pedestrianAt(p.x, p.y), moved: p.y > start.y };
    });
    assert.ok(Math.abs(exit.x - 5.5) < 1e-8 && Math.abs(exit.y - 26.5) < 1e-8);
    assert.ok(exit.path && exit.moved);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function checkMarketCafeCycle(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 760 }, reducedMotion: 'reduce' });
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gece hazır');

    const market = [38.5, 19], cafe = [4.6, 21.8];
    const route = [
      market, [38.5, 13.5], [17.5, 13.5], [17.5, 16.3], [12.5, 16.3], [12.5, 22.5],
      [17.5, 22.5], [17.5, 26.5], [5.5, 26.5], [5.5, 24.5], [4.6, 24.5], cafe,
    ];
    const walk = async points => {
      const missed = await page.evaluate(points => {
        const failures = [];
        for (const [x,y] of points) {
          W.move(p,x-p.x,y-p.y);
          if (Math.hypot(p.x-x,p.y-y)>1e-8 || !W.free(p.x,p.y)) failures.push([x,y]);
        }
        return failures;
      }, points);
      assert.deepEqual(missed, []);
    };
    const setLight = async expected => {
      const settings = page.getByRole('button', { name: 'Ayarlar' });
      await settings.click();
      await page.getByRole('button', { name: 'Şehir ışık modu' }).click();
      await page.waitForFunction(expected => document.getElementById('cityClockLabel')?.textContent.startsWith(expected), expected);
      await settings.click();
    };
    const capture = async (x,y,name) => {
      await page.evaluate(async ([x,y]) => {
        Object.assign(cam,W.project(x,y));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, [x,y]);
      await page.screenshot({ path: path.join(out,name+'.png') });
    };
    const readMarketActivity = () => page.evaluate(() =>
      CityArt1501.paintedBusinessActivity('market', cityLight(performance.now()).hour)
    );

    await page.evaluate(([x,y]) => Object.assign(p,{x,y}), market);
    await setLight('12:00');
    assert.equal(await readMarketActivity(),1);
    await capture(35,18,'market-cycle-day');
    await walk(route.slice(1));
    assert.notEqual(await page.evaluate(() => W.nearby(p)?.kind), 'cafeSeat');
    await capture(4.8,22.8,'cafe-cycle-day');

    await setLight('00:00');
    assert.equal(await readMarketActivity(),0);
    assert.ok(await page.evaluate(() => cityLight(performance.now()).night > .4));
    await capture(4.8,22.8,'cafe-cycle-night');
    await walk(route.slice(0,-1).reverse());
    await capture(35,18,'market-cycle-night');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function checkLightingWeatherMatrix(browser) {
  await fs.mkdir(out, { recursive: true });
  for (const width of [390, 1080]) {
    const touch = width < 600;
    const page = await browser.newPage({ viewport: { width, height: 760 }, hasTouch: touch, isMobile: touch });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.route('**/*', route => serve(route, false));
      await page.goto(origin + entry);
      await page.waitForFunction(() => window.CityArt1501?.perfStatus().paintCount > 0);
      await page.evaluate(() => {
        Object.assign(p, { x: 17.5, y: 16.3 });
        Object.assign(cam, W.project(p.x, p.y));
        window.weatherPaints = { rain: 0, snow: 0, fog: 0 };
        const stroke = g.stroke.bind(g), fill = g.fill.bind(g), gradient = g.createLinearGradient.bind(g);
        g.stroke = (...args) => {
          if (/^rgba\(206,\s*230,\s*244,/.test(g.strokeStyle)) window.weatherPaints.rain++;
          return stroke(...args);
        };
        g.fill = (...args) => {
          if (/^rgba\(246,\s*249,\s*250,/.test(g.fillStyle)) window.weatherPaints.snow++;
          return fill(...args);
        };
        g.createLinearGradient = (x0, y0, x1, y1) => {
          const paint = gradient(x0, y0, x1, y1);
          if (x0 === 0 && y0 === 0 && x1 === 0 && y1 === c.clientHeight) {
            const stop = paint.addColorStop.bind(paint);
            paint.addColorStop = (offset, color) => {
              if (offset === 0 && parseFloat(color.split(',').at(-1)) > .27) window.weatherPaints.fog++;
              return stop(offset, color);
            };
          }
          return paint;
        };
      });
      const press = locator => touch ? locator.tap() : locator.click();
      const settings = page.getByRole('button', { name: 'Ayarlar', exact: true });
      const light = page.getByRole('button', { name: 'Şehir ışık modu' });
      const weather = page.getByRole('button', { name: 'Hava durumunu değiştir' });
      const capture = async label => {
        await page.screenshot({ path: path.join(out, 'weather-' + width + '-' + label + '.png') });
        return page.evaluate(() => {
          const pixels = g.getImageData(0, 0, c.width, c.height).data;
          let sum = 0, count = 0;
          for (let i = 0; i < pixels.length; i += 4 * 157) {
            sum += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
            count++;
          }
          return sum / count;
        });
      };
      const verifyMovement = async () => {
        await page.keyboard.down('ArrowRight');
        try {
          await page.waitForFunction(() => p.x > 17.58, null, { timeout: 3000 });
        } finally {
          await page.keyboard.up('ArrowRight');
        }
        assert.ok(await page.evaluate(() => W.free(p.x, p.y)));
        await page.evaluate(() => {
          Object.assign(p, { x: 17.5, y: 16.3 });
          Object.assign(cam, W.project(p.x, p.y));
        });
      };

      await press(settings);
      await press(weather);
      await press(light);
      await press(settings);
      await page.waitForFunction(() => cityLight(performance.now()).hour === 12 && cityLight(performance.now()).night < .02);
      const day = await capture('day-clear');
      await verifyMovement();

      await press(settings);
      await press(light);
      await press(settings);
      await page.waitForFunction(() => cityLight(performance.now()).night > .40);
      const night = await capture('night-clear');
      assert.ok(day - night > 10, 'clear night canvas should be darker than day');
      await verifyMovement();

      for (const [mode, label] of [['rain', 'Yağmur'], ['snow', 'Kar'], ['fog', 'Sis']]) {
        await press(settings);
        await press(weather);
        await page.waitForFunction(label => document.querySelector('[aria-label="Hava durumunu değiştir"]').textContent === 'Hava: ' + label, label);
        await press(settings);
        const before = await page.evaluate(mode => ({ draws: window.weatherPaints[mode], time: performance.now() }), mode);
        await page.waitForFunction(({ mode, before }) =>
          performance.now() - before.time >= 2500 && window.weatherPaints[mode] >= before.draws + 8, { mode, before });
        await capture('night-' + mode);
        await verifyMovement();
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}

async function checkGrassWindQuality(browser, viewport, touch = false) {
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
  const press = control => touch ? control.tap() : control.click();
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gece hazır');
    await page.evaluate(() => {
      Object.assign(p, { x: 24, y: 123.5 });
      Object.assign(cam, W.project(p.x, p.y));
    });

    await press(page.getByRole('button', { name: 'Ayarlar' }));
    const weather = page.getByRole('button', { name: 'Hava durumunu değiştir' });
    const quality = page.getByRole('button', { name: 'Grafik kalitesi' });
    for (let i = 0; i < 5; i++) await press(weather);
    await page.waitForFunction(() => document.querySelector('[aria-label="Hava durumunu değiştir"]')?.textContent.includes('Rüzgârlı'));

    const verify = (level, limit) => page.waitForFunction(({ level, limit }) => {
      const art = CityArt1501;
      const stats = art.optimizationStatus();
      return art.perfStatus().level === level && stats.grassWindLimit === limit &&
        (limit ? stats.grassWindDraws > 0 && stats.grassWindDraws <= limit : stats.grassWindDraws === 0);
    }, { level, limit });

    await press(quality);
    await verify(2, touch ? 12 : 20);
    await press(quality);
    await verify(1, 8);
    await press(quality);
    await verify(0, 0);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await press(quality);
    await press(quality);
    await verify(2, 0);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function sampleCity(page) {
  const profile = page.waitForEvent('console', {
    predicate: message => message.text().startsWith('{\n  "release":')
  });
  const sampler = await fs.readFile(path.join(root, 'scripts/city-browser-profile.js'), 'utf8');
  const [message] = await Promise.all([profile, page.evaluate(sampler)]);
  return JSON.parse(message.text());
}

async function sampleCityTrace(page, filename) {
  const client = await page.context().newCDPSession(page);
  try {
    const completed = new Promise(resolve => client.once('Tracing.tracingComplete', resolve));
    await client.send('Tracing.start', {
      categories: 'devtools.timeline,cc,viz,gpu,disabled-by-default-devtools.timeline.frame',
      transferMode: 'ReturnAsStream'
    });
    const report = await sampleCity(page);
    await client.send('Tracing.end');
    const { stream } = await completed;
    const destination = await fs.open(path.join(out, filename), 'w');
    try {
      while (true) {
        const chunk = await client.send('IO.read', { handle: stream, size: 1048576 });
        if (chunk.data) await destination.write(chunk.base64Encoded ? Buffer.from(chunk.data, 'base64') : chunk.data);
        if (chunk.eof) break;
      }
    } finally {
      await destination.close();
      await client.send('IO.close', { handle: stream });
    }
    return report;
  } finally {
    await client.detach();
  }
}

async function compareCityProfiles(browser, repeats, trace, moving) {
  const samples = [];
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    for (let repeat = 0; repeat < repeats; repeat++) {
      for (const isBaseline of (repeat % 2 ? [false, true] : [true, false])) {
        const touch = viewport.width < 600;
        const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        try {
          await page.route('**/*', route => serve(route, isBaseline));
          await page.goto(origin + entry);
          await page.waitForFunction(() => CityArt1501.perfStatus().paintCount > 0);
          const setup = await page.evaluate(moving => {
            const quality = document.querySelector('[aria-label="Grafik kalitesi"]');
            quality.click();
            quality.click();
            const light = document.getElementById('lightMode');
            const weather = document.querySelector('[aria-label="Hava durumunu değiştir"]');
            light.click();
            weather.click();
            if (moving) { light.click(); weather.click(); }
            Object.assign(p, moving ? { x: 10.5, y: 13.5 } : { x: 17.5, y: 16.3 });
            if (moving) {
              for (let x = p.x; x <= p.x + 19; x += .25) {
                if (!W.pedestrianAt(x, p.y) || !W.free(x, p.y)) throw Error('Blocked performance route at ' + x);
              }
            }
            Object.assign(cam, W.project(p.x, p.y));
            return { time: performance.now(), x: p.x, moving };
          }, moving);
          await page.waitForFunction(({ time, moving }) => {
            const engine = CityArt1501.perfStatus();
            const assets = CityArt1501.releaseStatus();
            return performance.now() - time >= (moving ? 8200 : 2600) && engine.override === 1 && engine.level === 1 &&
              assets.ready > 0 && assets.queued + assets.loading === 0 &&
              document.getElementById('cityClockLabel').textContent.startsWith(moving ? '00:00' : '12:00') &&
              document.querySelector('[aria-label="Hava durumunu değiştir"]').textContent === (moving ? 'Hava: Yağmur' : 'Hava: Açık');
          }, setup);
          if (moving) await page.evaluate(() => { joyX = joyY = Math.SQRT1_2; });
          const revision = isBaseline ? 'baseline' : 'candidate';
          const traceFile = trace ? revision + '-' + viewport.width + '-' + (repeat + 1) + '.trace.json' : null;
          const report = traceFile ? await sampleCityTrace(page, traceFile) : await sampleCity(page);
          assert.equal(report.engine.quality, 'Dengeli');
          assert.equal(report.engine.assets.failed, 0);
          assert.ok(report.frames.drawn > 0);
          assert.deepEqual(errors, []);
          let travel = null;
          if (moving) {
            travel = await page.evaluate(start => {
              joyX = joyY = 0;
              return { tiles: p.x - start, y: p.y, walkable: W.free(p.x, p.y) };
            }, setup.x);
            assert.ok(travel.tiles >= 12 && travel.walkable && Math.abs(travel.y - 13.5) < .001,
              'the player should traverse the main road during sampling');
          }
          samples.push({ revision, repeat: repeat + 1, traceFile, travel, ...report });
        } finally {
          await page.close();
        }
      }
    }
  }
  return { browser: browser.version(), baseline, repeats, scenario: moving ? 'night-rain-walk' : 'clear-day-stationary', samples };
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
    const report = await sampleCity(page);
    assert.equal(errors.length, 0, errors.join('\n'));
    assert.equal(report.engine.assets.failed, 0);
    assert.ok(report.frames.count > 0);
    assert.ok(report.navigation.loadMs > 0);
    const name = label + '-' + viewport.width;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => document.getElementById('lightMode').click());
    await page.waitForFunction(() => document.getElementById('cityClockLabel')?.textContent.startsWith('12:00') &&
      !lightFrame.transitioning);
    const sceneMasks = isBaseline ? null : await page.evaluate(() => {
      const { x, y, w, h } = W.plazaPlan.bounds;
      // Include the plaza paving and the furniture just above its projected edge.
      const plazaMask = [[x-1,y-1],[x+w+1,y-1],[x+w+1,y+h+1],[x-1,y+h+1]].map(([cx,cy]) => P(cx,cy));
      const bounds = W.visible(p,width,height,zoom);
      const grassMask = [];
      for(let ty=bounds.minY;ty<bounds.maxY;ty++){
        for(let tx=bounds.minX;tx<bounds.maxX;tx++){
          if(CityArt1501.groundProfile(W,tx,ty).texture!=='grass')continue;
          grassMask.push([[tx,ty],[tx+1,ty],[tx+1,ty+1],[tx,ty+1]].map(([cx,cy])=>P(cx,cy)));
        }
      }
      const lampMask = W.objects.filter(object => object.kind === 'lamp').map(lamp => {
        const spec = CityArt1501.specFor(lamp,W);
        const botanical = CityArt1501.botanicalLampSpec(spec);
        const double = spec.src.includes('lamp-double');
        const [lx,ly] = P(lamp.x,lamp.y);
        const classicImage = {naturalWidth:double?303:181,naturalHeight:512};
        const botanicalImage = {naturalWidth:double?197:135,naturalHeight:384};
        const classicBounds = CityArt1501.geometry(spec,classicImage,lx,ly,zoom);
        const botanicalBounds = CityArt1501.geometry(botanical,botanicalImage,lx,ly,zoom);
        const left = Math.min(classicBounds.x,botanicalBounds.x)-4*zoom;
        const top = Math.min(classicBounds.y,botanicalBounds.y)-4*zoom;
        const right = Math.max(classicBounds.x+classicBounds.w,botanicalBounds.x+botanicalBounds.w)+4*zoom;
        const bottom = ly+4*zoom;
        return [[left,top],[right,top],[right,bottom],[left,bottom]];
      });
      const pond = W.objects.find(object => object.id === 'pond');
      const left = pond.x - pond.w/2 - .32, right = pond.x + pond.w/2 + .32;
      const top = pond.y - pond.h/2 - .32, bottom = pond.y + pond.h/2 + .32;
      const pondMask = [[[left,top],[right,top],[right,bottom],[left,bottom]].map(([x,y]) => P(x,y))];
      // The shoreline and its short reeds also appear above the ground polygon.
      const oldReeds = [[-.43,.37],[-.33,.45],[-.15,.50],[.05,.47],[.23,.49],[.39,.41]]
        .map(([dx,dy]) => ({ x: pond.x+pond.w*dx, y: pond.y+pond.h*dy }));
      for (const plant of [...oldReeds, ...CityArt1501.pondShoreLayout(W,pond)]) {
        const [x,y] = P(plant.x,plant.y);
        const rx = 28*zoom, tall = 58*zoom;
        pondMask.push([[x-rx,y-tall],[x+rx,y-tall],[x+rx,y+8*zoom],[x-rx,y+8*zoom]]);
      }
      return {plazaMask,grassMask,lampMask,pondMask};
    });
    await page.screenshot({
      path: path.join(out, name + '.png'),
      style: 'header, footer, #mini, #msg, #cityClockLabel, #district, #avatarStatus, #zoomControls { visibility: hidden !important; }',
    });
    if (!isBaseline) {
      assert.ok(facadeVersions.length > 0);
      for (const version of facadeVersions) assert.match(version || '', /^[0-9a-f]{64}$/);
      await checkRecovery(page);
      await checkFrameScheduling(page);
      await checkAvatarRecovery(page);
      await checkBootstrap(page);
      assert.equal(errors.length, 0, errors.join('\n'));
    }
    return { report, sceneMasks };
  } finally {
    await page.close();
  }
}

async function compareImages(browser, width, sceneMasks) {
  const page = await browser.newPage();
  try {
    const images = await Promise.all(['baseline', 'candidate'].map(async label => {
      const file = path.join(out, label + '-' + width + '.png');
      return (await fs.readFile(file)).toString('base64');
    }));
    return await page.evaluate(async ({ images: [reference, candidate], sceneMasks }) => {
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
      const { plazaMask, grassMask, lampMask, pondMask } = sceneMasks;
      const maskPixels = polygons => {
        const ctx = new OffscreenCanvas(a.width, a.height).getContext('2d');
        ctx.beginPath();
        for (const polygon of polygons) {
          ctx.moveTo(...polygon[0]);
          for (const point of polygon.slice(1)) ctx.lineTo(...point);
          ctx.closePath();
        }
        ctx.fill();
        return ctx.getImageData(0, 0, a.width, a.height).data;
      };
      const plaza = maskPixels([plazaMask]), grass = maskPixels(grassMask), lamps = maskPixels(lampMask), pond = maskPixels(pondMask);
      const isGreen = (data, i) => data[i+1] > data[i]+5 && data[i+1] > data[i+2]+8;
      let changed = 0, changedOutsidePlaza = 0, changedGrass = 0, changedLamps = 0, changedPond = 0, comparable = 0;
      for (let i = 0; i < a.data.length; i += 4) {
        const red = Math.abs(a.data[i] - b.data[i]);
        const green = Math.abs(a.data[i + 1] - b.data[i + 1]);
        const blue = Math.abs(a.data[i + 2] - b.data[i + 2]);
        const differs = Math.max(red, green, blue) > 28;
        if (differs) changed++;
        if (!plaza[i + 3]) {
          const turf = grass[i+3] && isGreen(a.data,i) && isGreen(b.data,i);
          const lamp = lamps[i+3] && !turf;
          const water = pond[i+3] && !turf && !lamp;
          if (!turf && !lamp && !water) comparable++;
          if (differs) {
            changedOutsidePlaza++;
            if (turf) changedGrass++;
            if (lamp) changedLamps++;
            if (water) changedPond++;
          }
        }
      }
      if (!comparable) throw new Error('There are no remaining pixels to compare');
      const total = a.width * a.height;
      return { changedPixelRatio: changed / total, changedOutsidePlazaRatio: changedOutsidePlaza / total,
        changedGrassPixelRatio: changedGrass / total, changedLampPixelRatio: changedLamps / total,
        changedPondPixelRatio: changedPond / total,
        changedOtherPixelRatio: (changedOutsidePlaza-changedGrass-changedLamps-changedPond) / total };
    }, { images, sceneMasks });
  } finally {
    await page.close();
  }
}

async function checkTreeContactShadows(browser, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  try {
    await page.addInitScript(() => {
      const stats = window.treeContactShadowTest = { builds: 0, draws: 0 };
      const canvases = new WeakMap();
      const stamps = new WeakSet();
      const prototype = CanvasRenderingContext2D.prototype;
      const { createRadialGradient, drawImage } = prototype;
      const { addColorStop } = CanvasGradient.prototype;
      prototype.createRadialGradient = function (...args) {
        const gradient = createRadialGradient.apply(this, args);
        canvases.set(gradient, this.canvas);
        return gradient;
      };
      CanvasGradient.prototype.addColorStop = function (offset, color) {
        if (offset === 0 && color === 'rgba(47,40,29,0.46)') {
          stamps.add(canvases.get(this));
          stats.builds++;
        }
        return addColorStop.call(this, offset, color);
      };
      prototype.drawImage = function (image, ...args) {
        if (stamps.has(image)) stats.draws++;
        return drawImage.call(this, image, ...args);
      };
    });
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.evaluate(() => {
      Object.assign(p, { x: 45, y: 124.5 });
      Object.assign(cam, W.project(p.x, p.y));
      document.getElementById('lightMode').click();
    });
    await page.waitForFunction(() => window.treeContactShadowTest.draws > 5 &&
      document.getElementById('cityClockLabel').textContent.startsWith('12:00'));
    const day = await page.evaluate(() => ({ ...window.treeContactShadowTest }));
    assert.equal(day.builds, 1);
    await page.screenshot({ path: path.join(out, 'grove-day-' + viewport.width + '.png') });

    await page.evaluate(() => document.getElementById('lightMode').click());
    await page.waitForFunction(dayDraws => window.treeContactShadowTest.draws > dayDraws + 5 &&
      document.getElementById('cityClockLabel').textContent.startsWith('00:00') &&
      !lightFrame.transitioning, day.draws);
    assert.equal(await page.evaluate(() => window.treeContactShadowTest.builds), 1);
    await page.screenshot({ path: path.join(out, 'grove-night-' + viewport.width + '.png') });
  } finally {
    await page.close();
  }
}

async function checkDirectionalBenches(browser, viewport, touch = false) {
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const action = page.locator('#act');
  const interact = () => touch ? action.tap() : action.click();
  const benches = [
    ['bench1', 'north'],
    ['coast-bench-west', 'east'],
    ['home-bench', 'south'],
    ['plaza-east-apron-bench', 'west'],
  ];
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => document.getElementById('avatarStatus')?.textContent === 'Gece hazır');
    for (const [id, facing] of benches) {
      const layout = await page.evaluate(id => {
        const bench = W.objects.find(object => object.id === id);
        Object.assign(p, bench.entry);
        Object.assign(cam, W.project(bench.x, bench.y));
        const { anchor, foreground, arms } = CityArt1501.benchParts(bench);
        const [dx, dy] = W.seatVector(bench);
        return {
          nearby: W.nearby(p)?.id,
          facing: bench.facing,
          foreground,
          orderedArms: arms[0].depth < arms[1].depth,
          anchorError: Math.hypot(anchor.x - bench.x - dx * .10, anchor.y - bench.y - dy * .10),
        };
      }, id);
      assert.equal(layout.nearby, id);
      assert.equal(layout.facing, facing);
      assert.equal(layout.foreground, facing === 'north' || facing === 'west');
      assert.ok(layout.orderedArms && layout.anchorError < 1e-9, id);
      await page.waitForFunction(() => document.getElementById('act').textContent === 'Otur');
      await interact();
      await page.waitForFunction(id => activity?.kind === 'sit' && activity.id === id, id);
      await page.screenshot({ path: path.join(out, 'bench-' + facing + '-' + viewport.width + '.png') });
      await interact();
      await page.waitForFunction(() => !activity);
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function checkFurnitureArtwork(browser, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  const furniture = [
    ['park-gazebo', 'social/gazebo.webp'],
    ['garden-arch', 'social/garden-arch.webp'],
    ['plaza-royal-planter-west', 'furniture/planter.webp'],
    ['bin-3', 'furniture/bin.webp'],
    ['bike-0', 'furniture/bike.webp'],
    ['cafe-bike-rack', 'furniture/bike-rack.webp'],
    ['civic-notice', 'furniture/notice.webp'],
  ];
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      const draws = window.furnitureArtworkDraws = new Map();
      const prototype = CanvasRenderingContext2D.prototype;
      const { drawImage } = prototype;
      prototype.drawImage = function (image, ...args) {
        if (args.length === 4 && image instanceof HTMLImageElement && this.canvas === document.querySelector('canvas')) {
          const key = new URL(image.src).pathname.split('/').slice(-2).join('/');
          draws.set(key, { width: args[2], height: args[3], ratio: image.naturalHeight / image.naturalWidth });
        }
        return drawImage.call(this, image, ...args);
      };
    });
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    for (const [id, asset] of furniture) {
      const expected = await page.evaluate(id => {
        const prop = W.objects.find(object => object.id === id);
        const spec = CityArt1501.specFor(prop, W);
        Object.assign(p, { x: prop.x - 1.1, y: prop.y - 1.1 });
        Object.assign(cam, W.project(p.x, p.y));
        window.furnitureArtworkDraws.clear();
        return { width: spec.width * zoom, footprint: W.TILE * (prop.w + prop.h), scale: zoom, blocksWalk: W.blocksWalk(prop) };
      }, id);
      assert.equal(expected.blocksWalk, false, id);
      assert.ok(expected.width <= (expected.footprint + 4) * expected.scale, id);
      await page.waitForFunction(({ asset, width }) => {
        const draw = window.furnitureArtworkDraws.get(asset);
        return draw && Math.abs(draw.width - width) < 1e-6 &&
          Math.abs(draw.height / draw.width - draw.ratio) < 1e-6;
      }, { asset, width: expected.width });
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function checkRegionSoak(browser, cycles) {
  const page = await browser.newPage({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('**/*', route => serve(route, false));
    await page.goto(origin + entry);
    await page.waitForFunction(() => CityArt1501.perfStatus().paintCount > 0);
    const client = await page.context().newCDPSession(page);
    const expand = page.getByRole('button', { name: 'Büyük haritayı aç' });
    const dialog = page.getByRole('dialog', { name: 'Şehir haritası' });
    const locations = [[17, 19], [24, 24], [38, 35], [58, 54]];
    const samples = [], started = performance.now();
    const visit = (x, y) => page.evaluate(async ({ x, y }) => {
      Object.assign(p, { x, y });
      Object.assign(cam, W.project(x, y));
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
    }, { x, y });
    const cross = async target => {
      await page.waitForFunction(() => performance.now() >= CityRegions1601.arrivalAt + 910);
      await page.evaluate(() => {
        const gate = W.gates[0];
        Object.assign(p, { x: gate.x + gate.w / 2, y: gate.y + gate.h / 2 });
        keys.add('right');
      });
      try {
        await page.waitForFunction(scene => W.sceneId === scene, target);
      } finally {
        await page.evaluate(() => keys.clear());
      }
    };

    for (let cycle = 1; cycle <= cycles; cycle++) {
      await cross('forest');
      await visit(19, 12.5);
      await expand.tap();
      await dialog.getByRole('button', { name: 'Kapat' }).tap();
      await cross('city');
      await visit(...locations[(cycle - 1) % locations.length]);
      await expand.tap();
      await dialog.getByRole('button', { name: 'Gölet', exact: true }).tap();
      await dialog.getByRole('button', { name: 'Kapat' }).tap();

      if (cycle % 4 === 0 || cycle === cycles) {
        await page.waitForFunction(() => {
          const assets = CityArt1501.releaseStatus();
          return assets.loading + assets.queued === 0;
        });
        await client.send('HeapProfiler.collectGarbage');
        const heap = await client.send('Runtime.getHeapUsage');
        const dom = await client.send('Memory.getDOMCounters');
        const renderer = await page.evaluate(() => ({
          ...CityArt1501.optimizationStatus(), assets: CityArt1501.releaseStatus()
        }));
        const pageNodes = await page.evaluate(() => {
          const walker = document.createTreeWalker(document, NodeFilter.SHOW_ALL);
          let count = 1;
          while (walker.nextNode()) count++;
          return count;
        });
        assert.ok(renderer.groundProfiles <= renderer.groundCacheLimit);
        samples.push({ cycle, heap, dom, pageNodes, renderer });
      }
    }
    assert.deepEqual(errors, []);
    return {
      browser: browser.version(), viewport: page.viewportSize(), cycles,
      crossings: cycles * 2, mapOpens: cycles * 2,
      durationSeconds: Math.round((performance.now() - started) / 1000), samples
    };
  } finally {
    await page.close();
  }
}

async function main() {
  await fs.mkdir(out, { recursive: true });
  const executablePath = process.env.CITY_CHROMIUM_PATH;
  const useGpu = process.env.CITY_BROWSER_GPU === '1';
  const browser = await chromium.launch({ headless: true, executablePath, args: useGpu ? ['--enable-gpu'] : [] });
  try {
    const profileRepeats = Number(process.env.CITY_BROWSER_PROFILE_REPEATS || 0);
    if (profileRepeats) {
      assert.ok(Number.isSafeInteger(profileRepeats) && profileRepeats > 0, 'expected a positive profile repeat count');
      let hardware = null;
      if (useGpu) {
        const cdp = await browser.newBrowserCDPSession();
        try {
          const { gpu } = await cdp.send('SystemInfo.getInfo');
          hardware = {
            renderer: gpu.auxAttributes?.glRenderer,
            canvas: gpu.featureStatus?.['2d_canvas'],
            compositor: gpu.featureStatus?.gpu_compositing,
            raster: gpu.featureStatus?.rasterization
          };
          assert.equal(hardware.canvas, 'enabled', 'hardware Canvas 2D is required for this profile');
          assert.equal(hardware.compositor, 'enabled', 'hardware compositing is required for this profile');
        } finally {
          await cdp.detach();
        }
      }
      const data = await compareCityProfiles(browser, profileRepeats,
        process.env.CITY_BROWSER_TRACE === '1', process.env.CITY_BROWSER_PROFILE_MOVING === '1');
      if (hardware) data.hardware = hardware;
      await fs.writeFile(path.join(out, 'performance-comparison.json'), JSON.stringify(data, null, 2));
      console.log(JSON.stringify(data.samples.map(({ revision, repeat, viewport, frames, engine }) => ({
        revision, repeat, viewport, drawnFps: frames.drawnFps, p95IntervalMs: frames.p95IntervalMs, workMs: engine.workMs
      })), null, 2));
      return;
    }
    const soakCycles = Number(process.env.CITY_BROWSER_SOAK_CYCLES || 0);
    if (soakCycles) {
      assert.ok(Number.isSafeInteger(soakCycles) && soakCycles > 0, 'expected a positive soak cycle count');
      const data = await checkRegionSoak(browser, soakCycles);
      await fs.writeFile(path.join(out, 'soak-measurements.json'), JSON.stringify(data, null, 2));
      console.log(JSON.stringify(data.samples.map(({ cycle, heap, dom, renderer }) => ({
        cycle, jsHeapMiB: (heap.usedSize / 1048576).toFixed(2), nodes: dom.nodes,
        listeners: dom.jsEventListeners, groundProfiles: renderer.groundProfiles, assets: renderer.assets.ready
      })), null, 2));
      return;
    }
    const reports = [];
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const { report: reference } = await run(browser, viewport, 'baseline', true);
      const { report: candidate, sceneMasks } = await run(browser, viewport, 'candidate', false);
      assert.notEqual(candidate.release, reference.release, 'expected different engine releases');
      const ratios = await compareImages(browser, viewport.width, sceneMasks);
      reports.push({ reference, candidate, ...ratios });
      // Preserve the full-frame budget outside the redesigned plaza, grass surfaces, lamp sprites and pond.
      assert.ok(ratios.changedOtherPixelRatio < .03, 'Unexpected visual difference outside planned art changes: ' + ratios.changedOtherPixelRatio);
    }
    await checkAccountAvatar(browser);
    await checkCityActivities(browser);
    await checkMobileControls(browser);
    await checkCityPlayerJourney(browser);
    await checkSettingsPanel(browser);
    await checkDeveloperDiagnostics(browser);
    await checkMobileQualityCeiling(browser);
    await checkMarketEntry(browser);
    await checkMiniMap(browser);
    await checkBuildingEntrances(browser);
    await checkClassicFrontage(browser);
    await checkFacadeDimensionRecovery(browser);
    await checkMapEdges(browser);
    await checkViewportZoomMatrix(browser);
    await checkPlazaActivity(browser, { width: 1080, height: 760 });
    await checkPlazaActivity(browser, { width: 390, height: 844 }, true);
    await checkMarketFacades(browser);
    await checkCafeSeating(browser, { width: 1080, height: 760 });
    await checkCafeSeating(browser, { width: 390, height: 844 }, true);
    await checkMarketCafeCycle(browser);
    await checkLightingWeatherMatrix(browser);
    await checkGrassWindQuality(browser, { width: 1080, height: 760 });
    await checkGrassWindQuality(browser, { width: 390, height: 844 }, true);
    await checkTreeContactShadows(browser, { width: 1080, height: 760 });
    await checkTreeContactShadows(browser, { width: 390, height: 844 });
    await checkDirectionalBenches(browser, { width: 1080, height: 760 });
    await checkDirectionalBenches(browser, { width: 390, height: 844 }, true);
    await checkFurnitureArtwork(browser, { width: 1080, height: 760 });
    await checkFurnitureArtwork(browser, { width: 390, height: 844 });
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
