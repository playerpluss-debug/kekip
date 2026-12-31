// The boat snapshot owns the timing. A same-frame brace still works as before.
// Lead with water, then flash the boiler with fire for a reserve safety charge.
export function prime(b, fire, keys) {
  if (b.primeTicks) b.primeTicks--;
  const water = 1 - fire;
  if (keys[fire].jump && !b.braced[fire] && b.braced[water] &&
      b.primeTicks > 0 && b.primeTicks <= 48 && b.chargedAt !== b.index) {
    b.chargedAt = b.index;
    b.reserve = true;
    b.primeTicks = 0;
  }
  if (keys[water].jump && !b.braced[water] && !b.braced[fire])
    b.primeTicks = 54;
}

export function braceHint(b, i, fire, jump) {
  if (b.reserve && b.chargedAt === b.index && b.braced.every(Boolean)) return "Buhar hazır · Bir dalga koruması";
  if (b.reserve || b.braced[fire] || (b.braced[1-fire] && !b.primeTicks) || b.d < 13) return;
  if (i !== fire) return b.braced[i] ? "Su hazır · Ateşin sırası" : jump+" · Önce Su tutunsun";
  if (!b.braced[i] && b.primeTicks > 0 && b.primeTicks <= 48)
    return jump+" · Şimdi! Buhar üret";
  return jump+" · Su’dan sonra tutun";
}

// One shared smooth impulse for rigging, lighting and the operator.
export function load(a) {
  const w=a.dock.winch, g=a.dock.sluice, k=a.skiff?.prism?.keeper;
  if (k?.phase==="brake") return Math.min(1,k.heat/60);
  if (a.skiff) return a.skiff.surge ? Math.sin(Math.PI*a.skiff.surge/48) : 0;
  if (g && g.stage!=="done") return Math.min(1, (g.rise+g.slide)/100);
  return w && !w.open ? Math.min(w.water,w.heat)/48 : 0;
}
