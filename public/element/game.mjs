import { chart } from "./atlas.mjs?v=echo5";
import {
  preview,
  draw,
  load,
  unload,
  screen,
  resize,
} from "./scene.mjs?v=echo5";
import { audio, mute, score, fx, silence } from "./audio.mjs?v=echo5";
const { levels, worlds, start, tick } = Temple;
const $ = (id) => document.getElementById(id),
  show = (id) =>
    ["intro", "game", "map"].forEach((n) => ($(n).hidden = n !== id));
let motion =
  localStorage.getItem("temple-camera") ??
  (matchMedia("(prefers-reduced-motion: reduce)").matches ? "0" : "1");
function cameraMode() {
  document.body.dataset.motion = motion;
  $("motion").textContent =
    motion === "1" ? "Kamera efektleri • Açık" : "Kamera efektleri • Kapalı";
}
$("motion").onclick = () => {
  motion = motion === "1" ? "0" : "1";
  localStorage.setItem("temple-camera", motion);
  cameraMode();
};
cameraMode();
let socket,
  r,
  s,
  local = false,
  ready = false,
  seat = 0,
  off = false,
  low = false,
  paused = false,
  loading = false,
  last = 0,
  acc = 0,
  timeout,
  sendAt = 0;
const tapped = [0, 0],
  pads = [0, 0],
  keys = [0, 0],
  tags = document.querySelectorAll("i"),
  sides = ["Ateş", "Su"];
function notice(t) {
  document.querySelector("output").textContent = t;
  clearTimeout(timeout);
  timeout = setTimeout(
    () => (document.querySelector("output").textContent = ""),
    3600,
  );
}
function dialog(label, text, detail = "", action = "", fn = null) {
  $("overlay").hidden = false;
  $("label").textContent = label;
  $("text").textContent = text;
  $("detail").textContent = detail;
  $("action").hidden = !action;
  $("action").textContent = action;
  $("action").onclick = fn;
}
function ctrl(...a) {
  socket?.emit("control", ...a);
}
function leave() {
  ctrl("leave");
  location.replace(location.pathname);
}
$("exit").onclick = $("leave").onclick = leave;
$("quality").onclick = () => {
  low = (Number(low) + 1) % 3;
  resize([1.5, 1, 0.72][low]);
  $("quality").textContent = [
    "Grafik • Yüksek",
    "Grafik • Orta",
    "Grafik • Düşük",
  ][low];
};
$("sound").onclick = () => {
  off = !off;
  mute(off);
  $("sound").textContent = off ? "Ses kapalı" : "Ses açık";
};
function allowed(n) {
  return n === 0 || r.records.some((x) => x.stage === n - 1);
}
function select(n, m = r.mode) {
  if (!levels[n] || !allowed(n)) return;
  if (local) {
    r.level = n;
    r.mode = m;
    map();
  } else ctrl("select", n, m);
}
const trophies = [
  "Kök Bekçisi",
  "Köz Ustası",
  "Buz Kanadı",
  "Kum Bilgesi",
  "Gök Yolcusu",
  "İkiz Ruh",
];
function map() {
  show("map");
  $("overlay").hidden = true;
  const l = levels[r.level],
    host = local || r.players[0].seat === seat;
  $("invite").hidden = local;
  $("title").onclick = local ? null : () => $("invite").click();
  $("story").textContent = Temple.chronicle[l.world];
  $("level").title =
    "Bir yıldız bitirme, bir yıldız düşmeden tamamlama, bir yıldız gizli mühür";

  $("title").textContent =
    (local ? "" : r.code + "  ·  ") +
    r.players
      .map(
        (x) =>
          (local ? (x === r.players[0] ? "1" : "2") : x.name) +
          " • " +
          (x.ch === "gece" ? "Gece" : "Gölge") +
          " / " +
          sides[x.seat] +
          (x.ready ? " ✓" : ""),
      )
      .join("　");
  $("worlds").replaceChildren(
    ...worlds.map((w, i) => {
      const b = document.createElement("button");
      b.textContent = (allowed(2 * i) ? "" : "◈ ") + w;
      if (r.records.some((x) => !x.legacy && x.stage === i * 2 + 1)) {
        b.textContent += " ✦";
        b.title = trophies[i];
      }
      b.disabled = !host || !allowed(2 * i);
      b.onclick = () => select(i * 2);
      if (i === l.world) b.className = "selected";
      return b;
    }),
  );
  $("route").replaceChildren(
    ...Array.from({ length: 2 }, (_, j) => {
      const i = l.world * 2 + j,
        x = r.records.find((y) => y.stage === i),
        b = document.createElement("span");
      b.textContent = !allowed(i)
        ? "◈"
        : x && !x.legacy
          ? "★".repeat(x.stars) + (x.secrets ? " ✦" : "")
          : j + 1;
      if (i === r.level) b.className = "selected";
      if (host) b.onclick = () => select(i);
      return b;
    }),
  );
  const record = r.records.find((y) => y.stage === r.level),
    team = r.team?.find((y) => y.stage === r.level);
  $("level").textContent =
    r.level +
    1 +
    " • " +
    l.name +
    (record?.ticks ? "　" + (record.ticks / 60).toFixed(1) + " sn" : "") +
    (team?.ticks ? "　İkili " + (team.ticks / 60).toFixed(1) + " sn" : "");
  $("prev").disabled = !host || !r.level;
  $("next").disabled = !host || !allowed(r.level + 1) || r.level === 11;
  $("mode").disabled = !host;
  $("mode").selectedIndex = r.mode;
  const waiting = !local && r.players.length < 2;
  $("ready").disabled = waiting;
  $("ready").textContent = waiting
    ? "İkinci oyuncu bekleniyor"
    : local
      ? "Başla"
      : r.players.find((x) => x.seat === seat).ready
        ? "Hazır ✓"
        : "Hazırım";
}
$("prev").onclick = () => select(r.level - 1);
$("next").onclick = () => select(r.level + 1);
$("mode").onchange = (e) => select(r.level, e.target.selectedIndex);
$("swap").onclick = () => {
  if (local) {
    r.players.forEach((v) => (v.seat = 1 - v.seat));
    seat = 1 - seat;
    map();
  } else ctrl("swap");
};
$("invite").onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      location.origin + location.pathname + "?oda=" + r.code,
    );
    notice("Davet bağlantısı kopyalandı");
  } catch {
    notice(r.code);
  }
};
$("code").value = new URLSearchParams(location.search).get("oda") || "";
function connect(code) {
  audio();
  seat = +$("side").value;
  if (!window.io) return notice("Oda servisine ulaşılamadı.");
  socket?.disconnect();
  socket = io("/element");
  socket.on("connect", () => socket.emit("join", code, $("char").value, seat));
  socket.on("connect_error", (e) => notice(e.message));
  socket.on("closed", () => {
    socket.disconnect();
    location.replace(location.pathname);
  });
  socket.on("disconnect", () => {
    paused = false;
    if (s) dialog("BAĞLANTI", "Yeniden bağlanılıyor…");
  });
  socket.on("notice", (t) => {
    notice(t);
    if (s?.won) dialog("KAYIT", t, "", "Tekrar kaydet", () => ctrl("save"));
  });
  socket.on("lobby", (v) => {
    r = v;
    seat = v.seat;
    if (!v.running) {
      reset();
      map();
      return;
    }
    if (!s && !loading) {
      begin();
      return;
    }
    if (loading) return;
    if (s?.won) {
      if (!v.players.find((x) => x.seat === seat).loaded) ctrl("loaded");
      finish();
      return;
    }
    const me = v.players.find((x) => x.seat === seat);
    if (!me.loaded) {
      ctrl("loaded");
      return;
    }
    if (v.paused || v.players.some((x) => !x.loaded || !x.online))
      dialog(
        "MOLA",
        v.paused ? "Oyun duraklatıldı" : "Arkadaşın bekleniyor…",
        "",
        paused ? "Devam et" : "",
        pause,
      );
    else $("overlay").hidden = true;
  });
  socket.on("state", (v) => {
    if (!ready) return;
    const old = s;
    previous = old?.id === v.id && v.t > old.t && v.t - old.t < 9 ? old : null;
    received = performance.now();
    s = v;
    events(old);
    if (v.won) finish();
  });
}
$("join").onclick = () => {
  const code = $("code").value.trim();
  if (code) connect(code);
};
$("create").onclick = () => connect("");
$("local").onclick = () => {
  audio();
  local = true;
  socket?.disconnect();
  socket = null;
  const ch = $("char").value;
  seat = +$("side").value;
  r = {
    players: [
      { name: "A D W E Q", seat, ch },
      {
        name: "← → ↑ Enter ↓",
        seat: 1 - seat,
        ch: ch === "gece" ? "golge" : "gece",
      },
    ],
    level: 0,
    mode: 0,
    records:
      JSON.parse(localStorage.getItem("temple-v4") || "null") ||
      (localStorage.getItem("temple-v3") &&
        JSON.parse(localStorage.getItem("temple-v3")).map((r) =>
          r.stage < 2
            ? { ...r, previousTicks: r.ticks ?? r.previousTicks, ticks: null }
            : r,
        )) ||
      (localStorage.getItem("temple-v2") &&
        Temple.migrate(
          JSON.parse(localStorage.getItem("temple-v2") || "[]"),
        )) ||
      Temple.progress(JSON.parse(localStorage.getItem("temple-v1") || "[]")),
  };
  map();
};
$("ready").onclick = () => (local ? begin() : ctrl("ready"));
function reset() {
  showLines(null);
  if (s) unload();
  ready = paused = loading = false;
  s = null;
  previous = null;
  keys.fill(0);
  tapped.fill(0);
}
async function begin() {
  if (loading) return;
  $("floorplan").hidden = true;
  $("atlas").setAttribute("aria-pressed", "false");
  loading = true;
  show("game");
  dialog(
    worlds[levels[r.level].world],
    levels[r.level].name,
    "Gece ve Gölge hazırlanıyor…",
  );
  try {
    $("bindings").textContent = local
      ? "A D W Q E  ·  R/F nişan　|　← → ↑ ↓ Enter  ·  / . nişan"
      : "A D　Hareket　 W　Zıpla　 Q　Atış　 E　Tut";
    await load(r.players, local);
    s = start(r.level, r.mode);
    if (local) TempleStory.start(s);
    ready = true;
    loading = false;
    acc = 0;
    if (local) $("overlay").hidden = true;
    else {
      dialog("MACERA", "Arkadaşın bekleniyor…");
      ctrl("loaded");
    }
  } catch (e) {
    console.error(e);
    dialog("YÜKLEME", "Karakter yüklenemedi", e.message, "Tekrar dene", () =>
      location.reload(),
    );
  }
}
function finish() {
  if (local) {
    const a = r.records.find((x) => x.stage === s.id);
    r.records = r.records.filter((x) => x !== a);
    r.records.push({
      stage: s.id,
      previousTicks: a?.previousTicks,
      ticks: Math.min(a?.ticks || Infinity, s.t),
      secrets: (a?.secrets || 0) | s.secrets,
      stars: Math.max(a?.stars || 0, s.stars),
    });
    localStorage.setItem("temple-v4", JSON.stringify(r.records));
  }
  const saved = local || r.saved;
  dialog(
    levels[s.id].boss ? "✦ " + trophies[levels[s.id].world] : levels[s.id].name,
    "★".repeat(s.stars) + "☆".repeat(3 - s.stars),
    (s.t / 60).toFixed(1) +
      " sn • " +
      s.rescues +
      " kurtarma • " +
      s.deaths +
      " düşüş • ✦ " +
      s.secrets.toString(2).replaceAll("0", "").length +
      " • " +
      (s.id === 1
        ? "İki kısa, bir uzun. Bu kez karşı kıyıdan çekiç sesi geldi."
        : s.arena
          ? TempleStory.films["return" + (s.id >> 1)].at(-1)[1]
          : levels[s.id].echo[2]),
    saved ? "Haritaya dön" : "Kaydediliyor…",
    () => {
      if (local) {
        const n = s.id;
        reset();
        select(Math.min(n + 1, 11));
      } else ctrl("back");
    },
  );
}
function pause() {
  if (!ready || s.won) return;
  paused = !paused;
  keys.fill(0);
  tapped.fill(0);
  if (!local) ctrl("pause", +paused);
  if (paused)
    dialog(
      "MOLA",
      levels[s.id].name,
      local
        ? "Hareket · Zıpla · Atış · Tut — A/D W Q E veya ←/→ ↑ ↓ Enter. Çapraz nişan R/F veya / ve ."
        : "A/D • Yürü　W • Zıpla　E • Tut　Q • Atış　Fare veya Atış düğmesini sürükle",
      "Devam et",
      pause,
    );
  else if (local) $("overlay").hidden = true;
}
$("pause").onclick = pause;
function skip(i) {
  if (!s?.story?.cut || !ready || !$("overlay").hidden) return;
  if (local) TempleStory.vote(s, i, s.story.cut);
  else ctrl("skip", s.story.cut);
}
$("voteA").onclick = () => skip(seat);
$("voteB").onclick = () => skip(1 - seat);
function showLines(state) {
  const r = state?.story,
    film = !!r?.cut,
    beat = TempleStory.read(state);
  $("game").classList.toggle("film", film);
  $("votes").hidden = !film;
  if (film) {
    keys.fill(0);
    tapped.fill(0);
    $("floorplan").hidden = true;
    $("atlas").setAttribute("aria-pressed", "false");
    for (const [j, id] of ["voteA", "voteB"].entries()) {
      const i = j ? 1 - seat : seat,
        ok = !!(r.votes & (1 << i));
      $(id).hidden = !!j && !local;
      $(id).disabled = ok;
      $(id).textContent =
        (local ? (j ? "Enter" : "E") + " · " : "") +
        (ok ? "Onaylandı" : r.votes ? "Atla 1/2" : "Atla");
    }
  }
  const line = $("lines");
  line.hidden =
    !beat ||
    state.won ||
    !$("floorplan").hidden ||
    (!film && (state.p.some((p) => p.down) || (state.clue && !state.secrets)));
  if (!line.hidden) {
    const [who, text] = beat.line;
    line.dataset.who = who;
    const label = ["Ateş", "Su", Temple.guardians[state.id >> 1]][who];
    if (
      line.lastChild.textContent !== text ||
      line.firstChild.textContent !== label
    ) {
      line.firstChild.textContent = label;
      line.lastChild.textContent = text;
    }
  }
}
function change(i, b, on) {
  if (s?.story?.cut) return;
  if (!ready) return;
  if (on && local) tapped[i] |= b & 28;
  keys[i] = on ? keys[i] | b : keys[i] & ~b;
  if (!local) ctrl("input", keys[seat] | pads[seat]);
}
const layout = {
  KeyR: 32,
  KeyF: 64,
  Slash: 32,
  Period: 64,
  KeyA: 1,
  KeyD: 2,
  KeyW: 4,
  KeyE: 8,
  KeyQ: 16,
  ShiftRight: 16,
  ArrowDown: 16,
  Space: 4,
  ArrowLeft: 1,
  ArrowRight: 2,
  ArrowUp: 4,
  Enter: 8,
};
for (const name of ["keydown", "keyup"])
  addEventListener(name, (e) => {
    if (!ready || e.repeat) return;
    if (
      e.code === "Escape" &&
      name === "keydown" &&
      $("overlay").hidden === !paused
    )
      pause();
    if (s?.story?.cut) {
      if (name === "keydown" && (e.code === "Enter" || e.code === "KeyE")) {
        e.preventDefault();
        skip(local && e.code === "Enter" ? 1 - seat : seat);
      }
      return;
    }
    if (layout[e.code] && $("overlay").hidden) {
      e.preventDefault();
      change(
        local &&
          (e.code.startsWith("Arrow") ||
            ["Enter", "Slash", "Period"].includes(e.code) ||
            e.code === "ShiftRight")
          ? 1 - seat
          : seat,
        layout[e.code],
        name === "keydown",
      );
    }
  });
const stick = $("stick");
function steer(e) {
  const rect = stick.getBoundingClientRect();
  const x = e
    ? Math.min(1, Math.max(-1, ((e.clientX - rect.left) / rect.width) * 2 - 1))
    : 0;
  stick.firstChild.style.transform = "translateX(" + x * 29 + "px)";
  const mask = x < -0.16 ? 1 : x > 0.16 ? 2 : 0;
  if ((keys[seat] & 3) !== mask) {
    keys[seat] = (keys[seat] & ~3) | mask;
    if (!local) ctrl("input", keys[seat]);
  }
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  steer(e);
};
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) steer(e);
};
stick.onlostpointercapture = () => steer(null);
for (const b of document.querySelectorAll("[data-key]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    change(seat, +b.dataset.key, true);
  };
  b.onlostpointercapture = () => change(seat, +b.dataset.key, false);
}
addEventListener("blur", () => {
  keys.fill(0);
  tapped.fill(0);
  ctrl("input", 0);
  if (ready && !paused && !s.won && $("overlay").hidden) pause();
});
$("atlas").onclick = () => {
  $("floorplan").hidden = !$("floorplan").hidden;
  $("atlas").setAttribute("aria-pressed", String(!$("floorplan").hidden));
};
addEventListener("keydown", (e) => {
  if (e.code === "KeyM" && !e.repeat && ready && $("overlay").hidden)
    $("atlas").click();
});
const messages = ["", "Buraya", "Yardım!", "Bekle", "Selam"];
["ping", "help", "wait", "wave"].forEach(
  (id, i) =>
    ($(id).onclick = () => {
      if (local) Object.assign(s.p[seat], { msg: i + 1, signal: 110 });
      else ctrl("signal", i + 1);
    }),
);
function events(old) {
  if (!old) return;
  for (const e of s.events)
    if (e.t > old.t && e.k !== "land")
      fx(
        {
          splash: 4,
          steam: 11,
          hurt: 2,
          rescue: 6,
          relic: 1,
          spark: 13,
          frost: 12,
          obsidian: 12,
          phase: s.id === 1 ? 19 : 15,
          slam: 18,
          seal: 20,
          restore: 21,
          retry: 22,
          warning: 15,
          thaw: 12,
          carry: 7,
          bolt: 16,
          plate: 8,
        }[e.k] ?? 5,
        e.x,
      );
  s.p.forEach((p, i) => {
    if (p.cast > old.p[i].cast) fx(i ? 14 : 3, p.x);
    if (p.land > old.p[i].land) fx(8, p.x);
    if (p.vy > 7 && old.p[i].vy <= 0) fx(0, p.x);
    if (p.hang && !old.p[i].hang) fx(7, p.x);
  });
  if (s.won) fx(17);
}
let previous, received;
function displayState(ms) {
  if (!s || local || !previous || previous.room !== s.room || s.won) return s;
  const u = Math.min(1, Math.max(0, (ms - received) / 50));
  const blend = (a, b) => a + (b - a) * u;
  const position = (p, q) =>
    p && q && Math.hypot(p.x - q.x, p.y - q.y) < 2
      ? { ...q, x: blend(p.x, q.x), y: blend(p.y, q.y) }
      : q;
  return {
    ...s,
    p: s.p.map((v, i) => position(previous.p[i], v)),
    motion: s.motion.map((v, i) => blend(previous.motion[i], v)),
    box: position(previous.box, s.box),
    b: position(previous.b, s.b),
  };
}
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ms - last) / 1000);
  last = ms;
  if (ready && !s.won && $("overlay").hidden) {
    for (let i = 0; i < (local ? 2 : 1); i++) {
      const pad = navigator.getGamepads?.()[i],
        j = i ? 1 - seat : seat;
      const mask = pad
        ? (pad.axes[0] < -0.28 || pad.buttons[14]?.pressed ? 1 : 0) |
          (pad.axes[0] > 0.28 || pad.buttons[15]?.pressed ? 2 : 0) |
          (pad.buttons[0]?.pressed ? 4 : 0) |
          (pad.buttons[2]?.pressed ? 8 : 0) |
          (pad.buttons[1]?.pressed ? 16 : 0)
        : 0;
      if (pads[j] !== mask) {
        pads[j] = mask;
        if (!local) ctrl("input", keys[j] | mask);
      }
    }
    if (local) {
      const old = { ...s, p: s.p.map((x) => ({ ...x })) };
      acc += dt;
      while (acc >= 1 / 60) {
        TempleStory.step(
          s,
          [keys[0] | pads[0] | tapped[0], keys[1] | pads[1] | tapped[1]],
          tick,
        );
        tapped.fill(0);
        acc -= 1 / 60;
      }
      events(old);
      if (s.won) finish();
    } else if (!s.story?.cut && ms > sendAt) {
      ctrl("input", keys[seat] | pads[seat]);
      sendAt = ms + 160;
    }
    score(s, Temple.layout(s), local ? null : seat);
  }
  if (!ready || s?.won || !$("overlay").hidden) silence();
  draw(
    displayState(ms),
    ms / 1000,
    dt,
    !$("map").hidden,
    levels[r?.level || 0].world,
    local ? null : seat,
  );
  if (!s) return;
  showLines(s);
  const l = Temple.layout(s),
    n = s.n.filter((v) => v.done).length;
  const b = s.b;
  $("status").textContent =
    b && !b.dead
      ? Temple.guardians[l.world] +
        "  " +
        b.hp +
        "/" +
        b.max +
        "  •  " +
        (s.id === 1
          ? "Evre " +
            (b.phase + 1) +
            " · " +
            TempleGuardians.goal(s) +
            (b.phase === 1 || b.mode === "weak"
              ? " %" +
                Math.floor(
                  100 * (b.mode === "weak" || b.relay ? b.bond : s.balance),
                )
              : "")
          : Crossings.goal(s) +
            (b.progress ? " %" + Math.floor(100 * b.progress) : ""))
      : s.id < 2
        ? s.room + 1 + "/5 · " + l.name + (s.open ? " · Kemer açık" : "")
        : l.name + "   " + n + "/" + l.nodes.length + (s.secrets ? "  ✦" : "");
  chart(s);
  $("status").dataset.boss = String(!!b && !b.dead);
  if (b) {
    $("status").style.setProperty("--life", (100 * b.hp) / b.max + "%");
    $("status").style.setProperty("--tint", b.need ? "#6cfaff" : "#ff9851");
  }
  const clue = [
    "Arkadaşın zeminde Tut tuşuna bassın",
    "Lavı suyla soğutun",
    "Arkadaşın atış yapsın",
    "Arkadaşın uzakta Tut tuşuna bassın",
    "Arkadaşın havadayken mühre dokun",
    "Aynı anda iki atış",
  ][l.world];
  const recent = s.n.find((v) => s.t - v.at < 150);
  $("hint").textContent = s.p.some((p) => p.down)
    ? "Yaklaş ve tut • Kurtar"
    : s.clue && !s.secrets
      ? clue
      : s.t < 225
        ? l.echo[0]
        : n === s.n.length && (!b || b.dead)
          ? l.boss && !b
            ? "Kemerin önünde buluşun"
            : l.echo[2]
          : recent
            ? l.echo[1]
            : s.t < 390
              ? "Plan • Etkin mühürleri gör"
              : "";
  if (s.id < 2 && !s.p.some((p) => p.down) && !(s.clue && !s.secrets)) {
    const age = s.t - s.since;
    $("hint").textContent = s.vent
      ? "Basınç tahliye edildi"
      : age < 360 && s.room === 0
        ? "Atışı tutarak püskürt • Ateş dolunca bırak • Planı açarak ipuçlarına bak"
        : age > 1200 && age % 900 < 340 && s.mode !== 2
          ? l.hint
          : "";
  }
  if (s.id === 1 && b && !b.dead && !s.p.some((v) => v.down))
    $("hint").textContent = TempleGuardians.hint(s);
  if (s.arena) {
    if (!s.p.some((p) => p.down)) $("hint").textContent = Crossings.hint(s);
    if (b.dead) $("status").textContent = Crossings.goal(s);
  }
  $("hint").hidden =
    !$("hint").textContent || (!$("lines").hidden && !(s.id === 1 && b?.warn));
  tags.forEach((tag, i) => {
    const v = s.p[i],
      [x, y] = screen(v.x, v.y + 1.93, 0, i);
    const near = Math.abs(s.p[0].x - s.p[1].x) < 1.55;
    tag.style.left =
      Math.min(innerWidth - 44, Math.max(44, x + (near ? (i ? 37 : -37) : 0))) +
      "px";
    tag.style.top = Math.min(innerHeight - 40, Math.max(74, y)) + "px";
    tag.textContent = v.signal
      ? messages[v.msg]
      : (x < 0 ? "‹ " : x > innerWidth ? "› " : "") +
        (v.down ? "Yardım" : sides[i]) +
        (s.id < 2 && v.hold > 12
          ? i
            ? " · Akış"
            : v.hold >= 50
              ? " · Bırak"
              : " · " + Math.floor(2 * v.hold) + "%"
          : v.cd
            ? " · " + (Math.ceil(v.cd / 6) / 10).toFixed(1) + "sn"
            : "") +
        (!local && seat === i ? " • Sen" : "");
  });
}
requestAnimationFrame(frame);

for (const field of ["char", "side"]) {
  const buttons = document.querySelectorAll("[data-" + field + "]");
  for (const b of buttons)
    b.onclick = () => {
      $(field).value = b.dataset[field];
      for (const o of buttons) o.setAttribute("aria-pressed", String(b === o));
      updatePreview();
    };
}
function updatePreview() {
  preview($("char").value, +$("side").value);
}
$("side").onchange = $("char").onchange = updatePreview;
updatePreview();
// Bits 7–15 encode an explicit bearing, independent of movement.
const canvas = document.querySelector("canvas");
function aim(e, origin) {
  const [x, y] = origin || screen(s.p[seat].x, s.p[seat].y + 1, 0, seat);
  const angle = Math.atan2(y - e.clientY, e.clientX - x);
  keys[seat] =
    (keys[seat] & 127) |
    128 |
    ((Math.round((angle * 128) / Math.PI) & 255) << 8);
  change(seat, 16, true);
}
canvas.onpointerdown = (e) => {
  if (!ready || s?.story?.cut || !$("overlay").hidden) return;
  canvas.setPointerCapture(e.pointerId);
  aim(e);
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) aim(e);
};
function releaseAim() {
  if (local && tapped[seat] & 16) tapped[seat] |= keys[seat] & ~127;
  keys[seat] &= 127;
  change(seat, 16, false);
}
canvas.onlostpointercapture = releaseAim;
const fire = document.querySelector('[data-key="16"]');
fire.onpointermove = (e) => {
  if (!fire.hasPointerCapture(e.pointerId)) return;
  const b = fire.getBoundingClientRect(),
    origin = [b.x + b.width / 2, b.y + b.height / 2];
  if (Math.hypot(origin[0] - e.clientX, origin[1] - e.clientY) > 10)
    aim(e, origin);
};
fire.onlostpointercapture = releaseAim;
