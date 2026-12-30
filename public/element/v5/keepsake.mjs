import { locks } from "./locks.mjs";
import { atelier } from "./atelier.mjs";
import { doublet } from "./duo.mjs";
import { coat } from "./regalia.mjs";
import { mantle } from "./craft.mjs";
import { breeze } from "./wind.mjs";
import * as T from "three";
// A silk knot with two forked tails. Integrate independent damped strands
// in chest space. The collar itself never follows a delayed head transform.
export function keepsake(root, i, low) {
  const chest = root.getObjectByName("chest");
  if (!chest) return null;
  const outfit = atelier(root, i, low);
  const curls = locks(root, i, low);
  const group = new T.Group();
  group.name = "Kopuk Halat • Hatıra bağı";
  group.position.set(0, 0.103, 0);
  chest.add(group);
  const silk = new T.MeshStandardMaterial({
    color: i ? 0x228d9b : 0xad3445,
    roughness: 0.62,
    side: T.DoubleSide,
  });
  const thread = new T.MeshStandardMaterial({
    color: 0xffcc76,
    roughness: 0.39,
    metalness: 0.28,
  });
  const loop = new T.Mesh(new T.TorusGeometry(0.119, 0.034, 8, 28), silk);
  loop.rotation.x = Math.PI * 0.5;
  loop.scale.y = 0.92;
  group.add(loop);
  const knot = new T.Mesh(
    new T.TorusKnotGeometry(0.031, 0.012, 48, 6, 2, 3),
    thread,
  );
  knot.position.set(0.026, -0.024, 0.133);
  group.add(knot);
  const tailor = coat(group, i, low);
  doublet(group, i, thread);
  const cape = mantle(group, i, silk, thread);
  const strands = [-1, 1].map((side) => {
    const n = low ? 7 : 12;
    const geo = new T.PlaneGeometry(1, 1, 2, n);
    const col = [];
    for (let j = 0; j <= n; j++)
      for (let l = 0; l < 3; l++) {
        const trim = j === n - 1 || l === 0;
        col.push(1, trim ? 0.83 : 1, trim ? 0.49 : 1);
      }
    geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    const mat = silk.clone();
    mat.vertexColors = true;
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { side, n, geo };
  });
  group.visible = false;
  let sway = 0,
    v = 0,
    last = -1;
  const hair = [];
  root.traverse((m) => {
    if (
      !m.isMesh ||
      ![
        "Gece_Cift_Topuz_Dogal",
        "Alpha_Textured_Hair_Cards",
        "Soft_Nape_Hair_Cards",
      ].includes(m.name)
    )
      return;
    const g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const height = max.y - min.y;
    if (height <= 0) return;
    const materials = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of materials) {
      if (!mat?.isMeshStandardMaterial || hair.some((h) => h.mat === mat))
        continue;
      const prev = mat.onBeforeCompile,
        cache = mat.customProgramCacheKey;
      const movement = { value: new T.Vector3() };
      mat.customProgramCacheKey = () => cache.call(mat) + "-v6-fiber-" + m.name;
      mat.onBeforeCompile = function (shader, renderer) {
        prev.call(this, shader, renderer);
        shader.uniforms.fiber = movement;
        curls?.match(m, shader.uniforms.hairDyeEnabled);
        shader.fragmentShader =
          "varying vec3 weave;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
         float silkEdge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
         vec3 eyeDir=normalize(vViewPosition);
         float sheen=pow(max(0.,dot(reflect(-eyeDir,normal),normalize(vec3(-.4,.64,.61)))),7.);
         float fiberDetail=sin(weave.x*847.+weave.y*127.+sin(weave.z*63.)*3.);
         outgoingLight+=vec3(.14,.10,.085)*sheen*(.86+.14*fiberDetail);
         outgoingLight+=silkEdge*vec3(.24,.13,.086)*(.55+.45*normal.y);
         #include <opaque_fragment>`,
          );
        shader.vertexShader =
          "varying vec3 weave; uniform vec3 fiber;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
 weave=position;
 float strand=clamp((position.y-(${min.y.toFixed(6)}))/${height.toFixed(6)},0.,1.);
 float flex=${i ? "pow(1.-strand,2.)" : "smoothstep(.59,1.,strand)"};
 transformed.x+=fiber.x*flex;
 transformed.z+=fiber.y*flex*(.72+.28*sin(position.x*28.+fiber.z));`,
          );
      };
      mat.needsUpdate = true;
      hair.push({ mat, prev, cache, movement, height });
    }
  });
  function hide() {
    outfit.hide();
    curls?.hide();
    group.visible = false;
    last = -1;
    sway = v = 0;
    for (const h of hair) h.movement.value.set(0, 0, 0);
  }
  const hold = new T.Vector3(),
    offset = new T.Vector3(0, -1, -1);
  return {
    hide,
    touch(actor, weight) {
      if (weight > 0)
        actor.reach?.(
          knot.getWorldPosition(hold).addScaledVector(offset, 0.045),
          weight,
        );
    },
    update(a, p) {
      group.visible = true;
      const lift = outfit.update(a, p);
      tailor(a, p, lift);
      const age = a.age,
        boat = a.skiff,
        dt = last < 0 ? 0 : Math.min(12, Math.max(0, age - last));
      const drive = Math.max(
        -1,
        Math.min(
          1,
          (boat ? boat.wheel * 0.66 : p.vx * 0.085) +
            Math.sin(age * 0.053 + i) * 0.16 +
            (boat ? 0 : 0.46 * breeze(age / 60, p.x ?? 0, p.z ?? 0)),
        ),
      );
      if (last < 0 || age < last || age - last > 15) {
        v = 0;
        sway = drive;
      } else
        for (let j = 0; j < dt; j++) {
          v += (drive - sway) * 0.064 - v * 0.29;
          sway += v;
        }
      last = age;
      curls?.update(age, sway, lift);
      const hem = cape.attributes.position;
      for (let j = 0; j < hem.count; j++) {
        const u = Math.floor(j / 33) / 6,
          phase = j % 33;
        const k = (phase * Math.PI) / 16;
        hem.setY(
          j,
          -0.006 -
            u * (0.062 + 0.092 * Math.abs(Math.cos(k)) ** 4) +
            u *
              u *
              (0.009 * Math.sin(age * 0.115 + k * 3) +
                sway * 0.018 * Math.sin(k)),
        );
      }
      hem.needsUpdate = true;
      cape.computeVertexNormals();
      const speed = Math.min(1, boat?.sail || Math.hypot(p.vx, p.vz) / 7);
      for (const { movement, height } of hair)
        movement.value.set(
          height * sway * 0.032,
          height * (speed * 0.032 + lift * 0.03 + Math.sin(age * 0.13) * 0.009),
          age * 0.093,
        );
      for (const { side, n, geo } of strands) {
        const pos = geo.attributes.position;
        for (let j = 0; j <= n; j++) {
          const u = j / n,
            flutter = Math.sin(age * 0.14 - 5 * u + i + side);
          for (let l = 0; l < 3; l++) {
            const edge = l - 1;
            const x =
              side * (0.04 + 0.083 * u) +
              edge * 0.042 +
              sway * 0.105 * u * u +
              0.015 * u * flutter;
            const y =
              -u * (side === 1 ? 0.365 : 0.296) +
              u * u * (speed * 0.12 + lift * 0.064 + 0.027 * flutter) +
              (j === n && l === 1 ? 0.038 : 0);
            const z =
              -0.122 -
              u * (0.062 + 0.15 * speed + 0.036 * flutter) -
              u * edge * 0.018 * Math.sin(4 * u + age * 0.097);
            pos.setXYZ(j * 3 + l, x, y, z);
          }
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
      }
    },
    dispose() {
      outfit.dispose();
      curls?.dispose();
      hide();
      group.removeFromParent();
      group.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      for (const { mat, prev, cache } of hair) {
        mat.onBeforeCompile = prev;
        mat.customProgramCacheKey = cache;
        mat.needsUpdate = true;
      }
    },
  };
}
