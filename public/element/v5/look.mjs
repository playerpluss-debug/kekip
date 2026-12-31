// Capture the seat at pointer-down. A drag may cross the split or leave the canvas.
export function look(canvas, seat, signal) {
  const active = new Map();
  const deltas = [{}, {}];
  function clear() {
    active.clear();
    deltas[0] = {};
    deltas[1] = {};
  }
  const on = (el, name, fn) =>
    el.addEventListener(name, fn, { signal, passive: false });
  function owner(e) {
    const rect = canvas.getBoundingClientRect();
    return seat ?? Number(e.clientX >= rect.left + Math.floor(rect.width / 2));
  }
  on(canvas, "pointerdown", (e) => {
    if (e.button !== 0) return;
    const i = owner(e);
    for (const p of active.values()) if (p.i === i) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    active.set(e.pointerId, { i, x: e.clientX, y: e.clientY });
  });
  on(canvas, "pointermove", (e) => {
    const p = active.get(e.pointerId);
    if (!p) return;
    const d = deltas[p.i],
      scale = (e.pointerType === "touch" ? 0.009 : 0.005) * Number(canvas.ownerDocument?.body?.dataset.sensitivity || 1);
    d.yaw = (d.yaw || 0) + (e.clientX - p.x) * scale;
    d.pitch = (d.pitch || 0) + (e.clientY - p.y) * scale;
    p.x = e.clientX;
    p.y = e.clientY;
  });
  for (const kind of ["pointerup", "pointercancel", "lostpointercapture"])
    on(canvas, kind, (e) => active.delete(e.pointerId));
  on(canvas, "wheel", (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const d = deltas[owner(e)];
    d.zoom =
      (d.zoom || 0) +
      Math.sign(e.deltaY) *
        Math.min(0.6, Math.abs(e.deltaY) * (e.deltaMode ? 0.15 : 0.005));
  });
  on(window, "blur", clear);
  on(document, "visibilitychange", clear);
  return {
    clear,
    read(i) {
      const d = deltas[i];
      deltas[i] = {};
      return d;
    },
  };
}
