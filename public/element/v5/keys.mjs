export const bindings = [
  "KeyW KeyS KeyA KeyD Space KeyQ KeyE KeyR KeyF KeyT KeyC",
  "ArrowUp ArrowDown ArrowLeft ArrowRight ShiftRight Comma Period Enter KeyL KeyP KeyK",
].map((v) => v.split(" "));
export function keyboard(el, layout = bindings) {
  const physical = new Map(),
    down = new Set(),
    edge = new Set();
  function key(e) {
    let k = e.code;
    if (e.key === "," || e.key === ".") k = e.key === "," ? "Comma" : "Period";
    if (physical.has(e.code)) k = physical.get(e.code);
    if (!layout.some((row) => row.includes(k))) return;
    e.preventDefault();
    if (e.type === "keyup") {
      physical.delete(e.code);
      down.delete(k);
    } else if (!e.repeat) {
      physical.set(e.code, k);
      edge.add(k);
      down.add(k);
    }
  }
  function clear() {
    physical.clear();
    down.clear();
    edge.clear();
  }
  const events = { keydown: key, keyup: key, blur: clear };
  for (const k in events) el.addEventListener(k, events[k]);
  return {
    clear,
    dispose() {
      for (const k in events) el.removeEventListener(k, events[k]);
      clear();
    },
    read({ seat, yaw }) {
      const [u, b, l, r, j, q, e, h, action, swap, burst] = layout[seat];
      const x = down.has(r) - down.has(l),
        z = down.has(b) - down.has(u),
        a = Math.cos(yaw),
        s = Math.sin(yaw);
      return {
        x: x * a - z * s,
        z: x * s + z * a,
        use: down.has(action),
        press: edge.delete(action),
        swap: edge.delete(swap),
        jump: edge.delete(j),
        dash: edge.delete(burst),
        turn: down.has(e) - down.has(q),
        center: edge.delete(h),
      };
    },
  };
}
export function views(w, h, local = null) {
  const half = Math.floor(w / 2);
  return local === null
    ? [
        [0, 0, half, h],
        [1, half, w - half, h],
      ]
    : [[local, 0, w, h]];
}
