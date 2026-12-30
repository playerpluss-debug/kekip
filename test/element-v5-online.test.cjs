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
    c.enter = (code = "", mode = 0) =>
      c.timeout(2000).emitWithAck("enter", { code, mode });
    c.load = () => c.emit("loaded").emit("ready");
    await Promise.race([
      once(c, "connect"),
      once(c, "connect_error").then(() => (c.denied = true)),
    ]);
    return c;
  }
  async function pair(mode = 0) {
    const a = await connect("A"),
      b = await connect("B");
    const { code } = await a.enter("", mode);
    await b.enter(code);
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
  a.load();
  b.emit("ready");
  await wait(90);
  assert.equal(a.state.t, 0);
  assert.equal(a.room.active, false);
  b.load();
  await until(() => a.state.t > 0);
  assert.ok((await (await connect("C")).enter(code)).error);
});
test("sequence, invalid axes, forged seat, power and result fields", async (t) => {
  const { pair } = await setup(t),
    { a, b } = await pair();
  a.emit("input", { seq: 9, x: 1, z: 0, seat: 1, stage: 4, fire: 1, y: 90 });
  a.emit("input", { seq: 9, x: -1, z: 0, swap: true });
  a.emit("input", { seq: 10, x: 200, z: 0, swap: true });
  await until(() => b.state.players[0].x > -0.6);
  assert.equal(b.state.players[1].x, 1);
  assert.equal(b.state.duet.fire, 0);
  assert.equal(b.state.duet.stage, 0);
  await until(() => a.state.players[0].vx === 0);
});
for (const fire of [0, 1])
  test("shared steam, checkpoint and swap, fire " + fire, async (t) => {
    const { pair } = await setup(t),
      { a, b } = await pair(fire),
      F = [a, b][fire],
      W = [b, a][fire];
    let seq = 0;
    const hold = setInterval(
      () => W.emit("input", { x: 0, z: 0, use: true, seq: ++seq }),
      45,
    );
    t.after(() => clearInterval(hold));
    await until(() => F.state.duet.charge >= 24);
    F.emit("input", { x: 0, z: 0, press: true, seq: 1 });
    await until(() => a.state.duet.stage === 1 && b.state.duet.stage === 1);
    clearInterval(hold);
    F.emit("input", { x: 0, z: 0, swap: true, seq: 2 });
    await until(() => b.state.duet.fire !== fire && a.state.duet.fire !== fire);
    assert.deepEqual(a.state.duet.checkpoint, [1, 1]);
    assert.equal(b.room.seat, 1);
  });
test("rejoin after disconnect freezes both seats and rejects outsiders", async (t) => {
  const { pair, connect } = await setup(t),
    { a, b, code } = await pair(2);
  b.disconnect();
  await until(() => !a.room.active);
  const old = a.state.t;
  await wait(150);
  assert.equal(a.state.t, old);
  assert.ok((await (await connect("third")).enter(code)).error);
  const back = await connect("B"),
    r = await back.enter();
  assert.equal(r.seat, 1);
  assert.equal(r.mode, 2);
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
for (const fire of [0, 1])
  test("two devices finish the shared course, fire " + fire, async (t) => {
    const { pair } = await setup(t),
      { a, b } = await pair(fire);
    const clients = [a, b],
      seq = [0, 0],
      held = [{}, {}];
    function send(i, fields = {}) {
      clients[i].emit("input", {
        seq: ++seq[i],
        x: 0,
        z: 0,
        ...held[i],
        ...fields,
      });
    }
    const heartbeat = setInterval(() => {
      send(0);
      send(1);
    }, 90);
    t.after(() => clearInterval(heartbeat));
    const both = (fn) => until(() => clients.every((c) => fn(c.state.duet)));
    async function charge(i) {
      held[i] = { use: true };
      send(i);
      await both((d) => d.charge >= 32);
      send(1 - i, { press: true });
      await both((d) => d.charge === 0);
      held[i] = {};
      send(i);
    }
    async function cast(n) {
      held[fire] = { use: true };
      send(fire);
      await both((d) => d.clock >= 37);
      send(1 - fire, { press: true });
      await both((d) => d.count === n);
      held[fire] = {};
      send(fire);
    }
    async function go(i, x, z) {
      const c = clients[i];
      await until(() => {
        const p = c.state.players[i],
          dx = x - p.x,
          dz = z - p.z;
        const dist = Math.hypot(dx, dz);
        held[i] = { x: dx / Math.max(1, dist), z: dz / Math.max(1, dist) };
        if (dist < 0.28) {
          held[i] = {};
          send(i);
          return true;
        }
        return false;
      });
    }
    await charge(1 - fire);
    await both((d) => d.stage === 1);
    for (const n of [1, 2, 3]) await cast(n);
    await Promise.all(
      clients.map(async (_, i) => {
        await go(i, 2, 6);
        await go(i, 0.6, 3);
        await go(i, -0.8, 1);
        await go(i, -3 + i * 2, -2);
      }),
    );
    await both((d) => d.stage === 2 && d.ready.every(Boolean));
    await charge(fire);
    await until(() => a.state.players[1 - fire].floor === "catch");
    send(1 - fire, { press: true });
    await both((d) => d.rope);
    await go(fire, -1, -3);
    await go(fire, -1, -8.6);
    await go(fire, -1 + fire * 2, -11);
    await both((d) => d.stage === 3 && d.ready.every(Boolean));
    await cast(1);
    await charge(1 - fire);
    await both((d) => d.stage === 4);
    assert.deepEqual(a.state.extra, b.state.extra);
    assert.equal(a.state.extra.length, 4);
  });

for (const mode of [5, 6]) {
  test("garden room shares chapter, roles and deck " + mode, async (t) => {
    const { pair } = await setup(t);
    const { a, b } = await pair(mode);
    for (const peer of [a, b]) {
      assert.equal(peer.state.tale.chapter, 8);
      assert.equal(peer.state.tale.fire, mode - 5);
      assert.ok(peer.state.players.every((p) => p.floor === "root"));
    }
  });
}

test("host can select a chapter, never a result, step or guest override", async (t) => {
  const { connect } = await setup(t);
  const host = await connect("host"),
    guest = await connect("guest");
  for (const chapter of [7, 11, -1, 8, 2.5, "4"]) {
    const reply = await host.emitWithAck("enter", {
      mode: 3,
      code: "",
      chapter,
    });
    assert.ok(reply.error);
  }
  const { code } = await host.emitWithAck("enter", {
    mode: 3,
    code: "",
    chapter: 4,
    step: 15,
  });
  await guest.emitWithAck("enter", { code, chapter: 5 });
  host.load();
  guest.load();
  await until(() => host.state?.t > 0 && guest.state?.t > 0);
  for (const p of [host, guest]) {
    assert.equal(p.state.tale.chapter, 4);
    assert.equal(p.state.tale.step, 0);
  }
});

test("online burst is one shot and stays on its seat", async (t) => {
  const { pair } = await setup(t);
  const { a, b } = await pair(3);
  a.emit("input", { seq: 1, x: 1, z: 0, dash: true });
  await until(() => b.state?.players[0].cooldown > 0);
  assert.equal(b.state.players[1].cooldown, 0);
  await until(() => a.state?.players[0].cooldown === 0);
  assert.equal(a.state.players[0].dash, 0);
});

test("online swap selects the power on the server", async (t) => {
  const { pair } = await setup(t);
  const { a, b } = await pair(3);
  const send = (seq, v) => {
    for (const peer of [a, b]) peer.emit("input", { seq, x: 0, z: 0, ...v });
  };
  a.emit("input", { seq: 1, x: 0, z: 0, swap: true });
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
    for (const [seat, c] of [a, guest].entries())
      c.emit("input", { ...pilot(c.state, seat), seq: ++seq });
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
      () => a.state.tale.chapter === 13 && guest.state.tale.chapter === 13,
    );
  } finally {
    clearInterval(loop);
  }
});
test("Roots room keeps the assigned role on rejoin",async t=>{
 const {connect,pair}=await setup(t);
 const {a,b}=await pair(9);
 assert.equal(b.state.tale.chapter,18);
 a.emit("input",{seq:1,x:0,z:0,swap:true});
 await until(()=>b.state.tale.fire===1);
 b.disconnect();
 await until(()=>!a.room.active);
 const resumed=await connect("B");
 assert.equal((await resumed.enter()).seat,1);
 resumed.load();
 await until(()=>resumed.state?.tale?.chapter===18);
 assert.equal(resumed.state.tale.fire,1)
})
