import { channel } from "./passage.mjs";
import { bindings } from "./keys.mjs";
// Separate input source so a pointer release never cancels a held physical key.
export function boatButton(boat, seat, n) {
  const k = boat?.prism?.keeper,
    phase = k?.phase;
  if (!boat) return true;
  if (phase === "wave") return n === 4;
  if (phase === "pull") return n === 8;
  if (phase === "brake") return n === (seat === k.fire ? 8 : -1);
  if (phase && !["align", "hook"].includes(phase)) return false;
  return (
    n === (seat === channel(boat).helm ? -1 : 8) || (!boat.prism && n === 4)
  );
}
export function controls(keyboard, local, signal) {
  const root = document.querySelector("#pads");
  const mobile = document.querySelector("#touch").checked;
  const home = document.querySelector("#home");
  home.hidden = local != null;
  home.onclick = () => location.reload();
  if (!mobile) return keyboard;
  document.body.classList.add("touch");
  const held = new Map(),
    edges = new Set();
  function clear() {
    held.clear();
    edges.clear();
    keyboard.clear();
  }
  function hold(id, codes) {
    const old = held.get(id) || [];
    for (const code of codes) if (!old.includes(code)) edges.add(code);
    held.set(id, codes);
  }
  const zones = local == null ? [0, 1] : [0];
  for (const i of zones) {
    const pad = document.createElement("div");
    pad.className = "pad";
    pad.setAttribute(
      "aria-label",
      local == null ? (i ? "Gölge" : "Gece") : "Kontroller",
    );
    root.append(pad);
    const row = bindings[i];
    for (const [label, index] of [
      ["Yön", -1],
      ["Atıl", 10],
      ["↶", 5],
      ["↷", 6],
      ["Ortala", 7],
      ["Takas", 9],
      ["Zıpla", 4],
      [i ? "L" : "F", 8],
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.dataset.index = index;
      b.setAttribute(
        "aria-label",
        { 5: "Kamerayı sola döndür", 6: "Kamerayı sağa döndür", 8: "Eylem" }[
          index
        ] || label,
      );
      pad.append(b);
      function track(e) {
        if (index !== -1) return hold(e.pointerId, [row[index]]);
        const r = b.getBoundingClientRect(),
          x = e.clientX - r.left - r.width / 2,
          y = e.clientY - r.top - r.height / 2;
        const d = Math.max(9, Math.hypot(x, y) * 0.38);
        hold(e.pointerId, [
          ...(Math.abs(x) > d ? [row[x < 0 ? 2 : 3]] : []),
          ...(Math.abs(y) > d ? [row[y < 0 ? 0 : 1]] : []),
        ]);
      }
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        track(e);
      };
      b.onpointermove = (e) => {
        if (b.hasPointerCapture(e.pointerId) && held.has(e.pointerId)) track(e);
      };
      b.onpointerup =
        b.onpointercancel =
        b.onlostpointercapture =
          (e) => held.delete(e.pointerId);
      b.oncontextmenu = (e) => e.preventDefault();
    }
  }
  window.addEventListener("blur", clear, { signal });
  document.addEventListener("visibilitychange", clear, { signal });
  signal.addEventListener(
    "abort",
    () => {
      root.replaceChildren();
      document.body.classList.remove("touch");
      home.hidden = true;
    },
    { once: true },
  );
  let lastLayout = "";
  function layout(boat) {
    const helm = boat ? channel(boat).helm : -1;
    const k = boat?.prism?.keeper,
      phase = k?.phase;
    const id = helm + ":" + !!boat?.prism + ":" + phase + ":" + k?.fire;
    if (lastLayout === id) return;
    lastLayout = id;
    for (const [i, pad] of Array.from(root.children).entries()) {
      pad.classList.toggle("aboard", !!boat);
      for (const b of pad.children) {
        const n = Number(b.dataset.index);
        const visible = boatButton(boat, local ?? i, n);
        if (!visible && !b.hidden) {
          const row = bindings[i],
            codes = n === -1 ? row.slice(0, 4) : [row[n]];
          for (const [pointer, active] of held)
            if (active.some((code) => codes.includes(code)))
              held.delete(pointer);
          for (const code of codes) edges.delete(code);
        }
        b.hidden = !visible;
        if (n === -1)
          b.textContent = phase === "brake" ? "Çark" : boat ? "Dümen" : "Yön";
        if (n === 4) b.textContent = boat ? "Tutun" : "Zıpla";
        if (n === 8)
          b.textContent =
            phase === "brake"
              ? "Isıt"
              : phase === "pull"
                ? "Çek"
                : boat
                  ? "Yelken"
                  : i
                    ? "L"
                    : "F";
        if ([-1, 4, 8].includes(n)) b.setAttribute("aria-label", b.textContent);
      }
    }
  }
  return {
    layout,
    clear,
    dispose: () => keyboard.dispose(),
    read(rig) {
      const k = keyboard.read(rig),
        row = bindings[rig.seat];
      function down(i) {
        for (const codes of held.values()) if (codes.includes(row[i])) return 1;
        return 0;
      }
      const x = down(3) - down(2),
        z = down(1) - down(0),
        c = Math.cos(rig.yaw),
        s = Math.sin(rig.yaw);
      if (x || z) {
        k.x = x * c - z * s;
        k.z = x * s + z * c;
      }
      if (down(8)) k.use = true;
      for (const [index, action] of [
        [4, "jump"],
        [10, "dash"],
        [7, "center"],
        [8, "press"],
        [9, "swap"],
      ])
        if (edges.delete(row[index])) k[action] = true;
      if (down(6) || down(5)) k.turn = down(6) - down(5);
      return k;
    },
  };
}
