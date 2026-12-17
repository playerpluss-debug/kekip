import * as T from './first-light/three-170.mjs';
import { loadGeceCityActor } from './party-lab/gece-city-v79.mjs?v=168';
import { loadGeceFaceCorePreview } from './party-lab/gece-face-core-city.mjs?v=505';
import { loadGolgeCityActor } from './party-lab/golge-city-glb.mjs?v=7';
import { mountCityHair } from './party-lab/city-hair-selection.mjs?v=9';
import { idlePose } from './party-lab/avatar30-motion.mjs';

export async function mount(canvas, { lean, reduce }) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !lean,
    powerPreference: 'low-power',
  });
  const loader = new T.GLTFLoader(),
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 40);
  renderer.setPixelRatio(Math.min(devicePixelRatio, lean ? 1 : 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  scene.add(new T.HemisphereLight(0xede6ff, 0xbaa0bc, 1.38));
  for (const [color, intensity, x, y, z] of [
    [0xffebd9, 2.35, -3, 4, 5],
    [0xdbd6ff, 0.95, 4, 2, 3],
    [0xe9baff, 2, 2, 3, -4],
  ]) {
    const light = new T.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const actors = {},
    hair = [],
    controller = new AbortController();
  const options = { THREE: T, loader, signal: controller.signal };
  let frame,
    last = 0,
    angle = 0,
    start = 0,
    current,
    drag,
    dirty = true;
  function dispose() {
    controller.abort();
    cancelAnimationFrame(frame);
    hair.forEach((h) => h.dispose());
    Object.values(actors).forEach((actor) => actor.dispose());
    renderer.dispose();
  }
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) dispose();
    },
    { once: true },
  );
  function render(time) {
    const actor = actors[current],
      t = time / 1000;
    if (current === 'gece')
      actor.update({ action: 'idle', phase: t / 4.2, yaw: 0, faceTime: t, dt: 0.04, immediate: true });
    else {
      const pose = idlePose(t);
      actor.update({ pose, yaw: 0, faceTime: t, standingIdle: true, idlePose: pose });
    }
    const sweep = reduce ? 0 : Math.max(0, 1 - (time - start) / 550) ** 3 * 0.75;
    const a = angle + sweep,
      y = actor.modelHeight * 0.55;
    camera.position.set(Math.sin(a) * 6, y + 0.56, Math.cos(a) * 6);
    camera.lookAt(0, y, 0);
    renderer.render(scene, camera);
  }
  function resize() {
    const w = Math.max(canvas.clientWidth, 1),
      h = Math.max(canvas.clientHeight, 1);
    renderer.setSize(w, h, false);
    const half = Math.max(1.18, (0.65 * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  function choose(ch) {
    current = ch;
    start = performance.now();
    angle = 0;
    dirty = true;
    for (const [name, actor] of Object.entries(actors)) actor.avatar.visible = name === ch;
  }
  function rotate(step) {
    angle += (step * Math.PI) / 6;
    dirty = true;
  }
  function loop(now) {
    if (!document.hidden && (dirty || (!reduce && now - last > 1000 / (lean ? 18 : 30)))) {
      render(reduce ? 0 : now);
      last = now;
      dirty = false;
    }
    frame = requestAnimationFrame(loop);
  }
  try {
    const timeout = setTimeout(() => controller.abort(), 60000);
    try {
      actors.gece = await loadGeceCityActor({ ...options, commonFaceBody: true });
      actors.gece = await loadGeceFaceCorePreview({ ...options, actor: actors.gece, natural: true });
      if (!actors.gece.faceCoreActive) throw Error('Gece');
      actors.golge = await loadGolgeCityActor(options);
      for (const [character, style] of [
        ['gece', 'bunsNatural'],
        ['golge', 'naturalLayers'],
      ]) {
        const control = await mountCityHair({
          ...options,
          character,
          actor: actors[character],
          look: { style, color: 'original', fit: [1, 1, 1, 0, 0] },
        });
        if (!control) throw Error('Saç yüklenemedi.');
        hair.push(control);
      }
    } finally {
      clearTimeout(timeout);
    }
    scene.add(actors.gece.avatar, actors.golge.avatar);
    resize();
    // Compile both materials before revealing the selector.
    for (const ch of ['golge', 'gece']) {
      choose(ch);
      render(performance.now());
    }
    new ResizeObserver(resize).observe(canvas);
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      drag = e.clientX;
    };
    canvas.onlostpointercapture = () => {
      drag = null;
    };
    canvas.onpointermove = (e) => {
      if (drag == null) return;
      angle -= ((e.clientX - drag) * Math.PI * 2) / canvas.clientWidth;
      drag = e.clientX;
      dirty = true;
    };
    canvas.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) rotate(e.key === 'ArrowRight' ? 1 : -1);
    };
    frame = requestAnimationFrame(loop);
    return { choose, rotate };
  } catch (error) {
    dispose();
    throw error;
  }
}
