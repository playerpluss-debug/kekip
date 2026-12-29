// Brass insets follow the axis of the boards. Keep the playable centre clear.
export function inlay(put, x, y, z, r, c) {
  const length = Math.min(1.3, r);
  for (const side of [-1, 1]) {
    put(
      "box",
      c,
      x + side * length * 0.24,
      y,
      z,
      0.39 * length,
      0.032,
      0.071,
      0,
      -side * 0.47,
    );
    put(
      "box",
      0xbc8046,
      x + side * length * 0.47,
      y,
      z + 0.11,
      0.088,
      0.026,
      0.088,
      0,
      0.785,
    );
  }
}
