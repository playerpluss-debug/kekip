import * as T from "three";
import { at, bells } from "./winch.mjs";

// The carrying interaction has no fixed location. Show one instruction per
// camera, anchored to the partner without painting a pad under their shoes.
export function rendezvous(a, P, i, local, touch) {
  if (
    a?.chapter !== 12 ||
    a.skiff ||
    a.gate ||
    a.carry >= 0 ||
    !a.dock.winch?.open ||
    a.dock.boarding ||
    a.dock.lit ||
    (a.dock.rescueAt && a.age - a.dock.rescueAt <= 60) ||
    P.some((p) => p.ride || p.floor !== "jetty" || at(p, bells))
  )
    return null;
  const p = P[i],
    q = P[1 - i],
    hot = a.fire === i;
  const ready = Math.hypot(q.x - p.x, q.z - p.z) < 2.2;
  const key = touch ? "Etkileşim" : local == null && i === 1 ? "L" : "F";
  return {
    partner: true,
    x: q.x,
    y: q.y + 0.24,
    z: q.z,
    ready,
    hot,
    r: 1,
    charge: 0,
    name: (i ? "Gece" : "Gölge") + " ile buluş",
    action: key + " tut · " + (hot ? "Omzuna al" : "Omzuna çık"),
  };
}

// Calculate yaw in the actor's local frame. Preserve scripted close-ups.
export function attention(a, P, i) {
  const p = P[i],
    q = P[1 - i];
  if (
    a?.chapter !== 12 ||
    a.skiff ||
    a.age < 90 ||
    !p.floor ||
    p.ride ||
    q.ride ||
    p.crank ||
    Math.hypot(p.vx || 0, p.vz || 0) > 0.25 ||
    a.dock.winch?.active & (1 << i)
  )
    return 0;
  const x = q.x - p.x,
    z = q.z - p.z,
    r = Math.hypot(x, z);
  const angle = Math.atan2(x, z) - (p.heading || 0);
  const yaw = Math.atan2(Math.sin(angle), Math.cos(angle));
  const ease = T.MathUtils.smoothstep;
  return (
    T.MathUtils.clamp(yaw, -0.52, 0.52) *
    (1 - ease(Math.abs(yaw), 1.54, 2.48)) *
    (1 - ease(r, 2.4, 5)) *
    ease(r, 0.1, 0.52)
  );
}

// Fitted doublet with a curved brass-edged hem, piping and asymmetric lapels.
export function doublet(group, i, metal) {
  const sections = 48,
    rows = 24;
  const g = new T.PlaneGeometry(1, 1, sections, rows),
    p = g.attributes.position;
  const rgb = [],
    c = new T.Color();
  for (let j = 0; j <= rows; j++)
    for (let k = 0; k <= sections; k++) {
      const u = j / rows,
        t = (k / sections - 0.5) * Math.PI * 2;
      const x = Math.sin(t),
        z = Math.cos(t);
      const flare = 0.017 * Math.sin(Math.PI * u * 2) + 0.025 * u * u;
      const fold = 0.004 * Math.cos(12 * t + u * 2);
      const end = i ? 0.037 * Math.abs(x) : 0.057 * Math.pow(Math.abs(z), 5);
      p.setXYZ(
        j * (sections + 1) + k,
        x * (0.152 + flare + fold),
        -0.074 - u * (0.286 + end),
        z * (0.134 + 0.62 * flare + fold),
      );
      const seam =
        z > 0 && Math.abs(x - (i ? -1 : 1) * (0.66 - u * 1.28)) < 0.074;
      const gold = j === rows - 1 || j === 15 || j === 19 || seam;
      c.setHex(
        gold
          ? 0xe9ae5f
          : j > 15 && j < 19
            ? 0x402431
            : i
              ? x < -0.34
                ? 0x207489
                : 0x143a53
              : x > 0.38
                ? 0xa62942
                : 0x4e1835,
      );
      c.multiplyScalar(0.94 + fold * 22);
      rgb.push(c.r, c.g, c.b);
    }
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.75,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 loom;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n loom=uv;",
      );
    shader.fragmentShader =
      "varying vec2 loom;\n" +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `
    #include <roughnessmap_fragment>
    vec2 weave=loom*vec2(510.,193.);
    float yarn=sin(weave.x+sin(weave.y))*cos(weave.y)/(1.+length(fwidth(weave)));
    float hem=smoothstep(.43,.5,abs(fract(loom.y*4.)-.5));
    diffuseColor.rgb*=1.+.38*yarn-.06*hem;
    roughnessFactor=clamp(.77+.14*yarn-.22*hem,.35,.94);`,
      );
  };
  group.add(new T.Mesh(g, mat));
  const piping = new T.CatmullRomCurve3(
    Array.from({ length: 17 }, (_, j) => {
      const a = (j / 16 - 0.5) * Math.PI;
      return new T.Vector3(
        0.163 * Math.sin(a),
        -0.2 - 0.047 * Math.cos(a),
        0.146 * Math.cos(a),
      );
    }),
  );
  group.add(new T.Mesh(new T.TubeGeometry(piping, 20, 0.005, 5, false), metal));
  const buckle = new T.Mesh(
    new T.TorusGeometry(0.034, 0.007, 6, i ? 16 : 4),
    metal,
  );
  buckle.position.set(0, -0.074 - (17 / 24) * (i ? 0.286 : 0.343), 0.144);
  group.add(buckle);
}
