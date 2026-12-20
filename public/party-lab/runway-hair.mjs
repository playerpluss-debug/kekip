import { measureHead } from './avatar-head-measurements.mjs?v=2';
import { hairstyles } from './runway.mjs';
export const foundation = (id) => hairstyles[id]?.base || id;
export const tone = (id, color) => (color === 'original' ? hairstyles[id]?.dye || color : color);
// Work in the fitted shell's coordinates. The contact band at the temples,
// ear line and nape is fixed. Only crown volume and free ends can move.
export function sculpt(T, model, group, id) {
  const spec = hairstyles[id];
  if (!spec) return;
  const m = measureHead(T, model, spec.character),
    r = m.rise,
    v = new T.Vector3();
  group.updateWorldMatrix(true, true);
  const inv = m.shell.matrixWorld.clone().invert(),
    seen = new Set();
  const ease = T.MathUtils.smoothstep;
  group.traverse((o) => {
    if (!o.isMesh || seen.has(o.geometry)) return;
    seen.add(o.geometry);
    const toShell = inv.clone().multiply(o.matrixWorld),
      back = toShell.clone().invert();
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(toShell);
      const x = (v.x - m.center.x) / r,
        y = (v.y - m.middle.y) / r,
        z = (v.z - m.center.z) / r;
      const crown = ease(y, 0.72, 1.22),
        tip = ease(-y, 0.53, 1.65),
        front = ease(z, -0.45, 0.85);
      let dx = 0,
        dy = 0,
        dz = 0;
      switch (spec.cut) {
        case 'nocturne': {
          const n=spec.design;
          const wave=Math.sin(y*6+z*2), ridge=Math.exp(-6*x*x);
          const tilt=[-.23,.17,-.09,.28,.04,-.16][Math.floor(n/5)];
          dx=crown*(tilt+x*[.14,-.09,.03,.09,-.04][n%5]);
          dy=crown*[.12+.22*x,.33*(1-ridge),.12+.1*Math.cos(10*x+3*z),
                    .18+.18*front,.08+.31*ridge][n%5];
          dz=crown*(tilt*.85+.09*Math.sin(5*x+n));
          dx+=tip*[.14*wave,-.21,.27,.07*x,.16*Math.cos(y*3)][n%5];
          dy+=Math.max(0,-y-.53)*[.21,.08,.46,.16,.29][n%5]+tip*tilt*x;
          dz+=tip*(.11*wave+tilt*.56);
          break;
        }
        case 'angle':
          dx = 0.17 * crown;
          dy = crown * (0.14 + 0.13 * x) + tip * (0.43 + 0.31 * x);
          break;
        case 'wave':
          dy = crown * (0.12 + 0.075 * Math.sin(12 * x + z * 4));
          dx = tip * 0.105 * Math.sin(8 * y + z);
          dz = tip * 0.058 * Math.cos(7 * y);
          break;
        case 'lift':
          dy = crown * (0.15 + 0.19 * front);
          dx = x * crown * 0.09;
          break;
        case 'ridge':
          dy = crown * (0.06 + 0.34 * Math.exp(-x * x * 7));
          dz = 0.06 * crown;
          break;
        case 'back':
          dz = -0.21 * crown;
          dy = 0.14 * crown;
          break;
        case 'wind':
          dx = -0.19 * crown + tip * 0.28;
          dy = 0.13 * crown + tip * 0.22;
          dz = -tip * 0.19;
          break;
        case 'lob':
          dy = 0.08 * crown + Math.max(0, -y - 0.53) * 0.48;
          dx = 0.07 * x * tip;
          break;
      }
      if (!dx && !dy && !dz) continue;
      v.x += r * dx;
      v.y += r * dy;
      v.z += r * dz;
      v.applyMatrix4(back);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true;
    if(spec.design!=null)o.geometry.computeVertexNormals();
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundingSphere();
  });
}
