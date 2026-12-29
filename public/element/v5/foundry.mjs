import * as T from "three";
const tau = Math.PI * 2;
const gold = 0xf6b850,
  copper = 0xae582d,
  iron = 0x273044;

// One bevelled casting shared by the pump flywheels and their pinions.
export function casting(low) {
  const face = new T.Shape();
  for (let j = 0; j < 16; j++) {
    for (const [u, r] of [
      [0, 0.86],
      [0.16, 0.86],
      [0.28, 1],
      [0.59, 1],
      [0.71, 0.86],
    ]) {
      const angle = ((j + u) * tau) / 16,
        x = r * Math.cos(angle),
        y = r * Math.sin(angle);
      if (!j && !u) face.moveTo(x, y);
      else face.lineTo(x, y);
    }
  }
  face.closePath();
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6;
    const aperture = new T.Path();
    aperture.absarc(
      0.536 * Math.cos(a),
      0.536 * Math.sin(a),
      0.21,
      0,
      tau,
      true,
    );
    face.holes.push(aperture);
  }
  const g = new T.ExtrudeGeometry(face, {
    depth: 0.13,
    bevelEnabled: !low,
    bevelThickness: 0.022,
    bevelSize: 0.014,
    bevelSegments: 1,
    curveSegments: low ? 3 : 6,
  });
  g.translate(0, 0, -0.065);
  return g;
}
export function patina(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 castPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 castPos=position;`,
      );
    shader.fragmentShader =
      "varying vec3 castPos;\n" +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
 float radial=length(castPos.xy);
 float score=sin(176.*radial+sin(32.*castPos.y))*.5+.5;
 float verdigris=smoothstep(.38,.98,sin(12.*castPos.x+4.*castPos.y)*cos(17.*castPos.y+castPos.x));
 float edge=smoothstep(.84,.91,radial);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.021,.109,.093),verdigris*.54);
 diffuseColor.rgb*=.86+.12*score+.27*edge;
 roughnessFactor=clamp(.41+.25*verdigris-.19*edge+.08*score,.15,.84);`,
      );
  };
}
export const angleFor = (g, hot) =>
  hot ? g.heat * 0.035 : g.rise * 0.064 + g.flow * 0.027;
export function flywheel({ put, rod, low }, x, y, z, spin, hot, drive) {
  const enamel = hot ? 0x8e3025 : 0x116375,
    lit = hot ? 0xff902e : 0x70efff;
  const disk = (r, d, c, offset) =>
    put("brassPole", c, x, y, z + offset, r, d, r, Math.PI / 2);
  const ring = (r, c, offset) => put("brassRing", c, x, y, z + offset, r, r, r);
  disk(1.21, 0.14, iron, -0.155);
  ring(0.586, copper, -0.078);
  put(
    "brassCog",
    hot ? 0xd58238 : 0x508fa1,
    x,
    y,
    z,
    0.68,
    0.68,
    0.89,
    0,
    0,
    spin,
  );
  ring(0.525, gold, 0.072);
  ring(0.193, iron, 0.086);
  disk(0.33, 0.16, enamel, 0.118);
  disk(0.17, 0.08, gold, 0.226);
  for (let j = 0; j < 6; j++) {
    const a = spin + (j * tau) / 6,
      c = Math.cos(a),
      s = Math.sin(a);
    put(
      "brassPole",
      drive ? lit : enamel,
      x + 0.36 * c,
      y + 0.36 * s,
      z - 0.079,
      0.219,
      0.036,
      0.219,
      Math.PI / 2,
    );
    put(
      "ball",
      gold,
      x + 0.49 * c,
      y + 0.49 * s,
      z + 0.083,
      0.044,
      0.044,
      0.044,
    );
    if (j % 2 === 0) {
      rod(
        [x + 0.12 * c, y + 0.12 * s, z + 0.16],
        [x + 0.51 * c, y + 0.51 * s, z + 0.12],
        0.058,
        enamel,
      );
      put(
        "brassPole",
        gold,
        x + 0.466 * c,
        y + 0.466 * s,
        z + 0.176,
        0.085,
        0.155,
        0.085,
        Math.PI / 2,
      );
    }
  }
  if (low) return;
  // Crank drives a sliding rod of fixed length. The eccentric follows the hub.
  const sign = hot ? 1 : -1,
    ax = x + sign * 0.335 * Math.cos(spin),
    ay = y + 0.335 * Math.sin(spin);
  const px = x + 0.78 * sign,
    py = ay + Math.sqrt(1.44 - (px - ax) ** 2);
  rod([ax, ay, z - 0.27], [px, py, z - 0.27], 0.107, copper);
  put("brassPole", iron, px, py + 0.175, z - 0.27, 0.19, 0.49, 0.19);
  put("brassPole", copper, px, y + 1.41, z - 0.27, 0.31, 0.67, 0.31);
  for (const v of [1.12, 1.23, 1.67])
    put("brassPole", gold, px, y + v, z - 0.27, 0.36, 0.05, 0.36);
  // Return elbow and flanged service line.
  let start = [px, y + 1.75, z - 0.27];
  for (let j = 1; j <= 7; j++) {
    const a = (Math.PI * j) / 7;
    const end = [
      px + sign * 0.18 * (1 - Math.cos(a)),
      y + 1.75 + 0.18 * Math.sin(a),
      z - 0.27,
    ];
    rod(start, end, 0.106, copper);
    start = end;
  }
  rod(start, [start[0], y - 0.68, z - 0.27], 0.112, copper);
  for (const v of [-0.51, 0.25, 1.06, 1.68])
    put("brassPole", gold, start[0], y + v, z - 0.27, 0.164, 0.083, 0.164);
}
