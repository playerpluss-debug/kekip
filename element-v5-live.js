const { randomBytes } = require("node:crypto");
const simulation = Promise.all([
  import("./public/element/v5/story.mjs"),
  import("./public/element/v5/world.mjs"),
]);
const neutral = () => ({
  x: 0,
  z: 0,
  use: false,
  jump: false,
  dash: false,
  swap: false,
  press: false,
});
function frame(room) {
  const { t, players, duet, raft, solids } = room.state;
  return {
    t,
    players,
    duet,
    z: raft.z,
    tale: room.state.tale,
    extra: room.state.tale ? [] : solids.slice(room.base),
  };
}
module.exports = function attach(
  io,
  accounts,
  { grace = 90000, authMs = 60000 } = {},
) {
  const ns = io.of("/element-v5"),
    rooms = new Map(),
    owners = new Map();
  ns.use(async (s, next) => {
    try {
      const user = await accounts.socketAccount(s);
      if (user?.id == null || user.onboarded === false) throw Error();
      s.data.owner = String(user.id);
      s.data.name = String(user.username || user.displayName || "Oyuncu").slice(
        0,
        32,
      );
      await simulation;
      next();
    } catch {
      next(Error("City oturumu gerekli."));
    }
  });
  function remove(r) {
    rooms.delete(r.code);
    for (const p of r.seats) {
      owners.delete(p.id);
      p.socket?.emit("ended");
    }
  }
  function sync(r) {
    r.active =
      r.launched &&
      r.seats.length === 2 &&
      r.seats.every((p) => p.socket && p.loaded && p.ready);
    if (r.active) r.started = true;
    r.last = performance.now();
    r.debt = 0;
    for (const p of r.seats) {
      p.input = neutral();
      p.socket?.emit("room", {
        code: r.code,
        mode: r.mode,
        seat: p.role,
        offer: r.offer ? (r.offer === p.id ? "sent" : "received") : null,
        host: p === r.seats[0],
        launched: !!r.launched,
        crew: r.seats.map((v) => ({
          name: v.name,
          role: v.role,
          online: !!v.socket,
          ready: v.ready,
        })),
        active: r.active,
        online: r.seats.filter((v) => v.socket).length,
        ready: p.ready,
        loaded: p.loaded,
        started: !!r.started,
      });
      p.socket?.emit("state", frame(r));
    }
  }
  ns.on("connection", async (s) => {
    const [{ story, selectable }, { world }] = await simulation;
    if (!s.connected) return;
    const id = s.data.owner;
    let room,
      seat,
      budget = 90,
      reset = Date.now();
    const valid = () =>
      room && rooms.get(room.code) === room && seat.socket === s;
    const auth = setInterval(async () => {
      try {
        const a = await accounts.socketAccount(s);
        if (a?.id != null && String(a.id) === id && a.onboarded !== false)
          return;
      } catch {}
      s.disconnect();
    }, authMs);
    auth.unref();
    s.on("disconnect", () => {
      clearInterval(auth);
      if (!valid()) return;
      seat.socket = null;
      seat.until = Date.now() + grace;
      seat.loaded = false;
      if (!room.launched) seat.ready = false;
      sync(room);
    });
    s.use((_, next) => {
      if (Date.now() - reset >= 1000) {
        budget = 90;
        reset = Date.now();
      }
      if (--budget < 0) return s.disconnect();
      next();
    });
    s.on("enter", (request, reply) => {
      if (typeof reply !== "function" || room) return;
      const code = request?.code,
        mode = request?.mode;
      if (typeof code !== "string" || (code && !/^[A-F0-9]{10}$/.test(code)))
        return reply({ error: "Davet kodunu kontrol et." });
      if (!selectable(mode, request?.chapter))
        return reply({ error: "Yalnız Kopuk Halat açık." });
      let r = owners.get(id);
      if (r && code && r.code !== code)
        return reply({ error: "Önce mevcut odana dönüp odadan çık." });
      if (!r && code) {
        r = rooms.get(code);
        if (!r) return reply({ error: "Lobi kapalı veya kod hatalı." });
        if (r.seats.length >= 2) return reply({ error: "Lobi dolu." });
      }
      if (!r) {
        if (rooms.size >= 100) return reply({ error: "Lobi kapasitesi dolu." });
        const state = story(world(), mode - 3);
        state.singleChapter = true;
        let key;
        do {
          key = randomBytes(5).toString("hex").toUpperCase();
        } while (rooms.has(key));
        r = {
          code: key,
          mode,
          state,
          base: state.solids.length,
          seats: [],
          created: Date.now(),
        };
        rooms.set(key, r);
      }
      let p = r.seats.find((v) => v.id === id);
      if (p?.socket)
        return reply({ error: "Hesabın başka bir pencerede oyunda." });
      if (!p) {
        p = {
          id,
          name: s.data.name,
          role: r.seats.length ? 1 - r.seats[0].role : 0,
          ready: false,
        };
        r.seats.push(p);
        owners.set(id, r);
      }
      room = r;
      seat = p;
      Object.assign(p, { socket: s, loaded: false, seq: -1 });
      reply({ code: r.code, mode: r.mode, seat: p.role });
      sync(r);
    });
    s.on("leave", (reply) => {
      if (typeof reply === "function") reply(true);
      if (valid()) remove(room);
    });
    s.on("role", (role) => {
      if (
        !valid() ||
        room.launched ||
        ![0, 1].includes(role) ||
        role === seat.role
      )
        return;
      // Selecting an occupied role requires the partner to accept the exchange.
      const other = room.seats.find((v) => v !== seat);
      if (other && room.offer !== other.id) {
        room.offer = seat.id;
        room.seats.forEach((v) => (v.ready = false));
      } else {
        seat.role = role;
        if (other) other.role = 1 - role;
        room.offer = null;
        room.seats.forEach((v) => (v.ready = false));
      }
      sync(room);
    });
    s.on("ready", () => {
      if (!valid() || room.launched) return;
      room.offer = null;
      seat.ready = !seat.ready;
      sync(room);
    });
    s.on("launch", () => {
      if (
        !valid() ||
        room.launched ||
        room.seats[0] !== seat ||
        room.seats.length !== 2 ||
        !room.seats.every((v) => v.socket && v.ready)
      )
        return;
      room.launched = true;
      sync(room);
    });
    s.on("loaded", () => {
      if (valid() && room.launched && !seat.loaded) {
        seat.loaded = true;
        sync(room);
      }
    });
    s.on("lobby", () => {
      if (!valid() || !room.launched) return;
      room.state = story(world(), room.mode - 3);
      room.state.singleChapter = true;
      room.started = room.launched = room.active = false;
      room.created = Date.now();
      for (const v of room.seats) {
        v.ready = v.loaded = false;
        v.socket?.emit("lobby", room.code);
      }
    });
    s.on("input", (v) => {
      if (
        !valid() ||
        !room.active ||
        !Number.isSafeInteger(v?.seq) ||
        v.seq <= seat.seq
      )
        return;
      if (
        !Number.isFinite(v.x) ||
        !Number.isFinite(v.z) ||
        Math.hypot(v.x, v.z) > 1.415
      )
        return;
      seat.seq = v.seq;
      seat.seen = performance.now();
      const k = seat.input;
      k.x = v.x;
      k.z = v.z;
      k.use = v.use === true;
      for (const key of ["press", "jump", "dash", "swap"])
        k[key] ||= v[key] === true;
    });
  });
  let tick;
  simulation.then(([, m]) => (tick = m.tick));
  const timer = setInterval(() => {
    const now = performance.now(),
      date = Date.now();
    for (const r of rooms.values()) {
      if (
        r.seats.some((p) => !p.socket && p.until <= date) ||
        (!r.started && date - r.created > 600000)
      ) {
        remove(r);
        continue;
      }
      if (!r.active || r.state.tale.finished) continue;
      r.debt += Math.min(150, now - r.last);
      r.last = now;
      while (r.debt >= 1000 / 60) {
        r.debt -= 1000 / 60;
        const inputs = [];
        for (const p of r.seats)
          inputs[p.role] = now - p.seen > 350 ? (p.input = neutral()) : p.input;
        tick(r.state, inputs);
        for (const k of inputs) k.jump = k.dash = k.swap = k.press = false;
        if (r.state.t % 3 === 0 || r.state.tale.finished) {
          const data = frame(r);
          for (const p of r.seats) {
            const transport = r.state.tale.finished
              ? p.socket
              : p.socket.volatile;
            transport.emit("state", data);
          }
          if (r.state.tale.finished) break;
        }
      }
    }
  }, 1000 / 60);
  timer.unref();
  return () => {
    clearInterval(timer);
    for (const r of rooms.values()) remove(r);
  };
};
