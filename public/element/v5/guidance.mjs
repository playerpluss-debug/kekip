import { meter } from "./keeper.mjs";
import { activeGallery, galleryCard } from "./gallery.mjs";
import { working, shore } from "./sluice.mjs";
import { at, bells } from "./winch.mjs";
import { clearance } from "./passage.mjs";
import { aim, route, reef, waveAhead, safeSail, crest } from "./passage.mjs";
import { targets, band, near, stations, strokeOf, dwell } from "./dock.mjs";
import {
  anchor,
  reserve,
  onTile,
  windowStart,
  duration,
  sideOf,
} from "./relay.mjs";
import { spot, fillTime } from "./wish.mjs";
import { floating, floatTime } from "./lifeline.mjs";
import { onPlate } from "./launch.mjs";

const clamp = (v) => Math.max(0, Math.min(1, v));
// All values are derived from the same simulation snapshot as the action prompt.
export function guide(a, P, i) {
  const d = a.dock,
    b = a.skiff,
    p = P[i],
    q = P[1 - i],
    hot = a.fire === i;
  const card = (
    stage,
    name,
    detail = "",
    value = null,
    range = null,
    alert = false,
  ) => ({
    stage,
    name,
    detail,
    value: value === null ? null : clamp(value),
    range,
    alert,
  });
  if (b) {
    const { helm, x, low, lantern } = route(b),
      steer = i === helm;
    if (b.prism) {
      const info = b.prism.keeper && meter(b, i);
      if (info) return card(5, ...info);
      const r = b.prism,
        t = aim(b);
      if (!t)
        return card(
          5,
          "Geçit açıldı",
          "Dalga " + [1, 2, 4].filter((n) => b.medals & n).length + "/3",
          1,
        );
      return card(
        5,
        "Kristal " + (r.step + 1) + "/3",
        (steer ? "Yükseklik" : "Yön") +
          ((steer ? t.vertical : t.horizontal) ? " hazır" : " ayarlanıyor"),
        r.fill / 54,
      );
    }
    const title = (steer ? "Dümen" : "Yelken") + " · " + (b.index + 1) + "/12";
    if (b.stun) return card(4, title, "Tekrar", 1 - b.stun / 54, null, true);
    if (waveAhead(b))
      return card(
        4,
        title,
        (b.reserve ? "Buhar · " : b.lights ? "Fener ×" + b.lights + " · " : "") +
          (b.braced[1 - i] ? "Eşin hazır" : "Dalga"),
        (b.d - crest) / 15,
        null,
        !b.braced[i],
      );
    const reefed = reef(b),
      down = low || reefed;
    const ok = reefed ? b.sail <= 0.22 : safeSail(b);
    const detail = steer
      ? ok
        ? "Yelken hazır"
        : down
          ? "Yelken insin"
          : "Yelken açılsın"
      : Math.abs(x - b.x) <= clearance(lantern)
        ? "Rota hazır"
        : "Dümen dönüyor";
    return card(
      4,
      title,
      (lantern ? "Altın · " : b.retries >= 2 ? "Destek · " : "") + detail,
      steer ? (b.x + 8) / 16 : b.sail,
      steer
        ? [
            clamp((x + 8 - clearance(lantern)) / 16),
            clamp((x + 8 + clearance(lantern)) / 16),
          ]
        : down
          ? [0, 0.22]
          : [0.78, 1],
    );
  }
  if (floating(p) || floating(q)) {
    const r = (floating(p) ? p : q).ride;
    return card(
      0,
      "Kurtarma",
      ((r.len ?? floatTime) - r.age > 0
        ? (((r.len ?? floatTime) - r.age) / 60).toFixed(1)
        : "0") + " sn",
      1 - r.age / (r.len ?? floatTime),
      null,
      true,
    );
  }
  if (p.ride?.kind === "save" || q.ride?.kind === "save")
    return card(
      0,
      "Kurtarma",
      "Halat",
      (p.ride || q.ride).age / (p.ride || q.ride).len,
    );
  if (activeGallery(d)) return galleryCard(d.gallery, i, card);
  if (d.boarding) return card(3, "Yelkenler fora", "", d.boarding / 48);
  if (d.lit)
    return card(
      3,
      "Tekne",
      d.slack
        ? "Bırakın"
        : strokeOf(d) === 0
          ? "Sol halat"
          : strokeOf(d) === 1
            ? "Sağ halat"
            : "İki halat",
      d.haul / 72,
    );
  if (a.gate) {
    const r = d.relay;
    if (!r)
      return card(
        2,
        "Mercekler",
        "Hizalı " + d.angles.filter((v, j) => v === targets[j]).length + "/2",
      );
    const j = sideOf(r, q);
    if (r.extra)
      return card(
        2,
        "Son şans",
        anchor(r) === j ? "Eşin tutuyor" : "Bağı koru",
        1 - r.extra / reserve,
        null,
        true,
      );
    if (r.linked)
      return card(
        2,
        "Işık bağı",
        anchor(r) === j ? "Eşin tutuyor" : "Yedek 1,5 sn",
        1 - r.clock / duration(r),
      );
    return card(
      2,
      "Işık " + (1 + r.round) + "/3",
      r.caught[j]
        ? "Eşin yakaladı"
        : onTile(r, q)
          ? "Eşin hazır"
          : "Eşin yolda",
      r.clock ? r.clock / duration(r) : null,
      r.clock ? [windowStart(r) / duration(r), 1] : null,
    );
  }
  if (working(d) && shore(p) !== shore(q)) {
    const g = d.sluice;
    if (g.stage === "prime") {
      if (g.relief && !g.wide)
        return card(1, "Yan tahliye", "İkisi birlikte", g.relief / 90);
      return card(
        1,
        "İki katlı savak",
        g.wide ? "Tahliye açık" : "Bakır pim",
        g.heat / 100,
        [g.wide ? 0.35 : 0.55, 0.99],
      );
    }
    if (g.stage === "pump")
      return card(
        1,
        "Debi",
        "Yükseklik %" + Math.floor(g.rise),
        g.flow / 100,
        g.wide ? [0.2, 0.9] : [0.35, 0.69],
      );
    return card(
      1,
      {
        push: "Karşı ağırlık",
        reset: "Geri dönüş",
        catch: "Basamak",
        return: "İniş",
      }[g.stage],
      g.stage === "push" ? "Ray" : "Piston",
      (g.stage === "push" ? g.slide : g.rise) / 100,
    );
  }
  if (d.pins === 2) return card(1, "Köprü", "", d.bridge / 84);
  if (
    (p.floor === "far" || q.floor === "far") &&
    !P.some((v) => v.ride?.kind === "throw")
  ) {
    const [lo, hi] = band(d);
    return card(
      1,
      d.pins ? "Soğutma" : "Basınç",
      d.vent
        ? "Bekle"
        : !stations.some((pos) => near(q, pos))
          ? "Eşin yolda"
          : d.stable === dwell
            ? "Sabit"
            : Math.floor(d.pressure) + " / 100",
      d.pressure / 100,
      [lo / 100, hi / 100],
    );
  }
  if (at(p, bells) && !a.gate) {
    const e = d.echo;
    return card(
      0,
      d.photo ? "İlk fotoğraf" : "Çan düeti",
      d.photo ? "Hatıra" : e?.index ? "Tekrar" : "Üç vuruş",
      d.photo
        ? 1
        : ((e?.round || 0) * 6 +
            (e?.notes.length || 0) +
            Math.max(0, (e?.index || 1) - 1)) /
            12,
    );
  }
  if (spot(p) >= 0 || spot(q) >= 0)
    return card(
      0,
      "Dilek feneri",
      d.wish?.lit ? "Hatıra" : "İsteğe bağlı",
      (d.wish?.fill || 0) / fillTime,
    );
  const r = P.find((v) => v.ride?.kind === "throw")?.ride;
  if (r)
    return card(
      0,
      hot ? "Ateş bağı" : "İniş",
      r.linked ? "Bağ hazır" : "Bağ kuruluyor",
      hot ? r.charge / 36 : (r.x + 5) / 10,
      hot ? null : [0.785, 1],
    );
  if (a.carry >= 0)
    return card(
      0,
      "Fırlatma",
      onPlate(d.aim) ? "Hedef hazır" : "Nişan",
      (d.aim + 5) / 10,
      [0.785, 1],
    );
  if (d.winch && !d.winch.open)
    return card(
      0,
      "Ağ vinci",
      d.winch.jammed ? "Fren sıkıştı" : d.winch.turn ? "Bom dönüyor" : hot ? "Fren" : "Kova",
      d.winch[hot ? "heat" : "water"] / 48,
    );
  return card(0, "Kopuk Halat", hot ? "Taşıyıcı" : "Atlayıcı");
}
export function guidance(el, model, task, hot) {
  if (!el.classList.contains("voyage")) {
    el.classList.add("voyage");
    el.innerHTML =
      '<span class="voyage-title"><b></b><i></i><em></em></span><span class="voyage-action"></span><span class="voyage-meter"><i></i><b></b></span>';
  }
  const [top, action, meter] = el.children;
  const [name, steps, detail] = top.children;
  const write = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  write(name, model.name);
  write(detail, model.detail);
  // A drawn arrow also works in browsers with no diagonal arrow glyphs.
  const angle = ["↑","↗","→","↘","↓","↙","←","↖"].indexOf(task[0]);
  if(angle>=0){
    action.style.setProperty("--bearing",angle*45+"deg");
    action.dataset.direction=["İleri","Sağ ileri","Sağ","Sağ geri","Geri","Sol geri","Sol","Sol ileri"][angle];
    action.setAttribute("aria-label",action.dataset.direction+" · "+task.slice(1).trim());
  }else if(action.dataset.direction){
    delete action.dataset.direction;
    action.removeAttribute("aria-label");
  }
  write(action,angle<0?task:task.slice(1).trim());
  const stage = String(model.stage);
  if (steps.dataset.stage !== stage) {
    steps.dataset.stage = stage;
    steps.innerHTML = Array.from(
      { length: 6 },
      (_, j) =>
        '<span class="' +
        (j < model.stage ? "done" : j === model.stage ? "now" : "") +
        '"></span>',
    ).join("");
  }
  el.style.setProperty("--element", hot ? "#ffb572" : "#77e6fa");
  meter.hidden = model.value === null;
  if (!meter.hidden) {
    const [zone, needle] = meter.children;
    const range = model.range;
    zone.hidden = !range;
    if (range) {
      zone.style.left = range[0] * 100 + "%";
      zone.style.width = (range[1] - range[0]) * 100 + "%";
    }
    needle.style.width = range ? "4px" : model.value * 100 + "%";
    needle.style.left = range ? "calc(" + model.value * 100 + "% - 2px)" : "0";
  }
  el.classList.toggle("urgent", !!model.alert);
}
