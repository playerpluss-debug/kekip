export const titles = [
  "Ana menü",
  "Lobi",
  "İki kişilik yol",
  "Liman",
  "Vinç",
  "Piston",
  "Sinyal evi",
  "Kırılan galeri",
  "Tekne",
  "Açık deniz",
  "Ufuk",
  "Fırtına",
  "Usta",
  "Mücadele",
  "Kurtarma",
  "Gün ışığı",
  "Gece ve Gölge",
  "Zafer",
];
export const tracks = titles.map((_, i) => i + 6);
export function sceneCue(a) {
  if (a.finished) return 17;
  const b = a.skiff,
    d = a.dock,
    k = b?.prism?.keeper;
  if (k) {
    if (k.phase === "free") return b.prism.open < 44 ? 15 : 16;
    if (k.phase === "pull") return 14;
    return k.phase === "hook" ? 12 : 13;
  }
  if (b) return b.index < 5 ? 9 : b.index < 8 ? 10 : 11;
  if (
    d.gallery?.escape ||
    ["swing", "crack", "air", "net", "tension", "catchNet"].includes(
      d.gallery?.phase,
    )
  )
    return d.gallery.phase === "clear" ? 8 : 7;
  if (d.lit) return 8;
  if (d.gallery || d.relay || d.bridge >= 84) return 6;
  if (d.sluice) return 5;
  if (d.winch?.open) return 3;
  if (d.winch?.active || d.winch?.jammed || d.winch?.heat || d.winch?.water) return 4;
  return a.age < 45 ? 2 : 3;
}
export const effects = {
  swim: "bubble",
  cast: "swing",
  unitedHands: "chimes",
  grip: "lock_01",
  save: "heal",
  heat: "magic3",
  cool: "bubble",
  tether: "latch",
  united: "chimes",
  grab: "lock_01",
  wish: "heal",
  haul: "wood01",
  wave: "impactsoft",
  lantern: "chimes",
  shield: "magic3",
  crash: "impactsoft",
  steam: "bubble",
  tug: "latch",
  lock: "lock_01",
  open: "chimes",
  fire: "magic3",
  water: "bubble",
  jump: "swing",
  land: "jumpland",
  stone: "fsstone3",
  wood: "wood01",
  crack: "glass2",
  ui: "click_1",
  sea: "fssea",
  birds: "forest3",
};
export const bank = {
  bubble: {
    file: "audio/oga-rpg-pack_rpg_sound_pack_inventory_bubble2-0f4207a.mp3",
    source: "https://opengameart.org/content/rpg-sound-pack",
    author: "artisticdude",
    license: "CC0-1.0",
    title: "bubble2",
  },
  swing: {
    file: "audio/oga-rpg-pack_rpg_sound_pack_battle_swing3-ccade8f.mp3",
    source: "https://opengameart.org/content/rpg-sound-pack",
    author: "artisticdude",
    license: "CC0-1.0",
    title: "swing3",
  },
  lock_01: {
    file: "audio/r2-rpg-lock_01-fx-009ccaa.mp3",
    source: "https://opengameart.org/content/80-cc0-rpg-sfx",
    author: "rubberduck",
    license: "CC0-1.0",
    title: "Tuzak kilidi",
  },
  heal: {
    file: "audio/r3-fsheal-fx-74af612.mp3",
    source: "https://freesound.org/people/colorsCrimsonTears/sounds/562292/",
    author: "colorsCrimsonTears",
    license: "CC0-1.0",
    title: "RPG iyileşme",
  },
  magic3: {
    file: "audio/r3-magic3-fx-aad3409.mp3",
    source: "https://opengameart.org/content/magic-spell-sfx",
    author: "JaggedStone",
    license: "CC0-1.0",
    title: "Fantastik büyü efekti 3",
  },
  latch: {
    file: "audio/rpg-audio_metallatch-d3993a7.mp3",
    source: "https://kenney.nl/assets/rpg-audio",
    author: "Kenney",
    license: "CC0-1.0",
    title: "metalLatch",
  },
  chimes: {
    file: "audio/r2-ui-chimes-fx-9d1a61d.mp3",
    source:
      "https://opengameart.org/content/ui-sound-effects-button-clicks-user-feedback-notifications",
    author: "Robin Lamb",
    license: "CC0-1.0",
    title: "Ödül melodisi",
  },
  wood01: {
    file: "audio/oga-footsteps_wood01-1128dc4.mp3",
    source:
      "https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud",
    author: "TinyWorlds",
    license: "CC0-1.0",
    title: "wood01",
  },
  impactsoft: {
    file: "audio/impact-sounds_impactsoft_heavy_003-405bc6e.mp3",
    source: "https://kenney.nl/assets/impact-sounds",
    author: "Kenney",
    license: "CC0-1.0",
    title: "impactSoft heavy 003",
  },
  jumpland: {
    file: "audio/r3-jumpland-fx-e448878.mp3",
    source: "https://opengameart.org/content/jump-landing-sound",
    author: "MentalSanityOff",
    license: "CC0-1.0",
    title: "Karakter sıçrama ve iniş",
  },
  fsstone3: {
    file: "audio/r3-fsstone3-fx-082557c.mp3",
    source: "https://freesound.org/people/Wdomino/sounds/517118/",
    author: "Wdomino",
    license: "CC0-1.0",
    title: "Taş zemin adımı 1",
  },
  glass2: {
    file: "audio/r3-fsglass2-fx-473011a.mp3",
    source: "https://freesound.org/people/BlondPanda/sounds/778608/",
    author: "BlondPanda",
    license: "CC0-1.0",
    title: "Cam parçaları çarpışması",
  },
  click_1: {
    file: "audio/r2-ui-click_1-fx-b5efd18.mp3",
    source:
      "https://opengameart.org/content/ui-sound-effects-button-clicks-user-feedback-notifications",
    author: "Robin Lamb",
    license: "CC0-1.0",
    title: "Kısa buton",
  },
  fssea: {
    file: "audio/r3-fssea-amb-d41ad1f.mp3",
    source: "https://freesound.org/people/SamsterBirdies/sounds/578524/",
    author: "SamsterBirdies",
    license: "CC0-1.0",
    title: "Sakin deniz dalgaları",
  },
  forest3: {
    file: "audio/field-forest3-c1e502d.mp3",
    source: "https://bigsoundbank.com/forest-3-s2715.html",
    author: "BigSoundBank",
    license: "CC0-1.0",
    title: "Ormanda kuşlar",
  },
};

// Sound, original Foley reel. Each excerpt is cut to a separate local file.
const reel = [
  "Zincir",
  "Çıkrık",
  "Basınç vanası",
  "Alev",
  "Su akışı",
  "Suya düşüş",
  "Dişli",
  "Halat",
  "Tahta kırılması",
  "Yelken",
  "Dalga",
  "Sis düdüğü",
];
for (const [event, index] of Object.entries({
  tug: 0,
  haul: 1,
  steam: 2,
  fire: 3,
  water: 4,
  swim: 5,
  gear: 6,
  cast: 7,
  crack: 8,
  sail: 9,
  wave: 10,
  horn: 11,
  vent: 2,
  release: 0,
  rope: 7,
})) {
  const id = "foley" + index;
  effects[event] = id;
  bank[id] = {
    file: "foley/" + index + ".mp3",
    title: reel[index],
    author: "OpenAI Sound",
    license: "Proje için üretildi · 1,99 sn kesit, giriş ve çıkış yumuşatıldı",
    source: null,
  };
}
// Separate from the legacy bank to preserve old recordings and provenance.
export const deckEvents = {
  wood: "İskelede adım", steel: "Metal adım", splashStep: "Islak adım",
  sail: "Yelken gerildi", rope: "Halat gerildi", pawl: "Vinç mandalı",
  lens: "Mercek hizalandı", relief: "Buhar tahliyesi", impact: "Kanca darbesi",
  crack: "Tahta yarıldı", shipBell: "İskele çanı", spray: "Dalga serpintisi",
};
Object.entries(deckEvents).forEach(([event, title], i) => {
  const id = "deck" + i;
  effects[event] = id;
  bank[id] = { title, file: "deck/" + i + ".mp3", author: "OpenAI Sound",
    source: null, license: "Kopuk Halat için özgün üretim · 24 sn kayıttan kesit" };
});
export const urlFor = (id) =>
  bank[id].source
    ? "/party-lab/kekipoly-audio/" + bank[id].file
    : new URL("./" + bank[id].file, import.meta.url).href;

// Use chapter time, not frame count. A short interaction may end before its
// music settles. Keep the current bed in that case. Never restart an earlier
// theme on a released lever, a retry or an out-of-order snapshot.
export function scoreDirector() {
  let playing, pending, since, started, age = -1;
  return (a) => {
    if (a.finished) return 17;
    if (a.age < age) return playing;
    age = a.age;
    const cue = sceneCue(a);
    if (playing == null) {
      playing = cue;
      started = age;
    }
    if (cue !== pending) {
      pending = cue;
      since = age;
    }
    if (cue <= playing) return playing;
    // The first hook and the actual release are story beats. Keep daylight
    // through the waterfall. The epilogue controls the couple's theme.
    if (cue === 16 && playing === 15) return playing;
    if (cue === 14 && age - since < 120) return playing;
    if (cue === 12 || cue === 15 ||
        (age - since >= 36 && age - started >= 300)) {
      playing = cue;
      started = age;
    }
    return playing;
  };
}
