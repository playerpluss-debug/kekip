const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  levels,
  start,
  tick,
  terrain,
  type,
  counter,
  fork,
  path,
  end,
  connected,
} = require("../public/element/engine");
function pilot(s, i) {
  const k = type(s),
    v = s.p[i],
    x = v.x,
    move = (target) => (x < target - 0.16 ? 2 : x > target + 0.16 ? 1 : 0);
  if (v.down) return 0;
  if (v.hang) return 4;
  if (x >= 12.65 && path(s).length && connected(s)) {
    if (fork(s) !== -1 && x < 20) {
      if (s.lift && s.lift < 1.55) return move(18.1);
      if (!s.lift) {
        if (i === fork(s) && v.on === 1) return x > 13.63 ? 6 : 2;
        if (
          i === fork(s) &&
          v.on > 1 &&
          v.y < (require("../public/element/engine").boost[k] || 0)
        )
          return 5;
        return move(18.1) | 8;
      }
    }
    if (v.on >= 0) {
      const tile = terrain(s)[v.on];
      if (tile && tile[0] < end(s) - 2.1) {
        const mid = v.on === 1 ? 13.6 : (tile[0] + tile[1]) * 0.5;
        if (x > mid + 0.45) return 1;
        if (x < mid - 0.3) return 2;
        return 6;
      }
    }
    return 2;
  }
  if (k === "hunt" && s.hp) {
    const pos = counter(s)[i];
    if (levels[s.id].world === 1 && v.on >= 0 && v.y < 0.3) {
      const period = 232 - (3 - s.hp) * 16,
        phase = s.age % period;
      if (
        (phase >= period - 12 && x < 4.2) ||
        (s.age >= period &&
          phase < 45 &&
          x > 4.2 &&
          Math.abs(phase * 0.24 + 5 - x) < 0.6)
      )
        return move(pos) | 4;
    }
    if ((pos === 4 || pos === 10) && v.y < 1 && v.on >= 0) return move(pos) | 4;
    return move(pos) | (Math.abs(x - pos) < 0.8 ? 24 : 0);
  }
  if (k === "buried" && !s.latched) return move(i ? 9 : 5) | 8;
  if (k === "buried" && s.latched && v.on !== 1 && v.on >= 0) return 6;
  if (k === "cargo" && !s.latched)
    return Math.abs(v.x - s.cart) < 1.1 &&
      s.p.every((u) => Math.abs(u.x - s.cart) < 1.1)
      ? 10
      : move(s.cart) | 8;
  if (k === "river" && i && !s.latched && x < 11) return x > 8.95 ? 6 : 10;
  if (k === "spring" && !s.latched && !i) return move(1.5) | 8;
  if (k === "spring" && !s.latched && i) {
    if (x > 11) return move(12) | 8;
    if ((v.on === 0 && x >= 2.3) || (v.on === 2 && x > 7.5)) return 6;
    return 2;
  }
  if (
    k in require("../public/element/engine").ranged &&
    !s.active &&
    !s.latched
  )
    return move(1.6) | 16;
  if (!s.latched) {
    if (k === "plate" && !i) return move(1.8);
    if ((k === "river" && !i) || (k === "lava" && i)) return 0;
    if (["plate", "river", "lava", "turbine", "sail"].includes(k) && x > 11)
      return move(12) | 8;
    if (!s.active) {
      if (
        [
          "torch",
          "wheel",
          "steam",
          "mist",
          "thorn",
          "shock",
          "forge",
          "obsidian",
          "melt",
          "ice",
          "prism",
          "mirror",
          "frost",
          "clock",
          "stream",
          "turbine",
          "sail",
          "portal",
        ].includes(k)
      ) {
        const target =
          k === "portal" || k === "prism"
            ? i
              ? k === "portal"
                ? 5
                : 2
              : 0
            : 1.9;
        if (k === "portal" && i && x > 2.5 && v.on === 0) return 6;
        return move(target) | (k === "mirror" && s.age % 12 < 6 ? 0 : 8);
      }
      if (k === "cart") return 10;
    }
  }
  if (v.on === 0 && x >= (["frost", "tide"].includes(k) ? 1.7 : 2.6)) {
    if (
      [
        "wind",
        "vine",
        "pendulum",
        "tide",
        "frost",
        "forge",
        "turbine",
        "sail",
        "stream",
      ].includes(k)
    ) {
      const t = terrain(s)[2];
      if (
        ["turbine", "sail", "stream"].includes(k) &&
        (t[0] < 4 ||
          t[0] > 6 ||
          Math.cos((s.age * (k === "turbine" ? 1.42 : 1.55)) / 60) < 0)
      )
        return 0;
      if (k === "forge" && t[2] > 1.3) return 0;
      return 6;
    }
  }
  if (
    v.on >= 2 &&
    [
      "wind",
      "steam",
      "vine",
      "pendulum",
      "tide",
      "frost",
      "forge",
      "turbine",
      "sail",
      "stream",
    ].includes(k)
  ) {
    const tile = terrain(s)[v.on];
    if (!tile) return 2;
    if (["stream", "sail", "turbine"].includes(k) && tile[0] < 6) return 0;
    if (k === "forge" && tile[2] < 1.8) return 0;
    if (["tide", "frost"].includes(k)) return 6;
    if (x > tile[1] - 0.6 || ["turbine", "sail", "stream"].includes(k))
      return 6;
  }
  return 2;
}
for (const [id, l] of levels.entries())
  test(l.name, () => {
    const s = start(id);
    for (let i = 0; i < 32000 && !s.won; i++)
      tick(s, [pilot(s, 0), pilot(s, 1)]);
    assert.ok(
      s.won,
      type(s) +
        " " +
        s.p.map((v) => [v.x.toFixed(2), v.y.toFixed(2), v.on]) +
        " " +
        s.deaths,
    );
  });

test(
  "Two authenticated seats, late load, reconnect, server results and progression",
  { timeout: 145000 },
  async (t) => {
    const server = require("node:http").createServer(),
      io = new (require("socket.io").Server)(server);
    const rows = [];
    const db = {
      async query(sql, args) {
        if (sql.includes("INSERT INTO kekip_temple"))
          for (const owner of args[0])
            rows.push({
              owner,
              stage: args[1],
              stars: args[2],
              ticks: args[3],
              secrets: args[4],
            });
        return { rows: sql.startsWith("SELECT owner") ? rows : [] };
      },
    };
    const stop = require("../element-live")(io, {
      socketAccount: async (s) => ({
        id: s.handshake.auth.id,
        username: "user",
      }),
      database: async () => db,
    });
    const sockets = [];
    t.after(() => {
      stop();
      sockets.forEach((x) => x.close());
      io.close();
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    function client(id, code) {
      const c = require("socket.io-client").io(
        "http://127.0.0.1:" + server.address().port + "/element",
        { auth: { id }, forceNew: true },
      );
      sockets.push(c);
      c.on("lobby", (r) => (c.room = r));
      c.on("notice", (x) => (c.notice = x));
      c.on("state", (x) => (c.game = x));
      c.emit("join", code, "gece", 0);
      return c;
    }
    const delay = (n) => new Promise((r) => setTimeout(r, n));
    async function wait(fn) {
      for (let n = 0; n < 6100; n++) {
        if (fn()) return;
        await delay(20);
      }
      assert.fail(fn.toString());
    }
    const a = client("A");
    await wait(() => a.room);
    a.emit("control", "select", 29, 0);
    const b = client("B", a.room.code);
    await wait(() => b.room);
    const third = client("C", a.room.code);
    await wait(() => third.notice);
    assert.equal(b.room.seat, 1);
    assert.equal(b.room.level, 0);
    for (const c of [a, b]) c.emit("control", "ready");
    await wait(() => a.room.running);
    a.emit("control", "loaded");
    await wait(() => a.game);
    await delay(130);
    assert.equal(a.game.t, 0);
    b.emit("control", "loaded");
    await wait(() => a.game.t >= 6);
    b.disconnect();
    await wait(() => !a.room.players[1].online);
    const held = a.game.t;
    await delay(130);
    assert.equal(a.game.t, held);
    const back = client("B", a.room.code);
    await wait(() => back.room);
    back.emit("control", "loaded");
    await wait(() => back.game);
    a.emit("control", "win", 3);
    assert.equal(rows.length, 0);
    const play = setInterval(() => {
      for (const c of [a, back])
        c.emit("control", "input", pilot(a.game, c.room.seat));
    }, 22);
    t.after(() => clearInterval(play));
    await wait(() => a.room.saved);
    assert.ok(a.game.won);
    assert.equal(rows.length, 3);
    assert.equal(rows[0].ticks, a.game.t);
  },
);
test("Checkpoints, limited lives, restart and partner rescue", () => {
  for (const mode of [0, 1, 2]) {
    const s = start(1, mode);
    s.segment = 1;
    s.p[0].down = 1;
    tick(s, [0, 0]);
    assert.equal(s.segment, mode === 1 ? 0 : 1);
    assert.equal(s.lives, mode === 2 ? 4 : 5);
    if (mode === 2) {
      s.lives = 1;
      s.p[0].down = 1;
      tick(s, [0, 0]);
      assert.equal(s.segment, 0);
      assert.equal(s.lives, 5);
    }
  }
  const s = start(0);
  s.p[0].down = 20;
  tick(s, [0, 8]);
  assert.equal(s.rescues, 1);
  assert.equal(s.deaths, 0);
});
test("One element cannot open steam gate, lava and water protect opposite partners", () => {
  const s = start(0);
  s.segment = levels[0].seq.indexOf("steam");
  s.p[0].x = 2;
  tick(s, [8, 0]);
  assert.equal(s.active, 0);
  tick(s, [8, 8]);
  assert.ok(s.active);
  for (const i of [0, 1]) {
    const g = start(10);
    g.segment = i;
    g.p.forEach((v) => (v.x = 5));
    tick(g, [0, 0]);
    assert.ok(g.p[i].down);
    assert.equal(g.p[1 - i].down, 0);
  }
});
test("Jump grace and buffered landing", () => {
  const s = start(0);
  s.p[0].x = 3.18;
  tick(s, [0, 0]);
  tick(s, [4, 0]);
  assert.ok(s.p[0].vy > 0);
  const v = s.p[1];
  Object.assign(v, { y: 0.06, vy: -4, grace: 0, on: -1 });
  tick(s, [0, 4]);
  tick(s, [0, 0]);
  assert.ok(v.vy > 0);
});
test("Secret route needs an anchor and a climbing partner", () => {
  const s = start(0);
  for (let j = 0; j < 260; j++) {
    const [a, b] = s.p;
    tick(s, [
      a.x < -0.95 ? 8 : 1,
      b.x < -6.5 ? 0 : b.x < -1.25 && b.on >= 0 ? 5 : 1,
    ]);
  }
  assert.ok(s.trail);
  assert.equal(s.secrets, 1);
});

test("V1 stars never substitute for V2 time or unlock unrelated worlds", () => {
  const { progress } = require("../public/element/engine");
  const saved = [
    { stage: 4, stars: 3, ticks: 250 },
    { stage: 100, stars: 2, ticks: 7444 },
  ];
  const rows = progress(saved);
  assert.equal(rows.find((x) => x.stage === 0).ticks, 7444);
  assert.equal(rows.find((x) => x.stage === 1).legacy, true);
  assert.equal(
    rows.some((x) => x.stage === 2),
    false,
  );
  assert.equal(saved[0].ticks, 250);
});
test("No expedition can be finished by running right and holding powers", () => {
  for (let id = 0; id < levels.length; id++) {
    const s = start(id);
    for (let j = 0; j < 7200; j++) tick(s, [26, 26]);
    assert.equal(s.won, false);
  }
});
test("A short rescue follows an arc, and ledge recovery consumes jump", () => {
  const s = start(0);
  Object.assign(s.p[0], { x: 2, y: -2, down: 32 });
  tick(s, [0, 8]);
  assert.equal(s.p[0].y, -2);
  tick(s, [0, 8]);
  assert.ok(s.p[0].y > -2 && s.p[0].y < 0);
  for (let j = 0; j < 26; j++) tick(s, [0, 0]);
  assert.equal(s.p[0].haul, 0);
  assert.equal(s.p[0].y, 0);
  Object.assign(s.p[0], { x: 10.7, y: -0.3, vy: -1, face: 1, on: -1 });
  tick(s, [0, 0]);
  assert.ok(s.p[0].hang);
  tick(s, [4, 0]);
  assert.ok(s.p[0].haul);
});
test("Seals need one player on each route. Hard mode reverses the roles", () => {
  const s = start(0);
  s.segment = 2;
  s.latched = true;
  const lane = fork(s);
  assert.ok(lane >= 0);
  assert.notEqual(fork({ ...s, mode: 2 }), lane);
  s.p.forEach((v) => Object.assign(v, { x: 18.1, y: 1.25 }));
  for (let n = 0; n < 28; n++) tick(s, [8, 8]);
  assert.equal(s.lift, 0);
  Object.assign(s.p[1 - lane], { y: -1.22, on: -1, tile: null });
  for (let n = 0; n < 60; n++) tick(s, [8, 8]);
  assert.equal(s.lift, 1.55);
});
test("The core ignores solo attacks and a shot outside its rune", () => {
  const s = start(11);
  s.segment = levels[11].seq.length - 1;
  for (let j = 0; j < 400; j++) tick(s, [16, 16]);
  assert.equal(s.hp, 3);
});
