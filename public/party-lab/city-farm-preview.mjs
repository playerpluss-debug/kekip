import * as T from '/vendor/three/0.170.0/build/three.module.js';
import { workshop } from './city-farm-tools.mjs?v=3';
const frames = new Map();
let renderer, release;
export function preview(key, tier) {
  const id = key + tier;
  if (frames.has(id)) return frames.get(id);
  renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(330, 215, false);
  clearTimeout(release);
  release = setTimeout(() => {
    renderer.dispose();
    renderer.forceContextLoss();
    renderer = null;
  }, 30000);
  const kit = workshop(T),
    model = kit.build(key, tier),
    scene = new T.Scene();
  const camera = new T.OrthographicCamera(-0.77, 0.77, 0.5, -0.5, 0.01, 10);
  model.rotation.set(0.22, -0.97, key === 'farm_hoe' ? -0.89 : 0.08);
  const box = new T.Box3().setFromObject(model),
    dim = box.getSize(new T.Vector3());
  model.position.sub(box.getCenter(new T.Vector3()));
  const light = new T.DirectionalLight(0xfff0d7, 3);
  light.position.set(-1, 4, 3);
  scene.add(model, light, new T.HemisphereLight(0xffffff, 0xb08cd6, 2));
  camera.position.z = 4;
  camera.zoom = Math.min(1.38 / dim.x, 0.85 / dim.y);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  frames.set(id, renderer.domElement.toDataURL());
  kit.dispose();
  return frames.get(id);
}
