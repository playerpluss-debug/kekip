import { preview, draw, load, unload, screen, resize } from "./scene.mjs";
import { audio, mute, score, fx, silence } from "./audio.mjs";
const { levels, worlds, start, tick, type, hints } = Temple;
const $ = (id) => document.getElementById(id),
  show = (id) =>
    ["intro", "game", "map"].forEach((n) => ($(n).hidden = n !== id));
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
const pads = [0, 0],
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
  low = !low;
  resize(low ? 0.78 : 1.5);
  $("quality").textContent = low ? "Grafik • Hafif" : "Grafik • Yüksek";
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
  $("story").textContent = Temple.chronicle[l.world];
  $("title").textContent = r.players
    .map((x) => x.name + " • " + sides[x.seat] + (x.ready ? " ✓" : ""))
    .join("　");
  $("worlds").replaceChildren(
    ...worlds.map((w, i) => {
      const b = document.createElement("button");
      b.textContent = (allowed(2 * i) ? "" : "🔒 ") + w;
      if (r.records.some((x) => !x.legacy && x.stage === i * 2 + 1)) {
        b.textContent += " 🏆";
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
        ? "🔒"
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
  $("ready").textContent = local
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
      JSON.parse(localStorage.getItem("temple-v2") || "null") ||
      Temple.progress(JSON.parse(localStorage.getItem("temple-v1") || "[]")),
  };
  map();
};
$("ready").onclick = () => (local ? begin() : ctrl("ready"));
function reset() {
  if (s) unload();
  ready = paused = loading = false;
  s = null;
  keys.fill(0);
}
async function begin() {
  if (loading) return;
  loading = true;
  show("game");
  dialog(
    worlds[levels[r.level].world],
    levels[r.level].name,
    "Gece ve Gölge hazırlanıyor…",
  );
  try {
    $("bindings").textContent = local
      ? "A D W Q E　•　← → ↑ ↓ Enter　•　Zıpla / Atış / Tut"
      : "A D　Hareket　 W　Zıpla　 Q　Atış　 E　Tut";
    await load(r.players, local);
    s = start(r.level, r.mode);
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
      ticks: Math.min(a?.ticks || Infinity, s.t),
      secrets: (a?.secrets || 0) | s.secrets,
      stars: Math.max(a?.stars || 0, s.stars),
    });
    localStorage.setItem("temple-v2", JSON.stringify(r.records));
  }
  const saved = local || r.saved;
  dialog(
    levels[s.id].boss
      ? "🏆 " + trophies[levels[s.id].world]
      : levels[s.id].name,
    "★".repeat(s.stars) + "☆".repeat(3 - s.stars),
    (s.t / 60).toFixed(1) +
      " sn • " +
      s.rescues +
      " kurtarma • " +
      s.deaths +
      " düşüş • ✦ " +
      s.secrets.toString(2).replaceAll("0", "").length,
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
  if (!local) ctrl("pause", +paused);
  if (paused)
    dialog(
      "MOLA",
      levels[s.id].name,
      local
        ? "A D W E Q　•　← → ↑ Enter ↓"
        : "A D • Yürü　W • Zıpla　E • Tut　Q • Atış",
      "Devam et",
      pause,
    );
  else if (local) $("overlay").hidden = true;
}
$("pause").onclick = pause;
function change(i, b, on) {
  if (!ready) return;
  keys[i] = on ? keys[i] | b : keys[i] & ~b;
  if (!local) ctrl("input", keys[seat] | pads[seat]);
}
const layout = {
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
    if (layout[e.code] && $("overlay").hidden) {
      e.preventDefault();
      change(
        local &&
          (e.code.startsWith("Arrow") ||
            e.code === "Enter" ||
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
    keys[seat] = (keys[seat] & 28) | mask;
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
  ctrl("input", 0);
  if (ready && !paused && !s.won && $("overlay").hidden) pause();
});
const messages = ["", "Buraya", "Yardım!", "Bekle", "👋"];
["ping", "help", "wait", "wave"].forEach(
  (id, i) =>
    ($(id).onclick = () => {
      if (local) Object.assign(s.p[seat], { msg: i + 1, signal: 110 });
      else ctrl("signal", i + 1);
    }),
);
function events(old) {
  if (s.segment !== old.segment) {
    fx(6);
  }

  if (
    type(s) === "hunt" &&
    Temple.hazard(s).warning &&
    !Temple.hazard(old).warning
  )
    fx(5);
  if (s.hp < old.hp) fx(16);
  else if (s.impact && s.impact.t !== old.impact?.t) fx(15);
  else if (
    s.shots.some((q) => q.a <= 4 && !old.shots.some((oldQ) => oldQ === q))
  )
    fx(s.shots.at(-1).i ? 14 : 13);
  else if (s.won) fx(17);
  else if (s.gems !== old.gems || s.secrets !== old.secrets) fx(1);
  else if (s.p.some((v, i) => v.down && !old.p[i].down)) fx(2);
  else if (!old.active && s.active) fx(4);
  else if (s.rescues > old.rescues) fx(6);
  else if (s.p.some((v, i) => v.on >= 0 && old.p[i].on < 0))
    fx(7 + levels[s.id].world);
  else if (s.p.some((v, i) => v.vy > 6 && old.p[i].on >= 0)) fx(0);
  else if (s.p.some((v, i) => v.cast && !old.p[i].cast))
    fx(s.p[0].cast ? 3 : 4);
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
        tick(s, [keys[0] | pads[0], keys[1] | pads[1]]);
        acc -= 1 / 60;
      }
      events(old);
      if (s.won) finish();
    } else if (ms > sendAt) {
      ctrl("input", keys[seat] | pads[seat]);
      sendAt = ms + 160;
    }
    score(s, levels[s.id]);
  }
  if (!ready || s?.won || !$("overlay").hidden) silence();
  draw(
    s,
    ms / 1000,
    dt,
    !$("map").hidden,
    levels[r?.level || 0].world,
    local ? null : seat,
  );
  if (!s) return;
  const l = levels[s.id],
    k = type(s);
  $("status").textContent =
    l.name +
    "　" +
    (s.segment + 1) +
    "/" +
    l.seq.length +
    "　♦ " +
    s.gems.toString(2).replaceAll("0", "").length +
    "　" +
    Math.floor(s.t / 60) +
    "/" +
    l.goal +
    " sn" +
    (s.mode === 2 ? " ♥ " + s.lives : "");
  const touch = matchMedia("(pointer:coarse)").matches;
  const button = (bit, i) =>
    touch
      ? bit === 16
        ? "Atış"
        : "Tut"
      : bit === 16
        ? local && seat !== i
          ? "↓"
          : "Q"
        : local && seat !== i
          ? "Enter"
          : "E";
  let tip = hints[k];
  if (k === "mirror" && !s.active)
    tip = "Ateş • Aynayı çevir　" + s.turn + "/" + (3 + s.mode);
  if (k in Temple.ranged && !s.active) {
    const who = Temple.ranged[k] ^ Number(!!s.seal);
    tip = (s.seal ? "Şimdi " + sides[who] : tip) + " • " + button(16, who);
  } else if (k === "hunt") {
    const phase = 3 - s.hp;
    tip = [
      "Su kökü tutsun • Ateş kalbe atsın",
      s.heat >= 30
        ? "Basınç hazır • Su ocağa atsın"
        : "Ateş • Vanayı tut ve basıncı yükselt",
      s.seal ? "Ateş • Buz zırhını parçala" : "Su • Zırhı dondur",
      phase % 2
        ? "Ateş aynayı tutsun • Su atsın"
        : "Su aynayı tutsun • Ateş atsın",
      "Ateş çapayı tutsun • Su kanada yüksekte atsın",
      "İki işaretten peş peşe atış yapın",
    ][l.world];
    if (!s.hp) tip = "Mühür kırıldı • Geçide ilerleyin";
    else if (s.hurt) tip = "Yeni işaretlere geçin";
  } else if (
    s.latched ||
    (s.active &&
      !["plate", "forge", "stream", "sail", "turbine", "spring"].includes(k))
  ) {
    tip =
      s.active && s.active < 400 && !s.latched
        ? Math.ceil(s.active / 60) + " sn • Geçidi aşın"
        : s.p.every((v) => v.x > 10)
          ? ""
          : k === "steam"
            ? "Buharla sağa yükselin"
            : "";
  } else if (k === "plate" && s.active) tip = "Plakada kal • Karşı kolu çek";
  else if (k === "river" && s.valve)
    tip = "Su • Zıplamayla yüzeye çık, karşı kolu tut";
  else if (["sail", "turbine"].includes(k) && s.active)
    tip = "Ateş • Karşıdaki kolu çek";
  if (s.p.every((v) => v.x > 13)) tip = "";
  const upper = Temple.fork(s);
  if (
    upper !== -1 &&
    !s.lift &&
    s.p.some((v) => v.x >= 12.8) &&
    Temple.connected(s)
  ) {
    tip =
      sides[upper] +
      " yukarı zıplasın • " +
      sides[1 - upper] +
      " aşağı yürüsün • Birlikte tutun";
    if (s.bond) tip = "Bağ kuruluyor…";
  }
  if (
    !local &&
    Math.abs(s.p[0].x - s.p[1].x) > 8 &&
    s.p[seat].x > Temple.end(s) - 1.3
  )
    tip = "Arkadaşın geride • Buraya ile işaret ver";

  if (
    k !== "hunt" &&
    s.p.some((v) => v.x < -0.72) &&
    !(s.secrets & (1 << s.segment))
  )
    tip = s.trail
      ? "Biriniz mührü tutarken diğeri sol zirveye çıksın"
      : "Gizli yol • Altın mühürde tut";
  if (s.p.some((v) => v.down)) tip = "Yaklaş ve Tut ile arkadaşını çek";
  if (s.p.some((v) => v.hang)) tip = "Zıpla veya arkadaşın seni çeksin";
  $("hint").hidden = !tip;
  $("hint").textContent = tip;
  if (k === "hunt")
    $("status").textContent =
      Temple.guardians[l.world] +
      "　" +
      "♥".repeat(s.hp) +
      "♡".repeat(3 - s.hp);
  tags.forEach((tag, i) => {
    const v = s.p[i],
      [x, y] = screen(v.x, v.y + 1.93, 0, i);
    const near = Math.abs(s.p[0].x - s.p[1].x) < 1.55;
    tag.style.left =
      Math.min(innerWidth - 44, Math.max(44, x + (near ? (i ? 37 : -37) : 0))) +
      "px";
    tag.style.top = Math.max(86, y) + "px";
    tag.textContent = v.signal
      ? messages[v.msg]
      : sides[i] + (!local && seat === i ? " • Sen" : "");
  });
}
requestAnimationFrame(frame);

function updatePreview() {
  preview($("char").value, +$("side").value);
}
$("side").onchange = $("char").onchange = updatePreview;
updatePreview();
