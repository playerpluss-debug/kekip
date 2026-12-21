const Story = require("./public/element/story");
const { randomBytes } = require("node:crypto");
const { levels, start, tick } = require("./public/element/engine");
const pair = (room) => JSON.stringify(room.players.map((v) => v.a.id).sort());
async function records(db, owners, result) {
  await db.query(
    "CREATE TABLE IF NOT EXISTS kekip_temple(owner text, stage int, stars int, ticks int, secrets int, PRIMARY KEY(owner,stage))",
  );
  if (result) {
    await db.query(
      `INSERT INTO kekip_temple AS old SELECT x,$2,$3,$4,$5 FROM unnest($1::text[]) x ORDER BY x
 ON CONFLICT(owner,stage) DO UPDATE SET stars=greatest(old.stars,excluded.stars), ticks=least(old.ticks,excluded.ticks),secrets=old.secrets|excluded.secrets`,
      [
        owners,
        (result.id < 2 ? 300 : 200) + result.id,
        result.stars,
        result.t,
        result.secrets,
      ],
    );
  }
  return (
    await db.query(
      "SELECT owner,stage,stars,ticks,secrets FROM kekip_temple WHERE owner=ANY($1::text[])",
      [owners],
    )
  ).rows;
}
module.exports = function attach(io, accounts) {
  const ns = io.of("/element"),
    rooms = new Map(),
    byId = new Map();
  ns.use(async (s, next) => {
    try {
      s.data.user = await accounts.socketAccount(s);
      if (!s.data.user || s.data.user.onboarded === false) throw Error();
      next();
    } catch {
      next(Error("Önce KEKIP hesabına giriş yap."));
    }
  });
  function lobby(r) {
    for (const v of r.players)
      v.socket?.emit("lobby", {
        code: r.code,
        seat: v.seat,
        level: r.level,
        mode: r.mode,
        team: r.team,
        records: v.records,
        players: r.players.map(
          ({ seat, ch, ready, a, look, socket, loaded }) => ({
            seat,
            ch,
            ready,
            name: a.username,
            look,
            online: !!socket,
            loaded,
          }),
        ),
        running: !!r.game,
        saved: r.saved,
        paused: r.players.some((x) => x.pause),
      });
  }
  function close(r) {
    rooms.delete(r.code);
    for (const v of r.players) {
      byId.delete(v.a.id);
      v.socket?.emit("closed");
      v.socket = null;
    }
  }
  const clean = (rows, owner) =>
    require("./public/element/engine").progress(
      rows.filter((x) => x.owner === owner).map(({ owner, ...x }) => x),
    );
  async function save(r) {
    const ids = [...r.players.map((x) => x.a.id), pair(r)];
    try {
      const rows = await records(await accounts.database(), ids, r.game);
      r.players.forEach((v) => (v.records = clean(rows, v.a.id)));
      r.team = clean(rows, ids[2]);
      r.saved = true;
      lobby(r);
    } catch {
      r.saved = false;
      for (const v of r.players)
        v.socket?.emit("notice", "Kayıt başarısız. Tekrar kaydet.");
    }
  }
  ns.on("connection", (s) => {
    const a = s.data.user;
    const authTimer = setInterval(async () => {
      try {
        const current = await accounts.socketAccount(s);
        if (current?.id !== a.id || current.onboarded === false)
          s.disconnect(false);
      } catch {
        s.disconnect(false);
      }
    }, 60000);
    authTimer.unref();
    s.once("disconnect", () => clearInterval(authTimer));
    let r,
      v,
      busy = false,
      last = 0,
      budget = 0,
      stamp = 0;
    const valid = () =>
      v?.socket === s && s.connected && rooms.get(r.code) === r;
    const warn = (t) => s.emit("notice", t);
    s.on("join", async (code, ch, seat) => {
      if (busy || valid() || Date.now() - last < 1000) return;
      last = Date.now();
      busy = true;
      try {
        const db = await accounts.database();
        ch = ch === "golge" ? ch : "gece";
        const gear = await require("./home-wardrobe").read(db, a, ch);
        const rows = await records(db, [a.id]);
        if (!s.connected) return;
        r = byId.get(a.id);
        if (!r) {
          if (code) {
            r = typeof code === "string" && rooms.get(code);
            if (!r || r.players.length === 2)
              return warn("Oda bulunamadı veya dolu.");
          } else {
            if (rooms.size >= 100) return warn("Odalar dolu.");
            r = {
              code: randomBytes(6).toString("hex"),
              players: [],
              level: 0,
              mode: 0,
              team: [],
            };
            rooms.set(r.code, r);
          }
          v = {
            a,
            ch,
            seat: r.players.length ? 1 - r.players[0].seat : Number(seat === 1),
            look: {
              character: ch,
              saved: !!gear.saved,
              look: gear.saved ? gear.look : null,
            },
            records: clean(rows, a.id),
          };
          byId.set(a.id, r);
          r.players.push(v);
        } else v = r.players.find((x) => x.a.id === a.id);
        v.socket?.emit("closed");
        Object.assign(v, {
          socket: s,
          loaded: false,
          keys: 0,
          edges: 0,
          pause: false,
          ready: false,
        });
        r.touched = Date.now();
        lobby(r);
        if (r.players.length === 2) {
          r.team = clean(await records(db, [pair(r)]), pair(r));
          lobby(r);
        }
      } catch {
        warn("Hesap verilerine ulaşılamadı.");
      } finally {
        busy = false;
      }
    });
    s.on("control", (op, n, m) => {
      if (!valid()) return;
      const now = Date.now();
      if (now - stamp >= 1000) {
        stamp = now;
        budget = 0;
      }
      if (++budget > 80) return;
      if (r.game?.story?.cut) {
        if (
          op === "skip" &&
          r.players.every((x) => x.socket && x.loaded && !x.pause)
        )
          Story.vote(r.game, v.seat, n);
        if (["input", "skip", "signal"].includes(op)) return;
      }
      if (op === "input") {
        if (!Number.isInteger(n)) return;
        if (n & 16 && !(v.keys & 16)) v.bearing = n & 65408;
        v.edges = (v.edges || 0) | (n & 28 & ~v.keys);
        v.keys = n & 65535;
        v.at = now;
        return;
      }
      if (op === "leave") return close(r);
      if (
        op === "signal" &&
        r.game &&
        Number.isInteger(n) &&
        n >= 1 &&
        n <= 4
      ) {
        Object.assign(r.game.p[v.seat], { signal: 110, msg: n });
        return;
      }
      if (op === "loaded" && r.game) {
        v.loaded = true;
        s.emit("state", r.game);
      } else if (op === "pause" && r.game) {
        v.pause = !!n;
        v.keys = v.edges = 0;
      } else if (op === "save" && r.game?.won && r.saved === false) {
        r.saved = null;
        void save(r);
        return;
      } else if (op === "back" && r.game?.won && r.saved) {
        r.game = null;
        r.players.forEach((x) => (x.ready = x.loaded = x.pause = false));
      } else if (r.game) return;
      else if (op === "swap") {
        r.players.forEach((x) => {
          x.seat = 1 - x.seat;
          x.ready = false;
        });
      } else if (
        op === "select" &&
        v === r.players[0] &&
        Number.isInteger(n) &&
        levels[n] &&
        [0, 1, 2].includes(m) &&
        (!n || v.records.some((x) => x.stage === n - 1))
      ) {
        r.level = n;
        r.mode = m;
        r.players.forEach((x) => (x.ready = false));
      } else if (op === "ready") {
        v.ready = !v.ready;
        if (
          r.players.length === 2 &&
          r.players.every((x) => x.socket && x.ready)
        ) {
          r.game = Story.start(start(r.level, r.mode));
          r.saved = null;
          r.players.forEach((x) => (x.keys = x.edges = 0));
        }
      } else return;
      r.touched = now;
      lobby(r);
    });
    s.on("disconnect", () => {
      if (v?.socket === s) {
        v.socket = null;
        v.ready = v.loaded = false;
        v.keys = v.edges = 0;
        r.touched = Date.now();
        lobby(r);
      }
    });
  });
  const timer = setInterval(() => {
    const now = Date.now();
    for (const r of rooms.values()) {
      if (now - r.touched > 900000) {
        close(r);
        continue;
      }
      if (
        !r.game ||
        r.game.won ||
        r.players.some((x) => !x.socket || !x.loaded || x.pause)
      )
        continue;
      const keys = [0, 0];
      for (const x of r.players) {
        if (now - x.at < 600) {
          keys[x.seat] = x.keys | x.edges;
          if (x.edges & 16 && !(x.keys & 16)) keys[x.seat] |= x.bearing;
        }
        x.edges = 0;
      }
      const cut = r.game.story?.cut;
      Story.step(r.game, keys, tick);
      const changed = cut !== r.game.story?.cut;
      if (changed) for (const v of r.players) v.keys = v.edges = 0;
      r.touched = now;
      if (
        changed ||
        (r.game.story?.cut ? r.game.story.age : r.game.t) % 3 === 0 ||
        r.game.won
      )
        for (const x of r.players) x.socket.emit("state", r.game);
      if (r.game.won) void save(r);
    }
  }, 1000 / 60);
  timer.unref();
  return () => clearInterval(timer);
};
