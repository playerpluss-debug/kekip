const test = require("node:test"),
  assert = require("node:assert/strict");
const E = require("../public/element/engine"),
  Story = require("../public/element/story"),
  C = require("../public/element/crossings"),
  P = require("./crossing-pilot.cjs");
const ids = [3, 5, 7, 9, 11];
const play = (s, k = [0, 0]) => Story.step(s, k, E.tick);
const json = (s) => JSON.parse(JSON.stringify(s));
for (const id of ids) {
  test(
    E.guardians[id >> 1] +
      " • introduction, every phase, JSON handoff, closing vote and hard-mode checkpoint",
    () => {
      const s = Story.start(E.start(id, 2, 1));
      assert.equal(s.story.cut, "arrival" + (id >> 1));
      Story.vote(s, 0, s.story.cut);
      play(s, [26, 26]);
      assert.equal(s.t, 0);
      Story.vote(s, 1, s.story.cut);
      play(s);
      let keys, clone;
      const phases = new Set();
      for (let j = 0; j < 16000 && !s.story.cut; j++) {
        if (j % 3 === 0) keys = s.p.map((_, i) => P(s, i));
        if (s.b.warn && !phases.has(s.b.phase)) {
          phases.add(s.b.phase);
          clone = json(s);
          const wipe = json(s);
          wipe.p.forEach((p) => (p.down = 12));
          play(wipe);
          assert.equal(wipe.b.phase, s.b.phase);
          assert.equal(wipe.b.hp, s.b.hp);
          assert.equal(wipe.b.retries, (s.b.retries || 0) + 1);
          assert.equal(wipe.shots.length, 0);
          assert.ok(wipe.p.every((p) => !p.down && p.inv));
          if (id === 11)
            assert.equal(wipe.b.trial.prints.length, 2 * s.b.phase);
        }
        play(s, keys);
        if (clone) play(clone, keys);
        if (j % 111 === 0 && clone) assert.deepEqual(json(s), json(clone));
      }
      assert.ok(s.b.dead);
      assert.equal(s.b.hp, 0);
      assert.ok(phases.size >= 2);
      assert.equal(s.story.cut, "return" + (id >> 1));
      assert.equal(s.won, false);
      Story.vote(s, 1, s.story.cut);
      play(s);
      assert.equal(s.won, false);
      Story.vote(s, 0, s.story.cut);
      play(s);
      assert.equal(s.won, true);
    },
  );
}
test("Paired entries transfer chapter statistics and start the story on the same tick", () => {
  for (const id of ids) {
    const s = E.start(id);
    s.n.forEach((n) => (n.done = true));
    const [x, y] = E.layout(s).exit;
    for (const p of s.p) Object.assign(p, { x, y, inv: 20 });
    Object.assign(s, { rescues: 4, deaths: 3, secrets: 1, t: 1234 });
    play(s);
    assert.ok(s.arena);
    assert.equal(s.story.cut, "arrival" + (id >> 1));
    assert.deepEqual([s.rescues, s.deaths, s.secrets, s.t], [4, 3, 1, 1235]);
  }
});
test("A cold player can be thawed remotely and sheltered by the ice bridge", () => {
  const s = E.start(5, 1, 1);
  s.b.chill[1] = 130;
  const shot = { x: s.p[1].x, y: 0.8, i: 0 };
  assert.ok(C.projectile(s, shot, () => {}));
  assert.equal(s.b.chill[1], 0);
  C.projectile(s, { x: 6, y: 1, i: 1 }, () => {});
  E.tick(s, [0, 0]);
  assert.ok(!E.terrain(s)[5][4]);
  Object.assign(s.b, { action: "shard", attack: 1, tx: 0, ty: 0 });
  E.tick(s, [0, 0]);
  assert.deepEqual(s.b.chill, [0, 0]);
});
test("Only the local clockwork rewinds, unequal masses cannot trigger an eclipse", () => {
  const s = E.start(7, 1, 1);
  C.init(s, 2);
  s.b.tide = 160;
  Object.assign(s.b.trial, { left: 4, right: 3 });
  E.tick(s, [0, 0]);
  assert.equal(s.b.wait, 0);
  C.projectile(s, { x: 6, y: 1, i: 1 }, () => {});
  E.tick(s, [0, 0]);
  assert.ok(s.b.wait);
  const t = s.t;
  for (let j = 0; j < 81; j++) E.tick(s, [0, 0]);
  assert.equal(s.t, t + 81);
  assert.equal(s.b.tide, 0);
  assert.ok(E.terrain(s)[1][2] > 2);
  assert.equal(E.terrain(s)[3][4], false);
});
test("The sky rejects grounded shots and catches a fall without consuming a phase", () => {
  const s = E.start(9, 1, 1);
  const o = C.targets(s)[1];
  assert.equal(
    C.projectile(s, { ...o, air: false }, () => {}),
    false,
  );
  assert.equal(
    C.projectile(s, { ...o, air: true }, () => {}),
    true,
  );
  s.p[0].y = -4;
  E.tick(s, [0, 0]);
  assert.ok(s.p[0].y >= 0);
  assert.equal(s.deaths, 0);
});
test("The last mould requires a second locked blow and water before the deadline", () => {
  const s = E.start(3, 1, 1);
  C.init(s, 2);
  s.p[0].x = 9;
  C.projectile(s, { x: 9, y: 1, i: 0 }, () => {});
  while (s.t < 400 && !s.b.double) E.tick(s, [0, 0]);
  assert.ok(s.b.double && !s.b.trial.stamp);
  s.p[0].x = 0;
  while (s.t < 620 && !s.b.trial.stamp) E.tick(s, [0, 0]);
  assert.ok(s.b.trial.stamp && s.b.wait > 0);
  C.projectile(s, { x: 9, y: 1, i: 1 }, () => {});
  E.tick(s, [0, 0]);
  assert.equal(s.b.step, 1);
});
test("One held grip cannot answer both knocks", () => {
  const s = E.start(11, 1, 1);
  C.init(s, 3);
  for (let j = 0; j < 115; j++) E.tick(s, [8, j % 10 ? 8 : 0]);
  assert.ok(s.b.step < 2 && !s.won);
});
test.describe("Cooperative transport", { concurrency: true }, () => {
  for (const level of ids)
    test(
      E.guardians[level >> 1] +
        " • two sockets, pause on warning, rejoin, finish and save once",
      { timeout: 175000 },
      async (t) => {
        // Load the real room transport with only the arena spawn substituted in this test process.
        const original = E.start;
        const entrance = "arrival" + (level >> 1),
          exit = "return" + (level >> 1);
        const path = require.resolve("../element-live"),
          old = require.cache[path];
        let attach;
        try {
          delete require.cache[path];
          E.start = () => original(level, 1, 1);
          attach = require(path);
        } finally {
          E.start = original;
          if (old) require.cache[path] = old;
          else delete require.cache[path];
        }
        const server = require("node:http").createServer(),
          io = new (require("socket.io").Server)(server);
        let saves = 0;
        const stop = attach(io, {
          socketAccount: async (c) => ({
            id: c.handshake.auth.id,
            username: "test",
          }),
          database: async () => ({
            query: async (sql) => {
              if (sql.startsWith("INSERT INTO kekip_temple")) saves++;
              return { rows: [] };
            },
          }),
        });
        const sockets = [];
        t.after(() => {
          stop();
          sockets.forEach((c) => c.close());
          io.close();
        });
        await new Promise((r) => server.listen(0, "127.0.0.1", r));
        const wait = async (fn) => {
          for (let i = 0; i < 8500; i++) {
            if (fn()) return;
            await new Promise((r) => setTimeout(r, 18));
          }
          assert.fail(fn.toString());
        };
        function join(id, room) {
          const c = require("socket.io-client").io(
            "http://127.0.0.1:" + server.address().port + "/element",
            { forceNew: true, auth: { id } },
          );
          sockets.push(c);
          c.on("state", (s) => (c.game = s));
          c.on("lobby", (r) => (c.room = r));
          c.emit("join", room, "gece", 0);
          return c;
        }
        const a = join("A");
        await wait(() => a.room);
        let b = join("B", a.room.code);
        await wait(() => b.room);
        for (const c of [a, b]) c.emit("control", "ready");
        await wait(() => a.room.running);
        for (const c of [a, b]) c.emit("control", "loaded");
        await wait(() => a.game && b.game);
        assert.equal(a.game.story.cut, entrance);
        a.emit("control", "skip", entrance);
        await wait(() => b.game.story.votes === 1);
        b.emit("control", "skip", entrance);
        const play = setInterval(() => {
          if (a.game.story.cut) return;
          for (const c of [a, b])
            if (c.connected && c.room)
              c.emit("control", "input", P(a.game, c.room.seat));
        }, 26);
        t.after(() => clearInterval(play));
        await wait(() => a.game.b.warn);
        b.close();
        await wait(() => !a.room.players[1].online);
        const held = a.game;
        await new Promise((r) => setTimeout(r, 165));
        assert.equal(held.t, a.game.t);
        b = join("B", a.room.code);
        await wait(() => b.room);
        b.emit("control", "loaded");
        await wait(() => b.game);
        assert.equal(b.game.b.tx, held.b.tx);
        assert.equal(b.game.b.serial, held.b.serial);
        await wait(
          () => a.game.story.cut === exit && b.game.story.cut === exit,
        );
        assert.equal(saves, 0);
        assert.deepEqual(a.game.b, b.game.b);
        assert.equal(a.game.b.hp, 0);
        for (const c of [a, b]) c.emit("control", "skip", exit);
        await wait(() => a.game.won && b.game.won && a.room.saved);
        assert.equal(saves, 1);
      },
    );
});
test("Wrong echo rewinds just the answer and a nearby helper breaks the ice shell", () => {
  const s = E.start(5, 1, 1);
  C.init(s, 2);
  s.b.trial.cursor = 1;
  const wrong = C.targets(s).find((o) => !o.lit);
  C.projectile(s, { ...wrong, i: 0 }, () => {});
  assert.equal(s.b.trial.cursor, 0);
  assert.equal(s.b.phase, 2);
  s.b.chill[0] = 180;
  E.tick(s, [26, 8]);
  assert.equal(s.p[0].x, -0.7);
  assert.equal(s.shots.length, 0);
  E.tick(s, [26, 8]);
  assert.equal(s.b.chill[0], 0);
  assert.equal(s.rescues, 1);
});
test("Early cooling undoes the hot mould without giving a stamp", () => {
  const s = E.start(3, 1, 1);
  for (const i of [0, 1]) C.projectile(s, { i, x: -9, y: 1 }, () => {});
  assert.equal(s.b.trial.hot, 0);
  assert.equal(s.b.trial.stamp, 0);
  assert.equal(s.b.hp, 3);
});
test("The tether stops if one end is dropped, the final note needs continuous contact", () => {
  const s = E.start(11, 1, 1);
  s.b.thread = true;
  s.b.trial.prints = [0, 1];
  for (const o of C.targets(s)) s.p[o.i].x = o.x;
  for (let j = 0; j < 10; j++) E.tick(s, [8, 8]);
  assert.ok(s.b.progress > 0);
  for (let j = 0; j < 10; j++) E.tick(s, [8, 0]);
  const u = s.b.progress;
  E.tick(s, [8, 0]);
  assert.equal(s.b.progress, u);
  const final = E.start(11, 1, 1);
  C.init(final, 3);
  for (const key of [0, 8, 0, 8, 0, 8]) E.tick(final, [key, key]);
  for (let j = 0; j < 52; j++) E.tick(final, [8, 8]);
  assert.ok(final.b.progress > 0.45);
  E.tick(final, [8, 0]);
  E.tick(final, [8, 0]);
  assert.equal(final.b.progress, 0);
  assert.equal(final.b.hp, 1);
});
