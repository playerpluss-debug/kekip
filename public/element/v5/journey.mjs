import { chapters } from "./tide.mjs";
import { titles, limit } from "./story.mjs";
import { bends, winds, seeds } from "./garden.mjs";
export const names = [
  ...titles,
  "Çiçek geçidi",
  "Rüzgâr yelkeni",
  "El değiştiren ışık",
  "Bahçe finali",
  ...chapters,
  "Köklerin Kalbi",
];
const sizes = [
  ...limit,
  bends.length,
  winds.length,
  seeds.length,
  1,
  ...chapters.map(() => 1),
  12,
];
function valid(v) {
  return (
    v &&
    Number.isInteger(v.chapter) &&
    Number.isInteger(v.step) &&
    v.step >= 0 &&
    v.step < sizes[v.chapter] &&
    [0, 1].includes(v.fire)
  );
}
// Local checkpoints are convenience bookmarks only, never rewards or room state.
export function journal(user, online, storage = () => window.localStorage) {
  const key = (n) =>
    "kekip.element.v5.1." +
    encodeURIComponent(user) +
    "." +
    (online ? "room" : "local") +
    "." +
    (n === 18 ? "roots" : n >= 12 ? "tide" : n >= 8 ? "garden" : "pier");
  function read(n) {
    if (!user) return null;
    try {
      const v = JSON.parse(storage().getItem(key(n)));
      if (valid(v) && key(v.chapter) === key(n))
        return { chapter: v.chapter, step: online ? 0 : v.step, fire: v.fire };
    } catch {}
    return null;
  }
  let last = "";
  function save(a) {
    if (!user || !valid(a)) return false;
    const { chapter, fire } = a,
      step = online ? 0 : a.step;
    const id = chapter + "-" + step + "-" + fire;
    if (last === id) return true;
    last = id;
    try {
      const prev = read(chapter);
      if (
        prev &&
        (prev.chapter > chapter ||
          (prev.chapter === chapter && prev.step > step))
      )
        return true;
      storage().setItem(key(chapter), JSON.stringify({ chapter, step, fire }));
      return true;
    } catch {
      return false;
    }
  }
  return { read, save };
}
export function menu() {
  const mode = document.querySelector("#mode"),
    link = document.querySelector("#link"),
    pick = document.querySelector("#chapter"),
    info = document.querySelector("#bookmark");
  let name;
  function refresh() {
    const m = mode.selectedIndex,
      online = link.selectedIndex !== 0;
    pick.parentElement.hidden = m < 3 || link.selectedIndex === 2;
    if (pick.parentElement.hidden) return;
    const first = m >= 9 ? 18 : m >= 7 ? 12 : m >= 5 ? 8 : 0,
      end = first === 18 ? 19 : first === 12 ? 17 : first ? 11 : 7;
    const v = journal(name, online).read(first);
    pick.replaceChildren();
    if (v && v.chapter !== end)
      pick.add(
        new Option(
          "Devam · " + names[v.chapter] + (v.step ? " · " + (v.step + 1) : ""),
          "resume",
        ),
      );
    for (let i = first; i < end; i++)
      pick.add(new Option(i - first + 1 + " · " + names[i], i));
    info.textContent =
      (v?.chapter === end ? "Tamamlandı · " : "") +
      (online
        ? "Yeni oda seçilen bölümden başlar."
        : "En ileri kontrol noktası bu tarayıcıda saklanır.");
  }
  mode.addEventListener("change", refresh);
  link.addEventListener("change", refresh);
  refresh();
  fetch("/api/account/me", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  })
    .then((r) => r.json())
    .then(({ user }) => {
      if (pick.disabled || !user?.username) return;
      const previous = pick.value;
      name = user.username;
      refresh();
      if (pick.dataset.manual) pick.value = previous;
    })
    .catch(() => {});
  pick.onchange = () => (pick.dataset.manual = "1");
  return (username, m, type) => {
    const book = journal(username, !!type);
    const v =
      m >= 3 && type !== 2
        ? pick.value === "resume"
          ? book.read(m >= 9 ? 18 : m >= 7 ? 12 : m >= 5 ? 8 : 0)
          : { chapter: Number(pick.value), step: 0 }
        : null;
    return { book, start: v, mode: m };
  };
}
