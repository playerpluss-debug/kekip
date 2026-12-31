import { usesLeverAxes } from "./sluice.mjs";
// Only the local rig reads camera input. Position corrections are visual.
import { deck } from "./story.mjs";
export function reconcile(s, data, base, dt) {
  if (!data || data.t < s.t) return;
  const blend = 1 - Math.exp(-22 * dt);
  s.t = data.t;
  s.duet = data.duet;
  if (!s.duet) s.raft.z = data.z;
  if (data.tale) {
    s.tale = data.tale;
    s.confirmed = data.players;
    s.solids = deck(s.tale);
  } else s.solids.length = base;
  s.solids.push(...data.extra);
  data.players.forEach((next, i) => {
    const p = s.players[i],
      { x, y, z } = p;
    const snap =
      p.scene !== next.scene ||
      p.deaths !== next.deaths ||
      Math.hypot(x - next.x, y - next.y, z - next.z) > 2.5;
    Object.assign(p, next);
    if (!snap) {
      p.x = x + (next.x - x) * blend;
      p.z = z + (next.z - z) * blend;
      if (!next.floor) p.y = y + (next.y - y) * blend;
    }
  });
}
export function enter(mode, code, chapter) {
  return new Promise((resolve, reject) => {
    const socket = window.io("/element-v5", { forceNew: true });
    const panel = document.querySelector("#room"),
      note = panel.querySelector("span"),
      $ = (q) => document.querySelector(q),
      ready = $("#ready"),
      message = $("#message");
    function lobby(r) {
      $("#departure").hidden = true;
      $("#lobby").hidden = false;
      $("#status").textContent = "Kopuk Halat · Çevrim içi";
      $("#copy").textContent = r.code + " · Kopyala";
      $("#copy").onclick = async () => {
        try {
          await navigator.clipboard.writeText(r.code);
          message.textContent = "Kod kopyalandı.";
        } catch {
          message.textContent = "Davet kodun " + r.code;
        }
      };
      const crew = $("#crew");
      crew.replaceChildren();
      for (const [i, v] of r.crew.entries()) {
        const row = document.createElement("p"),
          hot = v.role === r.mode - 7;
        row.classList.toggle("hot", hot);
        row.textContent =
          v.name +
          (v.role === r.seat ? " (sen)" : "") +
          (i ? "" : " · Lobi sahibi") +
          "\n" +
          (v.role ? "Gölge" : "Gece") +
          (hot ? " · Ateş" : " · Su") +
          "　" +
          (!v.online ? "Bağlantı kesildi" : v.ready ? "Hazır" : "Bekliyor");
        crew.append(row);
      }
      const both = r.online === 2 && r.crew.every((v) => v.ready);
      message.textContent =
        r.offer === "received"
          ? "Arkadaşın karakter değiştirmek istiyor."
          : r.offer
            ? "Takas yanıtı bekleniyor"
            : r.online < 2
              ? "Arkadaşını davet et"
              : both
                ? r.host
                  ? "Yola çıkabilirsiniz"
                  : "Lobi sahibi bekleniyor"
                : "İkiniz de hazır olun";
      $("#exchange").textContent =
        (r.seat ? "Gece" : "Gölge") +
        (r.offer === "received"
          ? " · Takası kabul et"
          : r.crew.length === 2
            ? " · Takas iste"
            : " · Seç");
      $("#exchange").disabled = !!r.offer && r.offer === "sent";
      $("#exchange").onclick = () => socket.emit("role", 1 - r.seat);
      ready.textContent = r.ready ? "Hazır değilim" : "Hazırım";
      $("#launch").hidden = !r.host;
      $("#launch").disabled = !both;
      $("#launch").onclick = () => socket.emit("launch");
    }
    let rigView,
      lastPacket = 0,
      state,
      latest,
      loaded = false,
      launched = false,
      seq = 0,
      timer,
      keys,
      closed = false,
      base,
      turn = 0,
      center = false;
    const deadline = setTimeout(() => fail("Odaya bağlanılamadı."), 15000);
    function close() {
      if (closed) return;
      closed = true;
      clearTimeout(deadline);
      clearInterval(timer);
      socket.disconnect();
    }
    function fail(message) {
      if (closed) return;
      close();
      if (!launched) return reject(Error(message));
      note.textContent = message;
      $("#back").textContent = "Menü";
      $("#back").onclick = $("#finish button").onclick = () =>
        location.reload();
    }
    function pause(message) {
      if (closed) return;
      if (state) state.active = false;
      keys?.clear();
      turn = 0;
      center = false;
      if (!launched) $("#message").textContent = message;
      note.textContent = message;
    }
    socket.on("disconnect", (why) => {
      if (why === "io server disconnect")
        return fail("City bağlantısı sonlandı");
      pause("Bağlantı kesildi · Yeniden bağlanılıyor…");
    });
    socket.on("connect_error", () => {
      if (!socket.active) fail("City oturumu doğrulanamadı");
    });
    socket.on("ended", () => fail("Oda kapandı"));
    socket.on("connect", () => {
      socket
        .timeout(8000)
        .emit("enter", { mode, code, chapter }, (err, res) => {
          if (err || res?.error) return fail(res?.error || "Oda yanıt vermedi");
          clearTimeout(deadline);
          code = res.code;
          if (launched && (state.seat !== res.seat || state.mode !== res.mode))
            return fail("Oda değişti");
          state = res;
          if (loaded) {
            socket.emit("loaded");
          }
        });
    });
    socket.on("room", (r) => {
      if (!state || closed) return;
      if (!r.active) pause("");
      state = r;
      if (!r.launched && launched) return reopen(r.code);
      if (!r.launched) return lobby(r);
      if (!launched) {
        launched = true;
        $("#lobby").hidden = true;
        $("#departure").hidden = false;
        resolve(net);
      }
      note.textContent = r.active
        ? "Bağlı"
        : r.online < 2
          ? "Bağlantı bekleniyor"
          : "Sahne yükleniyor…";
    });
    socket.on("lobby", reopen);
    function reopen(code) {
      close();
      location.hash = "lobi-" + code;
      location.reload();
    }
    $("#back").onclick = () => socket.emit("lobby");
    socket.on("state", (v) => {
      latest = v;
      lastPacket = performance.now();
    });
    ready.onclick = () => {
      ready.blur();
      socket.emit("ready");
    };
    $(".setup .exit").onclick = panel.querySelector(".exit").onclick = () => {
      if (!socket.connected) return location.reload();
      socket.timeout(2200).emit("leave", () => location.reload());
    };
    const net = {
      get active() {
        return !!state?.active && !closed;
      },
      get mode() {
        return state.mode;
      },
      get seat() {
        return state.seat;
      },
      close,
      start(s, input, rig) {
        rigView = rig;
        keys = input;
        base = s.solids.length;
        panel.hidden = false;
        document.querySelectorAll("aside section").forEach((section, i) => {
          section.hidden = i !== state.seat;
          section.style.width = "100%";
          section.style.border = "0";
          section.querySelector("footer").style.width = "100%";
          section.querySelector("footer").textContent =
            "WASD · Boşluk · Q / E · R";
        });
        loaded = true;
        if (socket.connected) socket.emit("loaded");
        timer = setInterval(() => {
          if (
            !socket.connected ||
            !state.active ||
            closed ||
            performance.now() - lastPacket > 1100
          )
            return;
          const v = keys.read({
            seat: 0,
            yaw:
              s.tale?.skiff ||
              usesLeverAxes(s.tale?.dock?.sluice, state.seat) ||
              s.tale?.chapter === 4 ||
              ["throw", "carry"].includes(s.players[state.seat].ride?.kind)
                ? 0
                : (rig.screenYaw ?? rig.yaw),
          });
          turn = v.turn;
          center ||= v.center;
          const { x, z, use, press, jump, dash, swap } = v;
          socket.emit("input", {
            seq: ++seq,
            x,
            z,
            use,
            press,
            jump,
            dash,
            swap,
          });
        }, 1000 / 30);
      },
      update(s, dt) {
        reconcile(s, latest, base, dt);
        const marker = document.querySelector("#partner");
        if (!state.active || closed) {
          marker.hidden = true;
          return;
        }
        const me = s.players[state.seat],
          other = s.players[1 - state.seat];
        const x = other.x - me.x,
          z = other.z - me.z,
          distance = Math.hypot(x, z);
        const lag = performance.now() - lastPacket > 1100;
        marker.hidden = !lag && distance < 5;
        if (!marker.hidden) {
          const angle = Math.atan2(x, -z) - (rigView.screenYaw ?? rigView.yaw);
          marker.firstElementChild.style.transform = "rotate(" + angle + "rad)";
          marker.firstElementChild.hidden = lag;
          const label = lag
            ? "Bağlantı gecikiyor"
            : (state.seat ? "Gece" : "Gölge") +
              " · " +
              Math.round(distance) +
              " m";
          if (marker.lastElementChild.textContent !== label)
            marker.lastElementChild.textContent = label;
        }
      },
      camera() {
        const command = { turn, center };
        center = false;
        return command;
      },
    };
  });
}

