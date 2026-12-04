/* Paste this file into the browser console while KEKIP CITY is open. */
(async function profileCity() {
  const city = window.CityArt1501;
  if (!city?.perfStatus || !city?.releaseStatus) {
    throw new Error('Open KEKIP CITY and wait for the city engine to load.');
  }
  if (document.hidden) throw new Error('Keep the city tab visible during sampling.');

  const navigation = performance.getEntriesByType('navigation')[0];
  const heapBytes = () => performance.memory?.usedJSHeapSize ?? null;
  const startHeapBytes = heapBytes();
  const sampleMs = 5000;
  const intervals = [];
  let firstPaintCount;

  await new Promise((resolve, reject) => {
    let start;
    let previous;
    let frame;
    function cleanup() {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    function onVisibilityChange() {
      if (!document.hidden) return;
      cleanup();
      reject(new Error('The city tab became hidden. Repeat the sample in the foreground.'));
    }
    function sample(now) {
      if (start == null) {
        start = now;
        firstPaintCount = city.perfStatus().paintCount;
      }
      if (previous != null) intervals.push(now - previous);
      previous = now;
      if (now - start < sampleMs) {
        frame = requestAnimationFrame(sample);
      } else {
        cleanup();
        resolve();
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    frame = requestAnimationFrame(sample);
  });

  const round = value => Number(value.toFixed(2));
  const elapsed = intervals.reduce((sum, value) => sum + value, 0);
  intervals.sort((a, b) => a - b);
  const percentile = p => round(intervals[Math.ceil(p * intervals.length) - 1]);
  const engine = city.perfStatus();
  const release = city.releaseStatus();
  const drawn = Number.isFinite(firstPaintCount) && Number.isFinite(engine.paintCount)
    ? engine.paintCount - firstPaintCount : null;
  const endHeapBytes = heapBytes();
  console.log(JSON.stringify({
    release: release.version,
    renderer: document.querySelector('script[src*="city-art-1501"]')?.getAttribute('src') ?? null,
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    navigation: navigation ? {
      responseStartMs: round(navigation.responseStart),
      domContentLoadedMs: navigation.domContentLoadedEventEnd ? round(navigation.domContentLoadedEventEnd) : null,
      loadMs: navigation.loadEventEnd ? round(navigation.loadEventEnd) : null,
      documentTransferBytes: navigation.transferSize
    } : null,
    heap: { startBytes: startHeapBytes, endBytes: endHeapBytes },
    frames: {
      count: intervals.length,
      drawn,
      drawnFps: drawn == null ? null : round(1000 * drawn / elapsed),
      sampleMs: round(elapsed),
      fps: round(1000 * intervals.length / elapsed),
      meanIntervalMs: round(elapsed / intervals.length),
      p50IntervalMs: percentile(.5),
      p95IntervalMs: percentile(.95),
      maxIntervalMs: intervals.at(-1)
    },
    engine: {
      quality: engine.mode,
      workMs: engine.workMs,
      intervalMs: engine.intervalMs,
      assets: release
    }
  }, null, 2));
})();
