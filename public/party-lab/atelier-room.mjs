import {buildSalon,salons} from './salons.mjs';
import './atelier-home.js';
import {buildDistrict} from './districts.mjs';
export const { themes, catalog } = globalThis.AtelierHome;
export const roomAnchors = {};
export function furnish({ premium, box, cylinder, sphere, T, mat }) {
  for (const [id, name, key, category] of catalog) {
    const kind = id.split('-')[1],
      [, frame, cloth, gilt, accent] = themes[key];
    const cyber = key === 'signal',
      forest = key === 'fable',
      oak = key === 'cedar',
      deco = key === 'ivory';
    const r = cyber ? 0.018 : forest ? 0.13 : oak ? 0.048 : 0.075,
      glow = cyber ? gilt : 0;
    const spec=globalThis.AtelierHome.models[id];
    if(spec){
      if(['sofa','chair','bench','stool'].includes(spec.kind))
        roomAnchors[id]={mode:'sit',x:spec.kind==='sofa'?-.31:0,y:.62,z:.12,facing:0,approach:[0,.87]};
      if(spec.kind==='bed')roomAnchors[id]={mode:'lie',x:0,y:.96,z:.67,facing:0,approach:[1.22,.35]};
    }
    premium(
      id,
      name,
      category,
      (g) => {
        const B = (w, h, d, x, y, z, c = frame, radius = r, em = 0) => box(g, w, h, d, x, y, z, c, radius, em);
        const C = (a, b, h, x, y, z, c = frame, e = 0) => cylinder(g, a, b, h, x, y, z, c, e);
        const S = (a, x, y, z, c = cloth, sx = 1, sy = 1, sz = 1, e = 0) => sphere(g, a, x, y, z, c, sx, sy, sz, e);
        if(spec)return buildDistrict({T,g,B,C,S,mat,...spec,frame,cloth,gilt,accent});
        if(salons.includes(key)) return buildSalon({T,g,B,C,S,id,key,kind,roomAnchors,frame,cloth,gilt,accent});
        function feet(w, d, h) {
          if (cyber) {
            B(w - 0.16, h, d - 0.15, 0, h / 2, 0);
            B(w - 0.14, 0.024, d - 0.12, 0, 0.06, 0, gilt, 0.01, glow);
            return;
          }
          for (const x of [-1, 1])
            for (const z of [-1, 1]) {
              C(
                0.065,
                oak ? 0.047 : 0.035,
                h,
                x * (w / 2 - 0.1),
                h / 2,
                z * (d / 2 - 0.1),
                deco ? gilt : frame,
              ).rotation.z = oak ? -x * 0.09 : 0;
              if (forest) S(0.076, x * (w / 2 - 0.1), 0.07, z * (d / 2 - 0.1), accent);
            }
        }
        function motif(x, y, z, s) {
          if (deco)
            for (let i = -2; i <= 2; i++)
              B(0.039 * s, (0.36 - Math.abs(i) * 0.076) * s, 0.021, x + i * 0.061 * s, y, z, gilt).rotation.z =
                -i * 0.15;
          if (cyber)
            for (let i = -1; i < 2; i++)
              B(0.067 * s, 0.24 * s, 0.018, x + i * 0.106 * s, y, z, i ? gilt : accent, 0.008, glow).rotation.z = -0.42;
          if (oak)
            for (let i = -1; i <= 1; i++)
              B(0.098 * s, 0.098 * s, 0.025, x + i * 0.144 * s, y, z, i ? cloth : accent).rotation.z = Math.PI / 4;
          if (forest)
            for (let i = 0; i < 5; i++) {
              const a = i * 1.257;
              S(0.09 * s, x + 0.09 * s * Math.sin(a), y + 0.09 * s * Math.cos(a), z, gilt, 0.58, 1, 0.22).rotation.z =
                -a;
            }
        }
        function cabinet(w, h, d, n) {
          feet(w, d, 0.16);
          B(w, h, d, 0, h / 2 + 0.15, 0);
          for (let i = 0; i < n; i++) {
            const x = w * ((i + 0.5) / n - 0.5);
            B(w / n - 0.039, h - 0.05, 0.07, x, 0.15 + h / 2, d / 2, cloth);
            B(0.16, 0.03, 0.03, x, 0.15 + h * 0.68, d / 2 + 0.048, gilt, 0.012, glow);
          }
          B(w + 0.045, 0.065, d + 0.055, 0, h + 0.17, 0, frame);
        }
        switch (kind) {
          case 'sofa':
          case 'chair': {
            const wide = kind === 'sofa',
              w = wide ? 1.98 : 0.68;
            feet(w, 0.73, 0.38);
            B(w, 0.16, 0.8, 0, 0.39, 0);
            B(w - 0.04, 0.16, 0.76, 0, 0.54, 0.012, cloth);
            B(w, 0.64, 0.14, 0, 0.825, -0.335, frame);
            const n = wide ? (deco ? 7 : 3) : 1;
            for (let i = 0; i < n; i++)
              B(
                (w - 0.07) / n,
                0.59 + (forest ? 0.18 * Math.sin(((i + 0.5) * Math.PI) / n) : 0),
                0.19,
                (w - 0.07) * ((i + 0.5) / n - 0.5),
                0.867,
                -0.245,
                cloth,
              ).rotation.x = -0.09;
            if (wide)
              for (const s of [-1, 1]) {
                B(0.16, 0.47, 0.82, s * 0.94, 0.61, 0, frame);
                B(0.35, 0.35, 0.16, s * 0.65, 0.82, -0.03, accent, 0.08).rotation.z = -s * 0.2;
                motif(s * 0.65, 0.82, 0.061, 0.67);
              }
            else motif(0, 0.92, -0.135, 0.85);
            roomAnchors[id] = { mode: 'sit', x: wide ? -0.31 : 0, y: 0.62, z: 0.12, facing: 0, approach: [0, 0.87] };
            break;
          }
          case 'table':
            if (forest || deco) {
              C(0.18, 0.41, 0.75, 0, 0.38, 0);
              C(0.76, 0.76, 0.09, 0, 0.79, 0, cloth);
              C(0.75, 0.75, 0.027, 0, 0.733, 0, gilt);
            } else {
              feet(1.6, 0.94, 0.76);
              B(1.72, 0.11, 1, 0, 0.79, 0);
              B(1.74, 0.022, 1.01, 0, 0.756, 0, gilt, 0.01, glow);
            }
            for (const x of [-0.4, 0.4]) {
              C(0.155, 0.155, 0.027, x, 0.862, 0, gilt);
              C(0.138, 0.14, 0.026, x, 0.877, 0, cloth);
            }
            break;
          case 'bed':
            feet(1.66, 2.44, 0.34);
            B(1.7, 0.24, 2.5, 0, 0.39, 0);
            B(1.74, 1.18, 0.16, 0, 0.76, -1.18);
            B(1.58, 0.28, 2.27, 0, 0.64, 0, cloth, 0.12);
            B(1.67, 0.16, 1.51, 0, 0.83, 0.38, accent, 0.078);
            B(1.69, 0.09, 0.28, 0, 0.9, 0.92, cloth);
            for (const x of [-0.39, 0.39]) B(0.72, 0.19, 0.41, x, 0.85, -0.77, cloth, 0.095);
            motif(0, 1.158, -1.085, 1);
            roomAnchors[id] = { mode: 'lie', x: 0, y: 0.96, z: 0.67, facing: 0, approach: [1.22, 0.35] };
            break;
          case 'closet':
            cabinet(1.39, 1.91, 0.64, 2);
            for (const x of [-0.35, 0.35]) {
              B(0.53, 0.7, 0.023, x, 0.74, 0.365, frame);
              motif(x, 0.74, 0.385, 1.22);
            }
            break;
          case 'books':
            for (const x of [-0.62, 0.62]) B(0.092, 1.98, 0.42, x, 1, 0);
            for (let j = 0; j < 5; j++) {
              const y = 0.14 + j * 0.45;
              B(1.31, 0.08, 0.42, 0, y, 0);
              if (j < 4)
                for (let i = 0; i < 5; i++) {
                  const h = 0.24 + 0.05 * ((j + i) % 3);
                  B(
                    0.105,
                    h,
                    0.27,
                    (j % 2 ? 1 : -1) * (0.5 - 0.111 * i),
                    y + 0.04 + h / 2,
                    0.03,
                    [accent, cloth, gilt][(i + j) % 3],
                    0.01,
                  );
                }
            }
            motif(0, 1.985, 0.11, 0.88);
            break;
          case 'tv':
            cabinet(1.82, 0.39, 0.5, 3);
            B(0.15, 0.26, 0.1, 0, 0.67, 0);
            B(1.56, 0.91, 0.094, 0, 1.2, 0, 0x181426);
            B(1.48, 0.82, 0.018, 0, 1.2, 0.052, 0x322e53, 0.018, 0x251933);
            S(0.18, 0.25, 1.31, 0.065, gilt, 1, 1, 0.055, gilt);
            for (let i = 0; i < 3; i++)
              S(0.33, (i - 1) * 0.39, 0.97, 0.074 + i * 0.009, i === 1 ? accent : frame, 1.05, 0.47, 0.035);
            break;
          case 'rug':
            for (let i = 0; i < 4; i++) {
              const a = 1.16 - i * 0.083,
                c = [frame, gilt, frame, accent][i];
              if (forest || deco) C(a, a, 0.012, 0, 0.011 + i * 0.009, 0, c).scale.z = forest ? 1 : 0.71;
              else B(a * 2, 0.012, a * 1.4, 0, 0.011 + i * 0.009, 0, c);
            }
            for (let i = -2; i <= 2; i++)
              B(0.18, 0.009, 0.18, i * 0.295, 0.05, 0, i % 2 ? cloth : gilt).rotation.y = Math.PI / 4;
            break;
          case 'light': {
            C(0.24, 0.28, 0.086, 0, 0.05, 0);
            C(0.032, 0.05, 1.52, 0, 0.82, 0, gilt);
            if (forest)
              for (const s of [-1, 0, 1]) S(0.18, s * 0.17, 1.46 - s * s * 0.12, 0, cloth, 0.77, 1.25, 0.77, gilt);
            else C(cyber ? 0.16 : 0.22, cyber ? 0.16 : 0.37, 0.42, 0, 1.49, 0, cloth, gilt);
            C(0.15, 0.17, 0.04, 0, 1.72, 0, gilt);
            const light = new T.PointLight(gilt, 1.1, 3);
            light.position.y = 1.25;
            light.visible = false;
            g.add(light);
            break;
          }
          case 'plant':
            C(0.26, 0.18, 0.39, 0, 0.21, 0, frame);
            C(0.272, 0.27, 0.047, 0, 0.39, 0, gilt, glow);
            for (let i = 0; i < 9; i++) {
              const a = i * 2.4;
              const leaf = S(
                0.12,
                0.18 * Math.sin(a),
                0.58 + (i % 3) * 0.074,
                0.18 * Math.cos(a),
                cyber ? (i % 2 ? gilt : accent) : i % 2 ? 0x438772 : 0x86ab62,
                0.74,
                2.53,
                0.39,
              );
              leaf.rotation.set(0.7 * Math.cos(a), 0, -0.7 * Math.sin(a));
            }
            break;
          case 'art':
            B(1.45, 1, 0.08, 0, 1.65, 0, gilt);
            B(1.35, 0.9, 0.036, 0, 1.65, 0.05, frame);
            motif(0, 1.65, 0.09, 2.25);
            break;
          case 'kitchen':
            cabinet(2.14, 0.75, 0.76, 3);
            B(2.23, 0.09, 0.86, 0, 0.99, 0, cloth);
            B(2.2, 0.29, 0.07, 0, 1.12, -0.38);
            B(0.68, 0.02, 0.47, -0.46, 1.04, 0, frame);
            C(0.03, 0.03, 0.31, -0.47, 1.18, -0.26, gilt);
            B(0.055, 0.05, 0.21, -0.47, 1.32, -0.17, gilt);
            for (const z of [-0.17, 0.17])
              for (const x of [0.35, 0.72]) {
                C(0.144, 0.144, 0.025, x, 1.047, z, frame);
                C(0.105, 0.105, 0.02, x, 1.055, z, accent);
              }
            break;
          case 'curtain':
            B(1.88, 0.058, 0.076, 0, 2.41, 0, gilt);
            for (const s of [-1, 1]) {
              S(0.077, s * 0.96, 2.41, 0, gilt);
              for (let j = 0; j < 6; j++)
                B(0.139, 2.19, 0.1, s * (0.27 + j * 0.105), 1.28, 0.05 * (j % 2), j % 2 ? cloth : accent);
              B(0.69, 0.09, 0.176, s * 0.536, 1.07, 0.023, gilt);
            }
            break;
          case 'clock':
            B(0.65, 1.33, 0.23, 0, 1.42, 0);
            S(0.284, 0, 1.72, 0.127, cloth, 1, 1, 0.13);
            B(0.025, 0.2, 0.02, 0, 1.81, 0.17);
            B(0.14, 0.022, 0.02, 0.065, 1.72, 0.17);
            B(0.034, 0.44, 0.034, 0, 1.21, 0.14, gilt);
            S(0.12, 0, 1, 0.14, gilt, 1, 1, 0.4);
            break;
          case 'side':
            cabinet(0.68, 0.48, 0.54, 1);
            C(0.076, 0.115, 0.22, 0, 0.79, 0, accent);
            S(0.084, 0, 0.93, 0, gilt);
            break;
          case 'fridge':
            B(0.9, 1.86, 0.79, 0, 0.94, 0);
            for (const [h, y] of [
              [1.1, 0.59],
              [0.64, 1.51],
            ]) {
              B(0.855, h, 0.13, 0, y, 0.419, cloth);
              B(0.05, 0.29, 0.053, -0.32, y, 0.5, gilt);
            }
            motif(0.09, 1.54, 0.5, 0.9);
        }
      },
      key,
    );
  }
}
