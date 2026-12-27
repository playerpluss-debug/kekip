// The floor plan uses the very same moving bounds as the simulation.
const labels = {
  valve: "Vana • Su darbesi",
  feed: "Hazne",
  lens: "Işık gözü",
  steam: "Basınç kazanı • İki element",
  charge: "Patlayıcı fitil",
  mirror: "Ayna • Önce ateş, sonra su",
  ice: "Buz mührü",
  heat: "Ocak",
  seed: "Tohum",
  vine: "Kuru kök",
  wheel: "Su çarkı",
  turbine: "Türbin",
  fire: "Yangın",
  plate: "Ağırlık plakası",
};
const palette = ["#ff9c59", "#69ebff", "#ffda82"];
export function chart(s) {
  const canvas = document.getElementById("floorplan");
  if (canvas.hidden) return;
  const l = Temple.layout(s),
    ctx = canvas.getContext("2d");
  const x = (u) => 360 + u * 21,
    y = (v) => 280 - v * 17;
  ctx.clearRect(0, 0, 720, 350);
  ctx.lineCap = "round";
  function path(coords, color, width = 3) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [u, v] of coords) ctx.lineTo(x(u), y(v));
    ctx.stroke();
  }
  for (const [u, r, h, k, d] of l.pools.map((_, i) => Temple.pool(s, i))) {
    ctx.fillStyle =
      k === "water" ? "#226f90" : k === "lava" ? "#a64131" : "#b67535";
    ctx.fillRect(x(u), y(h), 21 * (r - u), 17 * d);
  }
  for (const [u, r, h, k, off] of Temple.terrain(s)) {
    if (!off)
      path(
        [
          [u, h],
          [r, h],
        ],
        k === "lift" || k === "swing" ? "#f7c875" : "#7d97a5",
        5,
      );
  }
  // Draw the same primary and secondary damage bounds as the server.
  const b = s.b;
  if (b && !b.dead && (b.warn || b.attack)) {
    const zones = s.arena
      ? [...TempleGuardians.zones(b, Crossings.book), ...Crossings.flanks(b)]
      : TempleGuardians.zones(b);
    if (b.action === "wave" && b.warn) {
      const tracks = [[], []];
      for (let j = 0; j <= 24; j++) {
        const front = TempleGuardians.zones(
          { ...b, wave: j / 2 },
          s.arena ? Crossings.book : undefined,
        );
        front.forEach((v, i) => tracks[i].push([v.x, v.y + v.h / 2]));
      }
      tracks.forEach((track) => path(track, "#ffc887", 3));
    }
    for (const z of zones) {
      const left = x(z.x - z.r),
        top = y(z.y + z.h),
        w = 42 * z.r,
        h = 17 * (z.h + 0.15);
      ctx.fillStyle = b.warn ? "#ffab4655" : "#f33858a0";
      ctx.fillRect(left, top, w, h);
      ctx.strokeStyle = b.warn ? "#ffd887" : "#ff9c92";
      ctx.lineWidth = 2;
      ctx.strokeRect(left, top, w, h);
    }
  }
  const [gx, gy] = l.exit;
  path(
    [
      [gx - 1, gy],
      [gx - 1, gy + 1.3],
      [gx, gy + 2],
      [gx + 1, gy + 1.3],
      [gx + 1, gy],
    ],
    palette[2],
  );
  if (s.box) {
    ctx.strokeStyle = "#ffda82";
    ctx.strokeRect(x(s.box.x) - 8, y(s.box.y) - 16, 16, 16);
  }
  const hints = new Set();
  l.nodes.forEach(([k, u, v, link], j) => {
    const n = s.n[j],
      open = Temple.live(s, link);
    if (
      s.open ||
      n.done ||
      (s.b &&
        s.id === 1 &&
        (s.b.phase === 0
          ? j >= 2
          : s.b.phase === 1
            ? j !== 2 && j !== 3
            : j < 4))
    )
      return;
    const mi = l.nodes.findIndex((z) => z[0] === "mirror");
    if (s.id < 2 && mi >= 0 && j > mi && j > mi + 2 !== !!s.rainmark) return;
    const bits = (Temple.traits[k] || 3) & ~n.bits;
    if (open)
      hints.add(s.id < 2 && k === "mirror" ? "Ayna • Su darbesi" : labels[k]);
    path(
      [
        [u, v + 0.46],
        [u + 0.39, v],
        [u, v - 0.46],
        [u - 0.39, v],
        [u, v + 0.46],
      ],
      open ? palette[bits - 1] : "#4c4766",
      4,
    );
  });
  if (s.arena)
    for (const o of Crossings.targets(s)) {
      const u = x(o.x),
        v = y(o.y),
        r = 10;
      ctx.lineWidth = 4;
      ctx.strokeStyle = palette[o.i] || "#aaa";
      ctx.beginPath();
      if (o.kind === "shot") {
        ctx.moveTo(u - r, v);
        ctx.lineTo(u, v - r);
        ctx.lineTo(u + r, v);
        ctx.lineTo(u, v + r);
        ctx.closePath();
      } else ctx.arc(u, v, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  for (const [i, p] of s.p.entries()) {
    const u = p.x + (i ? 0.22 : -0.22);
    path(
      [
        [u, p.y + 0.35],
        [u, p.y + 1.25],
      ],
      palette[i],
      7,
    );
    ctx.fillStyle = palette[i];
    ctx.beginPath();
    ctx.arc(x(u), y(p.y + 1.87), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffe1ab";
  ctx.font = "600 19px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(
    (s.arena && Crossings.goal(s)) ||
      (s.id === 1 && s.b ? TempleGuardians.goal(s) : null) ||
      (s.id < 2
        ? s.open
          ? "Kemerde buluşun"
          : s.t - s.since > 600
            ? l.hint
            : ""
        : null) ||
      [...hints].join("    /    ") ||
      (s.b?.hp ? Temple.guardians[l.world] : "Kemerin altında buluşun"),
    360,
    31,
    675,
  );
}
