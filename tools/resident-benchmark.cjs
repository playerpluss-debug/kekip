'use strict';
const { create } = require('../city-residents');
const world = create();
const players = Array.from({ length: 12 }, (_, i) => ({
  id: String(i),
  scene: 'city',
  x: 17 + i * 0.2,
  y: 16,
}));
const start = performance.now(),
  cpu = process.cpuUsage(),
  mem = process.memoryUsage().heapUsed;
const costs = [];
let traffic = 0;
for (let i = 0; i < 2400; i++) {
  const t = i * 150,
    before = performance.now();
  world.step(t, players, (8 + t / 30000) % 24);
  for (const p of players) traffic += Buffer.byteLength(JSON.stringify(world.snapshot(p, t)));
  costs.push(performance.now() - before);
}
costs.sort((a, b) => a - b);
console.log({
  ms: performance.now() - start,
  cpu: process.cpuUsage(cpu),
  heapDelta: process.memoryUsage().heapUsed - mem,
  p95: costs[2280],
  peak: costs.at(-1),
  bytesPerPlayerSecond: traffic / 360 / players.length,
});
