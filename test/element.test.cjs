const test = require("node:test"),
  assert = require("node:assert/strict");
const { levels, tick, terrain, start } = require("../public/element/engine");
const pilot = require("./forest-pilot.cjs");
test("Forest chapters • ten rooms, all difficulties from inputs alone", () => {
  for (const id of [0, 1])
    for (const mode of [0, 1, 2]) {
      const s = start(id, mode),
        seen = new Set(),
        phases = new Set();
      let keys;
      for (let t = 0; t < 9000 && !s.won; t++) {
        if (t % 3 === 0) keys = [pilot(s, 0), pilot(s, 1)];
        tick(s, keys);
        seen.add(s.room);
        if (s.b) phases.add(s.b.phase);
      }
      assert.ok(s.won, JSON.stringify(s));
      assert.equal(seen.size, 5);
      if (id) assert.equal(phases.size, 4);
    }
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
    await wait(() => a.game.story.age > 5);
    assert.equal(a.game.story.cut, "call");
    a.emit("control", "skip", "call");
    a.emit("control", "skip", "call");
    await wait(() => b.game.story.votes === 1);
    assert.equal(b.game.t, 0);
    b.disconnect();
    await wait(() => !a.room.players[1].online);
    const held = a.game.t;
    await delay(130);
    assert.equal(a.game.t, held);
    let back = client("B", a.room.code);
    await wait(() => back.room);
    back.emit("control", "loaded");
    await wait(() => back.game);
    assert.equal(back.game.story.cut, "call");
    assert.equal(back.game.story.votes, 1);
    back.emit("control", "skip", "gate");
    await delay(120);
    assert.equal(a.game.t, 0);
    back.emit("control", "skip", "call");
    await wait(() => a.game.t >= 6);
    a.emit("control", "input", 144 | (128 << 8));
    back.emit("control", "input", 144);
    await wait(() => a.game.vapor);
    const until = a.game.steamUntil;
    back.disconnect();
    await wait(() => !a.room.players[1].online);
    const stopped = a.game.t;
    await delay(150);
    assert.equal(a.game.t, stopped);
    back = client("B", a.room.code);
    await wait(() => back.room);
    back.emit("control", "loaded");
    await wait(() => back.game?.t > stopped);
    assert.equal(back.game.steamUntil, until);
    assert.equal(back.game.vapor.at, until - 360);
    await wait(() => a.game.p.every((p) => p.on >= 0));
    a.emit("control", "win", 3);
    assert.equal(rows.length, 0);
    const play = setInterval(() => {
      if (a.game.story.cut) {
        for (const c of [a, back]) c.emit("control", "skip", a.game.story.cut);
        return;
      }
      for (const c of [a, back])
        c.emit("control", "input", pilot(a.game, c.room.seat));
    }, 22);
    t.after(() => clearInterval(play));
    await wait(() => a.room.saved);
    assert.ok(a.game.won);
    assert.equal(rows.length, 3);
    assert.equal(rows[0].stage, 300);
    assert.equal(rows[0].ticks, a.game.t);
  },
);
test("V1 stars never substitute for V2 time or unlock unrelated worlds", () => {
  const { progress } = require("../public/element/engine");
  const saved = [
    { stage: 4, stars: 3, ticks: 250 },
    { stage: 100, stars: 2, ticks: 7444 },
  ];
  const rows = progress(saved);
  assert.equal(rows.find((x) => x.stage === 0).previousTicks, 7444);
  assert.equal(rows.find((x) => x.stage === 1).legacy, true);
  assert.equal(
    rows.some((x) => x.stage === 2),
    false,
  );
  assert.equal(saved[0].ticks, 250);
});

const E = require("../public/element/engine");
const dirs = (p, x) => (p.x < x - 0.16 ? 2 : p.x > x + 0.16 ? 1 : 0);
function aim(p, x, y) {
  return (
    144 |
    ((Math.round((Math.atan2(y - p.y - 1, x - p.x) * 128) / Math.PI) & 255) <<
      8)
  );
}
function run(id, m = 0) {
  const s = E.start(id, m),
    l = E.levels[id];
  const info = () =>
    s.p
      .map((p) => [p.x.toFixed(1), p.y.toFixed(1), p.down, p.on].join(","))
      .join(" / ") +
    " " +
    s.n.map((n) => +n.done).join("") +
    " " +
    (s.box?.x.toFixed(2) || "");
  const t = (a = 0, b = 0) => E.tick(s, [a, b]);
  const wait = (n = 35) => {
    while (n--) t();
  };
  const walk = (i, x, jump = false, hold = 0) => {
    for (let a = 0; a < 300; a++) {
      const p = s.p[i],
        d = dirs(p, x);
      if (s.arena || (!d && !p.down)) break;
      let k = d | (!a && jump ? 4 : 0) | hold;
      t(i ? 0 : k, i ? k : 0);
    }
    wait();
  };
  // Paint a crossing from the far lip back toward the shooter. Every
  // bearing is an ordinary water shot, with its actual recovery time.
  const freeze = (j) => {
    const [left, right, y] = l.pools[j],
      count = s.cells[j].length;
    for (let n = 0; n < count; n++) {
      const k = s.p[1].x < left ? count - 1 - n : n;
      const x = left + ((right - left) * (k + 0.5)) / count;
      while (s.p[1].cd) t();
      t(0, aim(s.p[1], x, y + (id === 4 ? 0.16 : 0.22)));
      wait(3);
    }
    wait(32);
  };
  const shot = (i, j) => {
    const [, x, y] = l.nodes[j];
    for (
      let n = 0;
      n < 135 && !s.arena && !s.n[j].done && !(s.n[j].bits & (1 << i));
      n++
    ) {
      let k = aim(s.p[i], x, y);
      t(i ? 0 : k, i ? k : 0);
    }
    if (!s.arena && !s.n[j].done && !(s.n[j].bits & (1 << i)))
      throw Error("shot " + i + " to " + j);
  };
  const duo = (j) => {
    shot(0, j);
    shot(1, j);
  };
  const pair = (x, j = false) => {
    for (const i of [0, 1]) walk(i, x, j);
  };
  const lift = (i, x, h) => {
    walk(i, x);
    for (let n = 0; n < 770 && s.p[i].y < h - 0.05; n++) t();
    if (s.p[i].y < h - 0.05) throw Error("lift " + i);
  };
  try {
    switch (id) {
      case 1:
        shot(1, 0);
        shot(0, 1);
        walk(1, -4);
        walk(1, -8, true);
        shot(1, 2);
        walk(1, -3);
        walk(1, 1, true);
        walk(1, 6);
        walk(1, 8, true);
        shot(1, 3);
        walk(0, -5);
        walk(0, 1, true);
        walk(0, 5);
        walk(1, 4);
        duo(4);
        pair(3);
        break;
      case 2:
        walk(0, -6, false, 8);
        shot(0, 1);
        shot(1, 2);
        walk(1, -5, true);
        t(0, aim(s.p[1], 7, 1));
        wait(65);
        freeze(0);
        wait(9);
        walk(1, 3, true);
        walk(0, -1, true);
        walk(0, 3);
        walk(0, 6, true);
        walk(1, 6);
        for (const i of [0, 1]) {
          lift(i, 9, 6);
          walk(i, 5, true);
        }
        duo(3);
        shot(0, 4);
        pair(0.3, true);
        pair(-6, true);
        pair(-8);
        break;
      case 3:
        shot(1, 0);
        walk(0, 6);
        shot(0, 1);
        pair(3);
        pair(1);
        shot(0, 2);
        duo(3);
        shot(1, 4);
        break;
      case 4:
        t(aim(s.p[0], -9, 6), 0);
        wait(10);
        t(0, aim(s.p[1], -9, 6));
        wait(55);
        shot(1, 1);
        walk(0, -8, true);
        wait(145);
        walk(1, 12, true);
        shot(1, 3);
        shot(0, 2);
        walk(1, 8);
        wait(25);
        freeze(0);
        wait(30);
        for (let n = 0; n < 10; n++) t(2);
        walk(0, 8, true);
        duo(4);
        pair(10);
        break;
      case 5:
        shot(0, 0);
        shot(1, 1);
        duo(2);
        wait(32);
        freeze(0);
        wait(12);
        for (const i of [0, 1]) {
          if (i) {
            freeze(0);
            wait(28);
            walk(1, -3);
            walk(1, 3, true);
          }
          lift(i, 7, 5);
          walk(i, 3, true);
        }
        shot(0, 3);
        shot(1, 4);
        break;
      case 6:
        walk(1, 8);
        for (let j = 0; j < 70; j++) t(9, 9);
        wait(20);
        duo(1);
        shot(0, 2);
        wait(30);
        t(4, 4);
        wait(19);
        t(aim(s.p[0], 0, 0.18), 0);
        wait(9);
        t(0, aim(s.p[1], 0, 0.18));
        wait(28);
        pair(0, true);
        pair(-7, true);
        for (const i of [0, 1]) {
          lift(i, -8, 6);
          walk(i, -3, true);
        }
        duo(3);
        shot(1, 4);
        pair(3, true);
        pair(8, true);
        pair(9);
        break;
      case 7:
        duo(0);
        shot(1, 1);
        pair(-5);
        shot(0, 2);
        duo(3);
        break;
      case 8:
        walk(1, -0.4);
        walk(0, -1.9);
        t(144, 32912);
        wait(86);
        shot(1, 0);
        pair(-1);
        pair(5);
        shot(0, 1);
        pair(8);
        shot(1, 2);
        pair(4);
        duo(3);
        shot(0, 4);
        pair(1);
        pair(-3, true);
        pair(-7, true);
        break;
      case 9:
        shot(0, 0);
        shot(1, 1);
        walk(0, 7);
        walk(1, -7);
        shot(0, 3);
        shot(1, 2);
        walk(0, 8);
        walk(1, -10);
        pair(0);
        duo(4);
        break;
      case 10:
        shot(1, 0);
        shot(0, 1);
        wait(30);
        walk(0, -2);
        walk(1, 2);
        for (let n = 0; n < 60; n++) t(8, 8);
        walk(0, -0.7);
        walk(1, 0.7);
        freeze(1);
        wait(23);
        walk(1, 9);
        walk(1, 11, true);
        walk(0, 9);
        walk(0, 11, true);
        shot(1, 3);
        pair(6);
        shot(0, 2);
        pair(2);
        duo(4);
        duo(5);
        pair(0);
        wait(90);
        break;
      case 11:
        duo(0);
        pair(-7);
        walk(0, -2, true);
        shot(0, 1);
        walk(1, -5, true);
        shot(1, 1);
        pair(0);
        shot(1, 2);
        shot(0, 3);
        duo(4);
        break;
    }
    if (l.boss) {
      if (id === 5 && s.p[1].down) {
        t(8);
        wait(32);
      }
      if (!s.arena) pair(l.exit[0]);
      const pilot = require("./crossing-pilot.cjs");
      let inputs;
      for (let j = 0; j < 18000 && !s.won; j++) {
        if (!s.arena) {
          t(...s.p.map((p) => dirs(p, l.exit[0])));
          continue;
        }
        if (!inputs || s.t % 3 === 0) inputs = s.p.map((_, i) => pilot(s, i));
        t(...inputs);
      }
      assert.ok(s.arena);
    }
    assert.ok(s.won, info());
    if (l.boss) assert.ok(s.b.dead);
  } catch (e) {
    throw new Error(e.message + " " + info());
  }
}
for (let i = 2; i < 12; i++)
  test(levels[i].name + " · complete all three modes", () => {
    for (let m = 0; m < 3; m++) run(i, m);
  });
test("No route clears with right + powers. Snapshots resume deterministically", () => {
  for (let id = 0; id < 12; id++) {
    const s = start(id, 2);
    for (let i = 0; i < 1100; i++) tick(s, [26, 26]);
    assert.ok(!s.won);
    const copy = JSON.parse(JSON.stringify(s));
    for (let i = 0; i < 180; i++) {
      const keys = [i % 11, i % 24];
      tick(copy, keys);
      tick(s, keys);
    }
    assert.equal(JSON.stringify(copy), JSON.stringify(s));
  }
});
test("Independent bearings, projectile collision, steam, phase change", () => {
  const s = start(0);
  s.p[0].x = -1.5;
  s.p[1].x = 1.5;
  tick(s, [18, 17]);
  assert.equal(s.shots.length, 2);
  for (let n = 0; n < 5; n++) tick(s, [0, 0]);
  assert.ok(s.events.some((e) => e.k === "steam"));
  const a = start(0);
  tick(a, [0, aim(a.p[1], 4, -0.1)]);
  for (let i = 0; i < 24; i++) tick(a, [0, 0]);
  assert.ok(a.ice[1]);
  assert.equal(terrain(a).filter((x) => x[3] === "frozen" && !x[4]).length, 1);
  tick(a, [aim(a.p[0], 4, -0.1), 0]);
  for (let i = 0; i < 30; i++) tick(a, [0, 0]);
  assert.equal(a.ice[1], 0);
});
test("Rescue is a continuous pull. Shoulder assist increases jump height", () => {
  const s = start(0);
  s.p[0].x = 2.8;
  s.p[1].x = 3.65;
  tick(s, [0, 0]);
  s.p[1].down = 120;
  s.p[1].y = -0.5;
  const from = s.p[1].y;
  tick(s, [8, 0]);
  assert.ok(s.p[1].y > from && s.p[1].y < from + 0.25);
  assert.equal(s.rescues, 1);
  const a = start(0);
  a.p[1].x = 0;
  tick(a, [0, 0]);
  tick(a, [8, 4]);
  assert.ok(a.p[1].vy > 12);
});
test("V2 unlocks and medals survive; V4 times stay independent", () => {
  const old = { stage: 101, stars: 3, secrets: 1, ticks: 412 };
  const result = E.progress([
    old,
    { stage: 301, stars: 1, ticks: 2407, secrets: 0 },
  ]);
  assert.deepEqual(result, [
    { stage: 1, stars: 3, secrets: 1, ticks: 2407, previousTicks: 412 },
  ]);
  assert.equal(old.stage, 101);
  assert.equal(E.progress([old])[0].ticks, null);
});

test("Only the loaded plate drives the opposite lift and it returns after release", () => {
  const s = start(1, 1, 1);
  for (let t = 0; t < 90; t++) tick(s, [dirs(s.p[0], -6), 0]);
  assert.ok(s.n[0].done && s.motion[1] > 0.05);
  assert.equal(s.motion[3], 0);
  for (let t = 0; t < 140; t++) tick(s, [2, 0]);
  assert.equal(s.n[0].done, false);
  assert.equal(s.motion[1], 0);
});
test("Dry boiler vents safely, then accepts water and heat", () => {
  const s = start(0, 1, 3);
  let vent = false;
  for (let t = 0; t < 170; t++) {
    tick(s, [aim(s.p[0], 4, 1), 0]);
    vent ||= s.vent > 0;
  }
  assert.ok(vent && !s.open);
  for (let t = 0; t < 150; t++) tick(s, [0, 0]);
  for (let t = 0; t < 440 && !s.open; t++) tick(s, [pilot(s, 0), pilot(s, 1)]);
  assert.ok(s.open);
});
test("A dry bypass, a working canal and a closed valve are distinct states", () => {
  const s = start(0, 1);
  for (const angle of [1, 2, 0]) {
    tick(s, [0, aim(s.p[1], -9, 1.8)]);
    for (let i = 0; i < 80; i++) tick(s, [0, 0]);
    assert.equal(s.n[0].angle, angle);
    assert.equal(s.flow, 0);
    if (angle === 2) assert.ok(s.bypass > 0.5);
  }
  assert.equal(s.open, false);
});
test("V3 medals carry to V4 without comparing course times or resetting other worlds", () => {
  const a = E.progress([
    { stage: 200, ticks: 540, stars: 3, secrets: 1 },
    { stage: 202, ticks: 1200, stars: 2, secrets: 0 },
  ]);
  assert.equal(a.find((r) => r.stage === 0).ticks, null);
  assert.equal(a.find((r) => r.stage === 0).previousTicks, 540);
  assert.equal(a.find((r) => r.stage === 2).ticks, 1200);
  const b = E.progress([
    { stage: 200, ticks: 540, stars: 3, secrets: 1 },
    { stage: 300, ticks: 2400, stars: 1, secrets: 0 },
  ])[0];
  assert.deepEqual([b.stars, b.secrets, b.ticks], [3, 1, 2400]);
});
