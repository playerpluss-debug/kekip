const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(fn) {
  for (let i = 0; i < 300; i++) {
    if (fn()) return;
    await wait(10);
  }
  assert.fail(String(fn));
}
async function setup(t, options = {}) {
  const server = require("node:http").createServer(),
    io = new (require("socket.io").Server)(server);
  const sockets = [],
    banned = new Set();
  const stop = require("../element-v5-live")(
    io,
    {
      socketAccount: async (s) => {
        const id = s.handshake.auth.id;
        return id && !banned.has(id) ? { id, onboarded: id !== "new" } : null;
      },
    },
    options,
  );
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  t.after(() => {
    for (const c of sockets) c.disconnect();
    stop();
    io.close();
  });
  async function connect(id) {
    const c = require("socket.io-client").io(
      "http://127.0.0.1:" + server.address().port + "/element-v5",
      {
        auth: { id },
        forceNew: true,
        reconnection: false,
        transports: ["websocket"],
      },
    );
    sockets.push(c);
    c.on("room", (v) => (c.room = v));
    c.on("state", (v) => (c.state = v));
    c.enter = (code = "", mode = 7) =>
      c.timeout(2000).emitWithAck("enter", { code, mode });
    c.load = () => c.emit("loaded");
    await Promise.race([
      once(c, "connect"),
      once(c, "connect_error").then(() => (c.denied = true)),
    ]);
    return c;
  }
  async function pair(mode = 7) {
    const a = await connect("A"),
      b = await connect("B");
    const { code } = await a.enter("", mode);
    await b.enter(code);
    a.emit("ready");
    b.emit("ready");
    await until(
      () => a.room?.crew.every((v) => v.ready) && a.room.crew.length === 2,
    );
    a.emit("launch");
    await until(() => b.room?.launched);
    a.load();
    b.load();
    await until(() => a.state?.t > 0 && b.state?.t > 0);
    return { a, b, code };
  }
  return { connect, pair, banned };
}
test("no guest or incomplete City profile", async (t) => {
  const { connect } = await setup(t);
  for (const id of [null, "new"]) assert.ok((await connect(id)).denied);
});
test("readiness requires both models and two distinct owners", async (t) => {
  const { connect } = await setup(t),
    a = await connect("A"),
    { code } = await a.enter();
  assert.ok((await (await connect("A")).enter(code)).error);
  const b = await connect("B");
  await b.enter(code);
  a.emit("ready");
  b.emit("ready");
  await until(
    () => a.room?.crew.length === 2 && a.room.crew.every((v) => v.ready),
  );
  b.emit("launch");
  await wait(80);
  assert.ok(!a.room.launched);
  b.emit("role", 0);
  await until(() => a.room.offer === "received");
  a.emit("role", 1);
  await until(() => a.room.seat === 1 && b.room.seat === 0);
  a.emit("ready");
  b.emit("ready");
  await until(() => a.room.crew.every((v) => v.ready));
  a.emit("launch");
  await until(() => b.room.launched);
  a.load();
  await wait(90);
  assert.equal(a.state.t, 0);
  b.load();
  await until(() => a.state.t > 0);
  assert.ok((await (await connect("C")).enter(code)).error);
  b.emit("input", { seq: 1, x: 1, z: 0, jump: true });
  await until(() => a.state.players[0].aerial);
  assert.ok(!a.state.players[1].aerial);
  const returned = once(a, "lobby");
  b.emit("lobby");
  assert.equal((await returned)[0], code);
});
test("all retired room modes and chapter overrides rejected", async (t) => {
  const { connect } = await setup(t),
    c = await connect("A");
  for (const mode of [0, 1, 2, 3, 4, 5, 6, 9, 10])
    assert.ok((await c.enter("", mode)).error);
  for (const chapter of [0, 11, 13, 14, 15, 16, 17, 18])
    assert.ok(
      (await c.emitWithAck("enter", { code: "", mode: 7, chapter })).error,
    );
});
test("rejoin after disconnect freezes both seats and rejects outsiders", async (t) => {
  const { pair, connect } = await setup(t),
    { a, b, code } = await pair(7);
  b.disconnect();
  await until(() => !a.room.active);
  const old = a.state.t;
  await wait(150);
  assert.equal(a.state.t, old);
  assert.ok((await (await connect("third")).enter(code)).error);
  const back = await connect("B"),
    r = await back.enter();
  assert.equal(r.seat, 1);
  assert.equal(r.mode, 7);
  back.load();
  await until(() => back.state.t > old && a.state.t > old);
  assert.ok(Math.abs(a.state.z - back.state.z) < 0.2);
});
test("expiry releases room and accounts", async (t) => {
  const { pair, connect } = await setup(t, { grace: 70 }),
    { a, b, code } = await pair();
  const end = once(a, "ended");
  b.disconnect();
  await end;
  const next = await connect("B");
  assert.ok((await next.enter(code)).error);
  assert.notEqual((await next.enter()).code, code);
});
test("revoked sessions cannot continue", async (t) => {
  const { pair, banned } = await setup(t, { authMs: 80 }),
    { a, b } = await pair();
  banned.add("B");
  await until(() => !b.connected && !a.room.active);
});
test("rate cap pauses simulation", async (t) => {
  const { pair } = await setup(t),
    { a, b } = await pair();
  for (let seq = 0; seq < 120; seq++) b.emit("input", { seq, x: 0, z: 0 });
  await until(() => !b.connected && !a.room.active);
});
test("late snapshots ignored, small errors converge, respawn snaps", async () => {
  const { reconcile } = await import("../public/element/v5/online.mjs"),
    { world } = await import("../public/element/v5/world.mjs");
  const s = world(),
    base = s.solids.length,
    data = { t: 4, players: structuredClone(s.players), z: -12, extra: [] };
  data.players[0].x = 0;
  reconcile(s, data, base, 0.02);
  const x = s.players[0].x;
  assert.ok(x > -1 && x < 0);
  reconcile(s, { ...data, t: 3 }, base, 0.1);
  assert.equal(s.players[0].x, x);
  data.players[0].deaths++;
  reconcile(s, data, base, 0.02);
  assert.equal(s.players[0].x, 0);
});
test("online burst is one shot and stays on its seat", async (t) => {
  const { pair } = await setup(t);
  const { a, b } = await pair(7);
  a.emit("input", { seq: 1, x: 1, z: 0, dash: true });
  await until(() => b.state?.players[0].cooldown > 0);
  assert.equal(b.state.players[1].cooldown, 0);
  await until(() => a.state?.players[0].cooldown === 0);
  assert.equal(a.state.players[0].dash, 0);
});

test("online swap selects the power on the server", async (t) => {
  const { pair } = await setup(t);
  const { a, b } = await pair(7);
  const send = (seq, v) => {
    for (const peer of [a, b]) peer.emit("input", { seq, x: 0, z: 0, ...v });
  };
  a.emit("input", { seq: 1, x: 0, press: true, z: 0, swap: true });
  await until(() => b.state.tale.fire === 1);
  send(2, { jump: true });
  await until(() => a.state.players.every((p) => p.aerial));
  send(3, { dash: true, fire: 0, power: 500 });
  await until(
    () => b.state.players[0].power < 0 && b.state.players[1].power > 0,
  );
  assert.ok(b.state.players[1].power <= 14);
  assert.ok(a.state.tale.fire === 1);
});

for (const mode of [7, 8])
  test("Net lift survives a reconnect, mode " + mode, async (t) => {
    const { pair, connect } = await setup(t);
    const { a, b } = await pair(mode);
    const { pilot } = await import("./tide-pilot.mjs");
    let seq = 0;
    const loop = setInterval(() => {
      for (const [i, c] of [a, b].entries())
        c.emit("input", { ...pilot(c.state, i), seq: ++seq });
    }, 33);
    try {
      await until(
        () => a.state.tale.dock.winch?.open && b.state.tale.dock.winch?.open,
      );
    } finally {
      clearInterval(loop);
    }
    b.disconnect();
    await until(() => !a.room.active);
    const back = await connect("B");
    assert.equal((await back.enter()).seat, 1);
    back.load();
    await until(() => back.state?.tale?.dock?.winch?.open);
    assert.equal(back.state.tale.dock.winch.turn, 30);
    assert.equal(back.state.tale.fire, mode - 7);
  });

test("Rejoin on the piston and in the gallery, then reconnect through the waterfall rescue", async (t) => {
  const { pair, connect } = await setup(t);
  const { a, b } = await pair(7);
  const { pilot } = await import("./tide-pilot.mjs");
  let seq = 0,
    guest = b;
  const loop = setInterval(() => {
    if (!guest?.state || !a.room.active) return;
    for (const [seat, c] of [a, guest].entries()) {
      const input = pilot(c.state, seat);
      // Both clients hold forward. Only fire also holds the interaction key.
      if (c.state.tale.dock.sluice?.stage === "push") {
        Object.assign(input, {x:0, z:-1, use:seat === c.state.tale.fire});
      }
      c.emit("input", { ...input, seq: ++seq });
    }
  }, 34);
  async function reach(fn, limit = 400) {
    for (let j = 0; j < limit; j++) {
      if (fn()) return;
      await wait(45);
    }
    assert.fail(
      JSON.stringify([
        a.state.tale.skiff ?? a.state.tale.dock,
        a.state.players.map((p) => [p.x, p.y, p.z, p.floor]),
      ]),
    );
  }
  try {
    await reach(() => a.state.tale.dock.sluice?.rise > 25);
    guest = null;
    b.disconnect();
    await until(() => !a.room.active);
    const stopped = a.state.t;
    await wait(100);
    assert.equal(a.state.t, stopped);
    const back = await connect("B");
    assert.equal((await back.enter()).seat, 1);
    back.load();
    await until(() => back.state?.tale?.dock?.sluice?.rise > 0);
    assert.equal(back.state.players[0].floor, "sluice0");
    guest = back;
    await reach(() => a.state.tale.gate && back.state.tale.gate);
    assert.equal(a.state.tale.dock.sluice.stage, "done");
    assert.equal(back.state.tale.dock.pins, 2);
    await reach(() => a.state.tale.dock.gallery?.phase === "cross");
    guest = null;
    back.disconnect();
    await until(() => !a.room.active);
    const again = await connect("B");
    assert.equal((await again.enter()).seat, 1);
    again.load();
    await until(() => again.state?.tale?.dock?.gallery?.phase === "cross");
    guest = again;
    await reach(() => a.state.tale.dock.gallery.phase === "raise");
    assert.equal(again.state.tale.dock.haul, 0);
    await reach(
      () =>
        a.state.tale.dock.gallery.phase === "clear" &&
        again.state.tale.dock.gallery.phase === "clear",
    );
    assert.equal(again.state.tale.dock.relay.round, 3);
    for (const phase of ["hook", "brake", "wave", "pull"]) {
      await reach(
        () => a.state.tale.skiff?.prism?.keeper.phase === phase,
        phase === "hook" ? 1800 : 400,
      );
      const client = guest;
      guest = null;
      client.disconnect();
      await until(() => !a.room.active);
      const frozen = a.state.tale.skiff.prism;
      const resumed = await connect("B");
      assert.equal((await resumed.enter()).seat, 1);
      resumed.load();
      await until(() => resumed.state?.tale?.skiff?.prism);
      assert.equal(resumed.state.tale.skiff.prism.step, frozen.step);
      guest = resumed;
    }
    await reach(
      () =>
        a.state.tale.finished &&
        guest.state.tale.finished &&
        a.state.tale.chapter === 12,
    );
  } finally {
    clearInterval(loop);
  }
});
test("forged seat and replay cannot steer the partner or choose progress", async (t) => {
  const { pair } = await setup(t);
  const { a, b } = await pair();
  const spawn = b.state.players[1].x;
  a.emit("input", {
    seq: 12,
    seat: 1,
    x: 1,
    z: 0,
    chapter: 18,
    finished: true,
    fire: 1,
    jump: true,
  });
  a.emit("input", { seq: 12, x: 0, z: 0, swap: true });
  a.emit("input", { seq: 13, x: 90, z: 0, swap: true });
  await until(() => b.state.players[0].aerial);
  assert.equal(b.state.players[1].x, spawn);
  assert.equal(b.state.tale.fire, 0);
  assert.equal(b.state.tale.chapter, 12);
  assert.ok(!b.state.tale.finished);
});
