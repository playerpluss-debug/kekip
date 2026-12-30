import * as T from "three";

// Tailored back panels. The yoke stays pinned under the scarf, while
// each pleat lags behind the shoulders as the player turns.
export function coat(group, seat, low) {
  const n = low ? 16 : 32,
    m = low ? 10 : 18;
  const geo = new T.PlaneGeometry(1, 1, n, m),
    p = geo.attributes.position;
  const dye = new T.Color(),
    colors = [];
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.77,
    side: T.DoubleSide,
  });
  const coat = new T.Mesh(geo, cloth);
  coat.frustumCulled = false;
  group.add(coat);
  const pattern = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1,
        v = j / m,
        d = Math.abs(u);
      const hem = seat
        ? 0.46 + 0.15 * d + 0.04 * Math.sin(3 * Math.PI * u)
        : 0.59 - 0.16 * d + 0.035 * Math.cos(4 * Math.PI * u);
      const pleat = Math.cos(u * Math.PI * (seat ? 3 : 4));
      const braid =
        j === m - 1 ||
        i === 1 ||
        i === n - 1 ||
        Math.abs(v - 0.46 + 0.29 * d) < 0.032;
      dye
        .setHex(
          braid
            ? 0xffce76
            : seat
              ? v > 0.78
                ? 0x238eaa
                : 0x164664
              : v > 0.78
                ? 0xe45436
                : 0x82213e,
        )
        .multiplyScalar(0.86 + 0.14 * pleat);
      colors.push(dye.r, dye.g, dye.b);
      pattern.push([u, v, hem, pleat]);
    }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  let lag = 0,
    last = -1;
  return (a, player, lift = 0) => {
    const t = a.age / 60,
      speed = Math.min(1, Math.hypot(player.vx || 0, player.vz || 0) / 5);
    const yaw = player.heading || 0,
      side =
        ((player.vx || 0) * Math.cos(yaw) - (player.vz || 0) * Math.sin(yaw)) /
        6;
    lag +=
      (side - lag) *
      (last < 0 || a.age < last ? 1 : 1 - Math.exp(-(a.age - last) * 0.13));
    last = a.age;
    for (let k = 0; k < pattern.length; k++) {
      const [u, v, hem, pleat] = pattern[k],
        loose = v * v;
      const wave = Math.sin(t * (3.6 + speed * 4) - v * 4 + u * 2 + seat);
      p.setXYZ(
        k,
        u * (0.165 + 0.083 * v) - loose * lag * 0.08,
        -0.046 -
          v * hem +
          loose * (speed * 0.083 + lift * 0.063 + 0.016 * wave),
        -0.149 +
          0.079 * u * u -
          0.02 * v -
          0.014 * pleat * v -
          loose *
            (0.065 +
              lift * 0.054 +
              speed * 0.21 +
              wave * (0.024 + 0.027 * speed)),
      );
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

// Turned metal rims and enamel in a single lathed mesh per forearm.
export function bracer(scene, root, side) {
  const elbow = root.getObjectByName("elbow_" + side),
    wrist = root.getObjectByName("wrist_" + side);
  if (!elbow || !wrist) return;
  const section = [
    [0.048, 0],
    [0.06, 0.004],
    [0.06, 0.018],
    [0.051, 0.021],
    [0.058, 0.088],
    [0.065, 0.093],
    [0.066, 0.108],
    [0.048, 0.109],
  ];
  const geo = new T.LatheGeometry(
    section.map((v) => new T.Vector2(...v)),
    16,
  );
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.42,
  });
  const color = new T.Color(),
    rgb = [];
  for (let i = 0; i < geo.attributes.position.count; i++) {
    color.setHex([3, 4].includes(i % 8) ? 0x213052 : 0xffbf61);
    rgb.push(color.r, color.g, color.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  const mesh = new T.Mesh(geo, mat),
    axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3();
  scene.add(mesh);
  return (active, hot, strength) => {
    mesh.visible = active;
    if (!active) return;
    wrist.getWorldPosition(mesh.position);
    elbow.getWorldPosition(dir).sub(mesh.position).normalize();
    mesh.position.addScaledVector(dir, 0.016);
    mesh.quaternion.setFromUnitVectors(axis, dir);
    mat.emissive.setHex(hot ? 0xff5012 : 0x049cda);
    mat.emissiveIntensity = 0.07 + 0.28 * strength;
  };
}
