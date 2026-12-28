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
      ready = panel.querySelector("button");
    let rigView,
      lastPacket = 0,
      state,
      latest,
      loaded = false,
      willing = false,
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
      if (!state) return reject(Error(message));
      ready.hidden = true;
      note.textContent = message + " · Sayfayı yenile.";
    }
    function pause(message) {
      if (closed) return;
      if (state) state.active = false;
      keys?.clear();
      turn = 0;
      center = false;
      ready.hidden = true;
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
          if (state && (state.seat !== res.seat || state.mode !== res.mode))
            return fail("Oda değişti");
          state = res;
          if (loaded) {
            socket.emit("loaded");
            if (willing) socket.emit("ready");
          }
          resolve(net);
        });
    });
    socket.on("room", (r) => {
      if (!state || closed) return;
      if (!r.active) pause("");
      state = r;
      note.textContent =
        "Davet " +
        r.code +
        " · " +
        (r.active
          ? "Bağlı"
          : r.online === 1
            ? r.started
              ? "Bağlantı bekleniyor"
              : "Arkadaşını davet et"
            : !r.loaded
              ? "Yükleniyor"
              : !r.ready
                ? "Başlamaya hazır mısın?"
                : "Diğer oyuncu bekleniyor");
      ready.hidden = !r.loaded || r.ready;
    });
    socket.on("state", (v) => {
      latest = v;
      lastPacket = performance.now();
    });
    ready.onclick = () => {
      willing = true;
      ready.blur();
      socket.emit("ready");
    };
    panel.querySelector(".exit").onclick = () => {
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
