let ctx,
  bus,
  next = 0,
  index = 0;
export function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.gain.value = 0.23;
    bus.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  }
  ctx.resume();
}
export function mute(off) {
  if (ctx) bus.gain.setTargetAtTime(off ? 0 : 0.23, ctx.currentTime, 0.03);
}
function tone(f, d = 0.24, volume = 0.24, wave = "sine", end = f) {
  if (!ctx || ctx.state !== "running") return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  o.type = wave;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.022);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + d + 0.02);
}
const motifs = [
  [0, 7, 14, 16, 12, 9, 7, 4],
  [0, 3, 7, 0, 10, 7, 3, 5],
  [12, 19, 23, 16, 14, 9, 12, 7],
  [0, 1, 4, 7, 8, 4, 1, 7],
  [0, 9, 16, 19, 21, 16, 14, 7],
  [0, 7, 15, 19, 14, 7, 10, 5],
];
export function score(s, l) {
  if (!ctx || ctx.currentTime < next || s.won) return;
  const f = [196, 123, 294, 165, 220, 147][l.world];
  next = ctx.currentTime + (l.boss ? 0.28 : 0.47);
  tone(f * 2 ** (motifs[l.world][index % 8] / 12), 1.3, 0.13);
  if (index++ % 4 === 0) tone(f / 2, 1.8, 0.13, "triangle");
}
export function fx(i) {
  const [a, b] = [
    [250, 670],
    [750, 1500],
    [250, 62],
    [120, 480],
    [390, 880],
    [70, 42],
    [440, 1320],
    [142, 85],
    [115, 57],
    [710, 389],
    [184, 94],
    [334, 570],
    [410,198],[230,55],[580,140],[314,72],[140,41],
  ][i];
  tone(
    a,
    i >= 7 ? 0.112 : i === 6 ? 0.84 : 0.28,
    i >= 7 ? 0.15 : 0.28,
    i === 5 ? "triangle" : "sine",
    b,
  );
}
