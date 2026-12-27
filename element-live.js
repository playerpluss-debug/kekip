const Story = require("./public/element/story");
const { randomBytes } = require("node:crypto");
const {
  levels,
  start,
  tick,
  checkpoint,
  resume,
} = require("./public/element/engine");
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
  // Per-pair, per-course bookmarks are independent from permanent medals.
  // Serialize writes so a delayed boundary cannot revive a finished course.
  let schema;
  async function archive() {
    const db = await accounts.database();
    schema ??= db
      .query(
        `CREATE TABLE IF NOT EXISTS kekip_element_marks(
      owner text, stage int, mode int, mark jsonb,
      PRIMARY KEY(owner,stage,mode))`,
      )
      .catch((e) => {
        schema = null;
        throw e;
      });
    await schema;
    return db;
  }
  const key = (r) => r.level * 3 + r.mode;
  function bookmark(r, mark) {
    const owner = pair(r),
      { level, mode } = r;
    r.marks[key(r)] = mark;
    r.writing = Promise.resolve(r.writing)
      .then(async () => {
        const db = await archive();
        if (mark)
          await db.query(
            `INSERT INTO kekip_element_marks VALUES ($1,$2,$3,$4)
        ON CONFLICT(owner,stage,mode) DO UPDATE SET mark=excluded.mark`,
            [owner, level, mode, JSON.stringify(mark)],
          );
        else
          await db.query(
            "DELETE FROM kekip_element_marks WHERE owner=$1 AND stage=$2 AND mode=$3",
            [owner, level, mode],
          );
      })
      .catch(() => {
        for (const x of r.players)
          x.socket?.emit(
            "notice",
            "Kontrol noktası yalnızca bu odada saklandı.",
          );
      });
    return r.writing;
  }
  function lobby(r) {
    for (const v of r.players)
      v.socket?.emit("lobby", {
        code: r.code,
        seat: v.seat,
        level: r.level,
        mode: r.mode,
        team: r.team,
        checkpoint: r.marks[key(r)]?.room || 0,
        restart: !!r.restart,
        syncing: !!r.syncing,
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
      if (r.marks[key(r)]) await bookmark(r, null);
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
    let inputSequence = -1;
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
              marks: {},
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
          if (r.players.length === 2) r.syncing = true;
        } else v = r.players.find((x) => x.a.id === a.id);
        v.socket?.emit("closed");
        if (r.game) for (const x of r.players) x.keys = x.edges = 0;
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
        if (r.syncing && !r.reading && v === r.players[1]) {
          r.reading = true;
          try {
            r.team = clean(await records(db, [pair(r)]), pair(r));
            const result = await (
              await archive()
            ).query("SELECT mark FROM kekip_element_marks WHERE owner=$1", [
              pair(r),
            ]);
            for (const { mark } of result.rows)
              if (
                mark &&
                levels[mark.id] &&
                [0, 1, 2].includes(mark.mode) &&
                resume(mark.id, mark.mode, mark)
              )
                r.marks[mark.id * 3 + mark.mode] = mark;
          } catch {
            warn("İkili kayıt okunamadı. Kişisel yıldızlar korunuyor.");
          } finally {
            r.reading = r.syncing = false;
            lobby(r);
          }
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
        if (
          !Number.isInteger(n) ||
          n < 0 ||
          n > 65535 ||
          !r.game ||
          r.game.won ||
          r.players.some((x) => x.pause || !x.loaded || !x.socket)
        )
          return;
        // Ordered Socket.IO remains compatible with older clients. Once this
        // socket sends stamped controls it cannot fall back to unnumbered ones.
        if (m !== undefined || inputSequence >= 0) {
          if (
            !Number.isSafeInteger(m?.seq) ||
            m.seq <= inputSequence ||
            !Number.isSafeInteger(m.tick) ||
            m.tick > r.game.t ||
            r.game.t - m.tick > 36 ||
            m.room !== r.game.room ||
            m.level !== r.game.id
          )
            return;
          inputSequence = m.seq;
        }
        if (n & 16 && !(v.keys & 16)) v.bearing = n & 65408;
        v.edges = (v.edges || 0) | (n & 28 & ~v.keys);
        v.keys = n & 65535;
        v.at = now;
        return;
      }
      if (op === "leave") return close(r);
      if (r.game?.won && !["loaded", "back", "save"].includes(op)) return;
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
      if (op === "loaded" && r.game && !v.loaded) {
        v.loaded = true;
        s.emit("state", r.game);
      } else if (op === "pause" && r.game && v.loaded && v.pause !== !!n) {
        v.pause = !!n;
        for (const x of r.players) x.keys = x.edges = 0;
      } else if (op === "save" && r.game?.won && r.saved === false) {
        r.saved = null;
        void save(r);
        return;
      } else if (op === "back" && r.game?.won && r.saved) {
        r.game = null;
        r.restart = false;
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
        r.restart = false;
        r.level = n;
        r.mode = m;
        r.players.forEach((x) => (x.ready = false));
      } else if (op === "restart" && v === r.players[0] && r.marks[key(r)]) {
        r.restart = !r.restart;
        r.players.forEach((x) => (x.ready = false));
      } else if (op === "ready" && !r.syncing) {
        v.ready = !v.ready;
        if (
          r.players.length === 2 &&
          r.players.every((x) => x.socket && x.ready)
        ) {
          const saved = !r.restart && resume(r.level, r.mode, r.marks[key(r)]);
          r.game = Story.start(saved || start(r.level, r.mode));
          r.saved = null;
          r.players.forEach((x) => (x.keys = x.edges = 0));
        }
      } else return;
      r.touched = now;
      lobby(r);
    });
    s.on("disconnect", () => {
      if (v?.socket === s) {
        // Releasing a lost key must not synthesize a charged attack on resume.
        if (r.game) for (const p of r.game.p) p.hold = p.tapDir = 0;
        v.socket = null;
        v.ready = v.loaded = false;
        for (const x of r.players) x.keys = x.edges = 0;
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
        } else if (r.game.p[x.seat].hold) {
          r.game.p[x.seat].hold = 0;
        }
        x.edges = 0;
      }
      const cut = r.game.story?.cut,
        room = r.game.room;
      Story.step(r.game, keys, tick);
      if (room !== r.game.room) void bookmark(r, checkpoint(r.game));
      const changed = cut !== r.game.story?.cut || room !== r.game.room;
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
