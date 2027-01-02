/* City games stay unavailable until their dedicated playable scene is explicitly registered. */
export const archivedGames=Object.freeze([
  {
    "id": "battleship",
    "title": "Amiral Battı",
    "category": "Strateji",
    "cover": "/images/amiral-batti.webp",
    "scene": null
  },
  {
    "id": "football",
    "title": "KEKIP Football",
    "category": "Spor",
    "cover": "/images/futbol-kariyer.webp",
    "scene": null
  },
  {
    "id": "late-answer",
    "title": "Geç Cevap",
    "category": "Parti",
    "cover": "/images/gecikmeli-cevap-lobi.webp",
    "scene": null
  },
  {
    "id": "arena",
    "title": "KEKIP Arena",
    "category": "Rekabet",
    "cover": "/images/kekip-arena-splash.webp",
    "scene": "/arena.html?city=1"
  },
  {
    "id": "mikrofon-sende",
    "title": "Mikrofon Sende",
    "category": "Parti",
    "cover": "/images/mikrofon-sende.webp",
    "scene": null
  },
  {
    "id": "mahkeme",
    "title": "Mahkeme",
    "category": "Parti",
    "cover": "/images/mahkeme.webp",
    "scene": null
  },
  {
    "id": "acik-artirma",
    "title": "Açık Artırma",
    "category": "Parti",
    "cover": "/images/acik-artirma.webp",
    "scene": null
  },
  {
    "id": "ayni-kafadayiz",
    "title": "Aynı Kafadayız",
    "category": "Parti",
    "cover": "/images/ayni-kafadayiz.webp",
    "scene": null
  },
  {
    "id": "gizli-gorev",
    "title": "Gizli Görev",
    "category": "Parti",
    "cover": "/images/gizli-gorev.webp",
    "scene": null
  },
  {
    "id": "kim-soyledi",
    "title": "Kim Söyledi?",
    "category": "Parti",
    "cover": "/images/kim-soyledi.webp",
    "scene": null
  },
  {
    "id": "is-gorusmesi",
    "title": "İş Görüşmesi",
    "category": "Parti",
    "cover": "/images/is-gorusmesi.webp",
    "scene": null
  },
  {
    "id": "hikaye-kaosu",
    "title": "Hikâye Kaosu",
    "category": "Parti",
    "cover": "/images/hikaye-kaosu.webp",
    "scene": null
  },
  {
    "id": "kaderin",
    "title": "Kaderin",
    "category": "Parti",
    "cover": "/images/kaderin.webp",
    "scene": null
  },
  {
    "id": "hayatta-kalma-konseyi",
    "title": "Hayatta Kalma Konseyi",
    "category": "Parti",
    "cover": "/images/hayatta-kalma-konseyi.webp",
    "scene": null
  }
].map(game=>Object.freeze({...game,archived:true})));
export const games=Object.freeze([Object.freeze({id:'kekipoly',title:'Kekipoly',category:'Strateji',cover:'/images/kekipoly-splash.webp',scene:'/party-lab/arena-world-lobby.html'})]);
// Temporarily disabled in City; the actual game and its URL are retained.
export const hiddenCityGames=Object.freeze([Object.freeze({id:'element',title:'Element Tapınağı',category:'Macera',cover:'/element/cover.svg',scene:'/element/v5/index.html',hidden:true})]);
export function gameSceneHref(game){const path=game?.scene;if(game?.archived||game?.hidden||game?.id==='element')return null;if(game?.id==='kekipoly'&&path==='/party-lab/arena-world-lobby.html')return path;return typeof path==='string'&&/^\/party-lab\/game-scenes\/[a-z0-9-]+\.html$/.test(path)?path:null;}
