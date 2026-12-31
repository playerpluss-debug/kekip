export function logbook(a, ticks) {
  const d = a.dock,
    b = a.skiff,
    k = b.prism.keeper;
  const count = (mask) => [1, 2, 4].filter((bit) => mask & bit).length;
  const waves = count(b.medals),
    lamps = Number(!!(b.litGates & 4)) + Number(!!(b.litGates & 64));
  const badges = [];
  if (waves === 3) badges.push("Dalga ustaları");
  if (lamps === 2) badges.push("Fener avcıları");
  if (k.inTime === 2) badges.push("Aynı ritimde");
  if (k.balanced >= 65) badges.push("Usta makinistler");
  if (d.wish?.lit) badges.push("İki kişilik dilek");
  const seconds = Math.floor(ticks / 60);
  return [
    "Oyun süresi · " +
      Math.floor(seconds / 60) +
      " dk " +
      (seconds % 60) +
      " sn",
    "Ortak dalga · " + waves + "/3　 Fener · " + lamps + "/2",
    "Eşini kurtarma · " + (d.rescues || 0) + "　 Birlikte çekiş · " + k.pulls,
    "Hatıra · " + (d.wish?.lit ? "Dilek feneri" : "Bulunamadı"),
    badges.length
      ? "Rozetler · " + badges.join(" / ")
      : "İki çekişte de aynı anda basarak rozet kazanabilirsiniz.",
  ];
}
