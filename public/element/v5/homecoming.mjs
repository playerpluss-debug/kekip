// Presentation only. Never delay authoritative completion or checkpoint writes.
export function homecoming(a, audio, reveal) {
  const box = document.querySelector("#coda");
  if (document.body.classList.contains("noSpeech") || document.querySelector("#still").checked ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return reveal();
  const line = box.querySelector("p"), skip = box.querySelector("button");
  const lines = [
    "Usta’nın kolundaki son düğüm çözüldü. İlk kez, fener kıyıya döndü.",
    a.dock.photo ? "Gölge · Duydun mu? İskelede çaldığımız ritim." :
      "Gölge · Bak, bize yol veriyor.",
    "Gece · O gece iki kez ışık yaktım. İkincisini gördün mü?",
    "Gölge · İlkinde yola çıkmıştım bile."
  ];
  let index = 0, timer;
  function finish() {
    clearTimeout(timer);
    box.hidden = true;
    skip.onclick = null;
    audio.change(17);
    reveal();
    document.querySelector("#finish button").focus({preventScroll:true});
  }
  function frame() {
    if (index === lines.length) return finish();
    if (index === 2) audio.change(16);
    box.dataset.frame = index;
    line.textContent = lines[index++];
    line.animate([{opacity:0,transform:"translateY(9px)"},{opacity:1}],{duration:800});
    timer = setTimeout(frame, 6000);
  }
  box.hidden = false;
  skip.onclick = finish;
  skip.focus({preventScroll:true});
  audio.change(15);
  frame();
}
