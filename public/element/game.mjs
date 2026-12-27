import { inputSources, preference, ownPointer } from "./presentation.mjs?v=45";
import { sample } from "./sample.mjs?v=harbor7";
import { chart } from "./atlas.mjs?v=duel44";
import {
  preview,
  draw,
  load,
  unload,
  screen,
  resize,
} from "./scene.mjs?v=45";
import { audio, installMixer, score, silence } from "./audio.mjs?v=duet42";
const { levels, worlds, start, tick } = Temple;
const $ = (id) => document.getElementById(id),
  show = (id) =>
    ["intro", "game", "map"].forEach((n) => ($(n).hidden = n !== id));
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function records(key) {
  const raw = read(key);
  if (raw === null) return null;
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data) && data.every((x) => Number.isInteger(x?.stage)))
      return data;
  } catch {}
  notice("Kayıt okunamadı. Eski veriler korunacak.");
  return null;
}
let motion =
  read("temple-camera") ??
  (matchMedia("(prefers-reduced-motion: reduce)").matches ? "0" : "1");
function cameraMode() {
  document.body.dataset.motion = motion;
  $("motion").textContent =
    motion === "1" ? "Kamera efektleri • Açık" : "Kamera efektleri • Kapalı";
}
$("motion").onclick = () => {
  motion = motion === "1" ? "0" : "1";
  write("temple-camera", motion);
  cameraMode();
};
cameraMode();
for (const [key, text] of [["large", "Büyük altyazı"], ["contrast", "Yüksek kontrast"]])
  preference($(key), document.body, key, text, read, write);
const held = inputSources();
let socket,
  r,
  s,
  local = false,
  ready = false,
  seat = 0,
  generation = 0,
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
let inputSequence = 0;
function ctrl(...a) {
  if (a[0] === "input" && s)
    a.push({ seq: ++inputSequence, tick: s.t, room: s.room, level: s.id });
  if (socket?.connected) socket.emit("control", ...a);
}
function leave() {
  ctrl("leave");
  location.replace(location.pathname);
}
$("exit").onclick = $("leave").onclick = leave;
const names = ["Otomatik", "Yüksek", "Orta", "Düşük"];
let quality = Math.max(0, names.indexOf(read("temple-detail")));
let detail = innerWidth < 850 ? 2 : 1,
  elapsed = 0,
  samples = 0,
  fast = 0;
function applyQuality() {
  elapsed = samples = fast = 0;
  resize([0, 1.5, 1, 0.72][quality || detail]);
  $("quality").textContent = "Grafik • " + names[quality];
}
function adapt(dt) {
  if (quality || !ready || document.hidden || !$("overlay").hidden) return;
  elapsed += dt;
  samples++;
  if (elapsed < 3) return;
  const fps = samples / elapsed;
  fast = fps > 54 ? fast + 1 : 0;
  elapsed = samples = 0;
  if (fps < 33 && detail < 3) {
    detail++;
    applyQuality();
  } else if (fast >= 4 && detail > 1) {
    detail--;
    applyQuality();
  }
}
$("quality").onclick = () => {
  quality = (quality + 1) % names.length;
  write("temple-detail", names[quality]);
  applyQuality();
};
applyQuality();
function effects(reduced) {
  document.body.dataset.subtle = String(reduced);
  $("effects").textContent = reduced ? "Işıklar • Sakin" : "Işıklar • Canlı";
}
effects(
  read("temple-light") === "true" || (!read("temple-light") && motion === "0"),
);
$("effects").onclick = () => {
  effects(document.body.dataset.subtle !== "true");
  write("temple-light", document.body.dataset.subtle);
};
function markKey() {
  return "temple-v4-room-" + r.level + "-" + r.mode;
}
function localMark() {
  try {
    return JSON.parse(read(markKey()));
  } catch {
    return null;
  }
}
$("restart").onclick = () => {
  if (!local) return ctrl("restart");
  r.restart = !r.restart;
  map();
};
installMixer(() => {
  releaseAll();
  if (ready && !s.won && $("overlay").hidden) pause();
});
function allowed(n) {
  return n === 0 || r.records.some((x) => x.stage === n - 1);
}
function select(n, m = r.mode) {
  if (!levels[n] || !allowed(n)) return;
  if (local) {
    r.restart = false;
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
  const room = local
    ? Temple.resume(r.level, r.mode, localMark())?.room
    : r.checkpoint;
  $("restart").hidden = !room;
  $("restart").disabled = !host;
  $("restart").textContent = r.restart
    ? "Baştan"
    : l.boss && (r.level > 1 || room === 4)
      ? "Nöbetçiden devam"
      : room + 1 + ". odadan devam";
  $("restart").title = "Başlangıç noktasını değiştir • Yıldızlar korunur";
  $("title").onclick = local ? null : () => $("invite").click();
  $("story").textContent =
    Temple.chronicle[l.world] +
    (host ? "" : "  ·  Rotayı oda sahibi seçer. Yıldızlar ikinize de yazılır.");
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
      b.setAttribute("role", "button");
      b.setAttribute("aria-label", levels[i].name);
      b.tabIndex = host && allowed(i) ? 0 : -1;
      b.setAttribute("aria-disabled", String(b.tabIndex < 0));
      b.onkeydown = (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          b.click();
        }
      };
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
  const waiting =
    !local &&
    (r.syncing || r.players.length < 2 || r.players.some((x) => !x.online));
  $("ready").disabled = waiting;
  $("ready").textContent = waiting
    ? r.syncing
      ? "İkili kayıt okunuyor…"
      : "İkinci oyuncu bekleniyor"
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
  socket.on("connect", () =>
    socket.emit("join", r?.code || code, $("char").value, seat),
  );
  socket.on("connect_error", (e) => notice(e.message));
  socket.on("closed", () => {
    socket.disconnect();
    location.replace(location.pathname);
  });
  socket.on("disconnect", () => {
    releaseAll();
    silence();
    paused = false;
    if (s)
      dialog(
        "BAĞLANTI",
        "Yeniden bağlanılıyor…",
        "Oda 15 dakika korunur. Aynı hesapla yeniden katılabilirsin.",
        "Tekrar bağlan",
        () => {
          if (!socket.connected) socket.connect();
          else socket.emit("join", r.code, $("char").value, seat);
        },
      );
  });
  socket.on("notice", (t) => {
    notice(t);
    if (s && t.includes("Oda bulunamadı"))
      dialog(
        "BAĞLANTI",
        "Odanın süresi doldu",
        "Aynı arkadaşınla yeni oda kurup son kayıtlı noktayı seç.",
        "Odaya dön",
        () => location.replace(location.pathname),
      );
    if (s?.won && t.startsWith("Kayıt başarısız"))
      dialog("KAYIT", t, "", "Tekrar kaydet", () => ctrl("save"));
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
    if (v.paused || v.players.some((x) => !x.loaded || !x.online)) {
      releaseAll();
      dialog(
        "MOLA",
        v.paused ? "Oyun duraklatıldı" : "Arkadaşın bekleniyor…",
        "",
        paused ? "Devam et" : "",
        pause,
      );
    } else $("overlay").hidden = true;
  });
  socket.on("state", (v) => {
    if (!ready || (s && s.id === v.id && v.t < s.t)) return;
    const old = s;
    previous = old?.id === v.id && v.t > old.t && v.t - old.t < 9 ? old : null;
    received = performance.now();
    s = v;
    // Hear the authoritative tick even when rendering drops below the room rate.
    if ((!old?.won && v.won) || (!v.won && $("overlay").hidden))
      score(s, Temple.layout(s), seat);
    if (v.won) finish();
  });
}
$("join").onclick = () => {
  const code = $("code").value.trim().toLowerCase();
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
      records("temple-v4") ||
      (records("temple-v3") &&
        records("temple-v3").map((r) =>
          r.stage < 2
            ? { ...r, previousTicks: r.ticks ?? r.previousTicks, ticks: null }
            : r,
        )) ||
      (records("temple-v2") && Temple.migrate(records("temple-v2"))) ||
      Temple.progress(records("temple-v1") || []),
  };
  map();
};
$("ready").onclick = () => (local ? begin() : ctrl("ready"));
function reset() {
  generation++;
  $("overlay").classList.remove("homecoming");
  releaseAll();
  silence(true);
  showLines(null);
  if (s || loading) unload();
  ready = paused = loading = false;
  s = null;
  previous = null;
}
async function begin() {
  if (loading) return;
  silence(true);
  $("floorplan").hidden = true;
  $("atlas").setAttribute("aria-pressed", "false");
  const version = ++generation;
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
    if (version !== generation) return;
    const saved =
      local && !r.restart && Temple.resume(r.level, r.mode, localMark());
    s = saved || start(r.level, r.mode);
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
    if (version !== generation) return;
    console.error(e);
    dialog("YÜKLEME", "Karakter yüklenemedi", e.message, "Tekrar dene", () =>
      location.reload(),
    );
  }
}
function finish() {
  $("overlay").classList.toggle("homecoming", s.id === 11);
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
    if (
      (read("temple-v4") === null || records("temple-v4")) &&
      write("temple-v4", JSON.stringify(r.records))
    )
      write(markKey(), "null");
    else notice("Sonuç bu oturumda tutuluyor. Tarayıcı kaydı yapılamadı.");
  }
  const saved = local || r.saved;
  dialog(
    levels[s.id].boss ? "✦ " + trophies[levels[s.id].world] : levels[s.id].name,
    (s.id === 11 ? "İskeleye dönüş • " : "") +
      "★".repeat(s.stars) +
      "☆".repeat(3 - s.stars),
    (s.id === 11
      ? "Altı nöbetçi artık özgür. İskelede çan, ikinizin ritmiyle çalıyor. "
      : "") +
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
    saved
      ? "Haritaya dön"
      : r.saved === false
        ? "Tekrar kaydet"
        : "Kaydediliyor…",
    () => {
      if (local) {
        const n = s.id;
        reset();
        select(Math.min(n + 1, 11));
      } else ctrl(r.saved === false ? "save" : "back");
    },
  );
}
function pause() {
  if (!ready || s.won) return;
  paused = !paused;
  releaseAll();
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
    if (owners.size || keys.some(Boolean) || tapped.some(Boolean)) releaseAll();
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
let sent = 0,
  sentAt = -Infinity;
function transmit(mask) {
  const time = performance.now();
  // Coalesce pointer bearings only. Button and direction edges go immediately.
  if (!((sent ^ mask) & 127) && time - sentAt < 40) return;
  ctrl("input", mask);
  sent = mask;
  sentAt = time;
}
function change(i, b, on, source) {
  if (!ready || s?.story?.cut || (on && !$("overlay").hidden)) return;
  if (on && local) tapped[i] |= b & 28;
  held.set(source, i, on ? b : 0);
  const bits = held.mask(i);
  keys[i] = (bits & 16 ? keys[i] & ~127 : 0) | bits;
  if (!local) transmit(keys[seat] | pads[seat]);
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
    if ($("mix").open || !ready || e.repeat) return;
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
        e.code,
      );
    }
  });
const stick = $("stick");
function releaseAll() {
  held.clear();
  keys.fill(0);
  tapped.fill(0);
  pads.fill(0);
  stick.mask = 0;
  stick.firstChild.style.transform = "";
  for (const [el, id] of owners) {
    owners.delete(el);
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
  }
  owners.clear();
  sent = 0;
  sentAt = -Infinity;
}
const owners = new Map();
function capture(el, e) {
  if (owners.has(el) || !ready || !$("overlay").hidden || s.story?.cut)
    return false;
  return ownPointer(owners, el, e.pointerId, (event) => {
    if (el === stick) steer(null);
    else if (el === canvas || el === fire) releaseAim(event);
    else change(seat, +el.dataset.key, false, el);
  });
}
function steer(e) {
  const rect = stick.getBoundingClientRect();
  const x = e
    ? Math.min(1, Math.max(-1, ((e.clientX - rect.left) / rect.width) * 2 - 1))
    : 0;
  stick.firstChild.style.transform = "translateX(" + x * 29 + "px)";
  const mask = x < -0.16 ? 1 : x > 0.16 ? 2 : 0;
  if (stick.mask !== mask) {
    stick.mask = mask;
    change(seat, mask, !!mask, stick);
  }
}
stick.onpointerdown = (e) => {
  if (!capture(stick, e)) return;
  steer(e);
};
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) steer(e);
};
for (const b of document.querySelectorAll("[data-key]")) {
  b.onpointerdown = (e) => {
    if (!capture(b, e)) return;
    change(seat, +b.dataset.key, true, b);
  };
}
function away() {
  releaseAll();
  ctrl("input", 0);
  if (ready && !paused && !s.won && $("overlay").hidden) pause();
}
addEventListener("blur", away);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) away();
});
$("atlas").onclick = () => {
  $("floorplan").hidden = !$("floorplan").hidden;
  $("atlas").setAttribute("aria-pressed", String(!$("floorplan").hidden));
};
addEventListener("keydown", (e) => {
  if (
    !$("mix").open &&
    e.code === "KeyM" &&
    !e.repeat &&
    ready &&
    $("overlay").hidden
  )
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
let previous, received;
let lastPaint = -Infinity;
function frame(ms) {
  requestAnimationFrame(frame);
  // While an overlay occupies the screen the room is frozen. Keep its
  // backdrop alive without spending every frame drawing two complete rigs.
  if (document.hidden) return;
  const interval = loading || !$("overlay").hidden ? 100 : !s ? 32 : 0;
  if (ms - lastPaint < interval) return;
  lastPaint = ms;
  const dt = Math.min(0.1, (ms - last) / 1000);
  last = ms;
  adapt(dt);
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
      acc += dt;
      while (acc >= 1 / 60) {
        const room = s.room;
        TempleStory.step(
          s,
          [keys[0] | pads[0] | tapped[0], keys[1] | pads[1] | tapped[1]],
          tick,
        );
        if (
          room !== s.room &&
          !write(markKey(), JSON.stringify(Temple.checkpoint(s)))
        )
          notice("Bu kontrol noktası yalnızca oturumda geçerli.");
        tapped.fill(0);
        acc -= 1 / 60;
      }
      if (s.won) finish();
    } else if (!s.story?.cut && ms > sendAt) {
      ctrl("input", keys[seat] | pads[seat]);
      sendAt = ms + 160;
    }
    score(s, Temple.layout(s), local ? null : seat);
  }
  if (!ready || (!s?.won && !$("overlay").hidden)) silence();
  draw(
    local ? s : sample(previous, s, ms - received),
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
  $("status").dataset.duet = String(!!s.duet);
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
  guide(s, l, n);
  if (!s.b && !s.p.some((p) => p.down) && !s.story?.cut) {
    const tip = $("hint");
    if (s.n.some((n) => n.hot > s.t && !n.forged))
      tip.textContent = "Metal kızgın • Su ile soğut";
    else if (s.n.some((n, j) => n.fill && !n.done && l.nodes[j][0] === "ice"))
      tip.textContent = "Çatlak buza su tut • Termal şok";
    else if (s.n.some((n) => n.fill && !n.done))
      tip.textContent = "Akışı hedefte tut";
    else if (s.p[1].swim)
      tip.textContent = "Su • Tut ile dal, zıpla ile yüzeye çık";
    else if (l.wind && !s.mistUntil && s.t - (s.since || 0) < 240)
      tip.textContent = "Rüzgârda atışları çarpıştır • Sis yolu gösterir";
    else if (!s.id && !s.room && !s.open && s.t < 480)
      tip.textContent =
        s.t < 245
          ? "Atışı tut • Akışı yönlendir • Dolunca bırak"
          : "Ateş • Yürürken Tut’a iki kez dokun";
  }
  if (!s.b && !s.story?.cut && !s.p.some((p) => p.down)) {
    const trial = Temple.trials[s.id],
      age = s.t - (s.since || 0);
    if (s.id === 4 && !s.imprint && s.p.some((p) => p.y < 2))
      $("hint").textContent = "Sağ uçta Tut • Güverteye dön";
    else if (s.clue)
      $("hint").textContent = [
        "Eşin yerde Tut’a bassın",
        "Kıyıyı soğut",
        "Eşin atış yapsın",
        "Uzakta Tut’u bırakma",
        "Eşin havalansın",
        "Aynı anda ateş edin",
      ][l.world];
    else if (trial && s.imprint && s.t - s.imprint < 145)
      $("hint").textContent = trial[2];
    else if (trial && !s.imprint && age > 240)
      $("hint").textContent = trial[age > [470, 720, 940][s.mode] ? 1 : 0];
    else if (s.id === 9 && age > 300 && age < 630)
      $("hint").textContent = "Üst balkonda Tut • Karşı akımı kendine çevir";
    else if (s.id === 1 && s.room === 2 && age > 260 && age < 530)
      $("hint").textContent = "Su • Üst filizde Tut, kor daha geç çatlasın";
    else if (s.id === 1 && s.room === 3 && s.n[2].done && !s.open)
      $("hint").textContent =
        "Yukarıda milin üzerinde Tut • Işık biraz daha dayanır";
    else if (s.id === 5 && age > 300 && age < 610)
      $("hint").textContent =
        "Su dalarak salı sürer • Ateş kıyıda Tut ile frenler";
    else if (s.id === 1 && s.room === 1 && age > 220 && age < 550)
      $("hint").textContent =
        "Tut ve püskürt • Su yükü kaldırır, Ateş sabitler";
    else if ([3, 7, 11].includes(s.id) && age > 280 && age < 580)
      $("hint").textContent = "Kıyıda Tut • Ateş rayı sola, Su sağa çeker";
  }
  $("hint").hidden =
    !$("hint").textContent || (!$("lines").hidden && !(s.id === 1 && b?.warn));
  const points = s.p.map((p, i) => screen(p.x, p.y + 1.93, 0, i));
  const gap = points[1][0] - points[0][0];
  const push =
    Math.abs(points[1][1] - points[0][1]) < 30
      ? Math.max(0, (152 - Math.abs(gap)) / 2) * Math.sign(gap || 1)
      : 0;
  tags.forEach((tag, i) => {
    const v = s.p[i],
      [x, y] = points[i];

    tag.style.left =
      Math.min(innerWidth - 44, Math.max(44, x + (i ? push : -push))) + "px";
    tag.style.top = Math.min(innerHeight - 40, Math.max(74, y)) + "px";
    tag.dataset.danger = String(!!v.down);
    tag.textContent =
      v.signal && !v.down
        ? messages[v.msg]
        : (x < 0 ? "‹ " : x > innerWidth ? "› " : "") +
          (v.down ? "Tut • " + Math.ceil(v.down / 60) + " sn" : sides[i]) +
          (!s.arena && !v.down && v.hold > 12
            ? i
              ? v.hold >= 50
                ? " · Dalga hazır"
                : " · Akış"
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
  change(seat, 16, true, e.currentTarget);
}
canvas.onpointerdown = (e) => {
  if (!ready || s?.story?.cut || !$("overlay").hidden) return;
  if (!capture(canvas, e)) return;
  aim(e);
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) aim(e);
};
function releaseAim(e) {
  if (local && tapped[seat] & 16) tapped[seat] |= keys[seat] & ~127;
  change(seat, 16, false, e.currentTarget);
  if (!(keys[seat] & 16)) keys[seat] &= 127;
}
const fire = document.querySelector('[data-key="16"]');
fire.onpointermove = (e) => {
  if (!fire.hasPointerCapture(e.pointerId)) return;
  const b = fire.getBoundingClientRect(),
    origin = [b.x + b.width / 2, b.y + b.height / 2];
  if (Math.hypot(origin[0] - e.clientX, origin[1] - e.clientY) > 10)
    aim(e, origin);
};

// Distinguish an expiring invitation from a general clue. Only active nodes
// can ask for a reply. Count from simulation time so pauses cost nothing.
let lastSeal, lastChange;
function guide(state, l, count) {
  const { b, t, p } = state,
    hint = $("hint");
  const danger = (b?.warn || b?.attack) && !b.dead && !state.story?.cut;
  $("warning").hidden = !danger;
  $("warning").dataset.phase = b?.warn ? "prepare" : "strike";
  if (danger) {
    const left = Math.max(0, b.delay - b.time);
    $("warning").style.setProperty("--left", (100 * left) / b.delay + "%");
    const name = {
      wave: [
        b.channel
          ? "Dallardan çık"
          : b.shelter
            ? "Kök siperine geç"
            : "Dalga • Zıpla",
        b.channel ? "Ray dalgası" : "Kıvılcım yayı",
        "Geri akış → ←",
        "Kum kıskacı",
        "Kanat dalışı",
        "Yankı ↔",
      ][l.world],
      root: "Kök",
      palm: "Avuç",
      stone: "Taş",
      hammer: "Çekiç",
      shard: "Buz",
      sting: "Kuyruk",
      bolt: "Yıldırım",
      echo: "Yankı",
    }[b.action];
    $("warning").textContent =
      name +
      (b.attack
        ? " • Darbe"
        : " · " + (Math.ceil(left / 6) / 10).toFixed(1) + " sn");
  }
  const fallen = p.findIndex((x) => x.down);
  if (fallen !== -1) {
    const who = sides[fallen];
    hint.textContent = p.every((x) => x.down)
      ? "Birlikte yeniden doğuyorsunuz"
      : who + " düştü • Yaklaş ve Tut";
    return;
  }
  if (b || state.id < 2 || (state.clue && !state.secrets)) return;

  const stamp = state.id + "-" + count;
  if (stamp !== lastSeal || t < lastChange) {
    lastSeal = stamp;
    lastChange = t;
  }
  const active = state.n.find((n) => !n.done && n.bits && n.time);
  if (active) {
    hint.textContent =
      sides[active.bits & 1 ? 1 : 0] +
      " • Mühür karşılık bekliyor · " +
      Math.ceil(active.time / 60) +
      " sn";
    return;
  }
  if (state.duet && state.events.some((e) => e.k === "duet")) {
    hint.textContent =
      "Ahenk • Eşin sağlam zemindeyken bir kurtarma kazandınız";
    return;
  }
  const wait = t - lastChange;
  if (
    count === state.n.length ||
    state.mode === 2 ||
    wait < 780 ||
    wait % 720 > 300
  )
    return;
  const j = l.nodes.findIndex(
    ([, , , link], i) =>
      !state.n[i].done && (!link || [...link].every((k) => state.n[k].done)),
  );
  if (j < 0) return;
  const [kind, x, y] = l.nodes[j];
  const need = Temple.traits[kind];
  const place =
    (x < -2 ? "Sol" : x > 2 ? "Sağ" : "Orta") + (y > 3 ? " üst" : " taraf");
  hint.textContent =
    wait < 1800
      ? place + " • Plandaki izi takip edin"
      : place +
        " • " +
        (kind === "plate"
          ? "Taşın ağırlığını hissediyor"
          : kind === "mirror"
            ? "Önce sıcak bir yansıma…"
            : need === 3
              ? "İki element, tek yankı"
              : need === 1
                ? "Köz bekliyor"
                : "Akış bekliyor");
}
