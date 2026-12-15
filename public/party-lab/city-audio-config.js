/* KEKIP City audio: prepared approved-recording configuration.
 * Public CDN byte/CORS verification: 38/38 (run 49573336327).
 * No sound is enabled until dashboard and real-browser release gates pass.
 * Only logical paths: the existing CDN resolver performs every audio fetch.
 * Footsteps, jump takeoff, reel and long cooking foley are held for audition.
 */
(function(root){
'use strict';
const release=Object.freeze({mediaCommit:"452ac24672dcbbf38d007ce1562ae8308178b298",dashboardConfirmed:false,browserPlaybackConfirmed:false});
const assets={
  "M08": {
    "approved": true,
    "src": "/party-lab/audio/m08.ogg",
    "bus": "music",
    "volume": 0.62,
    "loop": true,
    "sha256": "8a701a803f365c8fe1257b2e18276a7fa8b0d62a9af601f973d43ccf4e354705",
    "author": "pebonius",
    "license": "CC0",
    "source": "https://opengameart.org/content/calm-music-0"
  },
  "M10": {
    "approved": true,
    "src": "/party-lab/audio/m10.ogg",
    "bus": "music",
    "volume": 0.58,
    "loop": true,
    "sha256": "2b9b9fc512c34d52b999ed1fd7e01f960f830f3defc5d2241f6e02f8be81ef77",
    "author": "Kistol",
    "license": "CC0",
    "source": "https://opengameart.org/content/forget-me-not"
  },
  "M14": {
    "approved": true,
    "src": "/party-lab/audio/m14.ogg",
    "bus": "music",
    "volume": 0.52,
    "loop": true,
    "sha256": "1546f1e6d7f42e380b9f608a41e640f98ed48a96f3df3bc704663f4c824f2e8d",
    "author": "CleytonKauffman",
    "license": "CC0",
    "source": "https://opengameart.org/content/exploration-theme"
  },
  "M06": {
    "approved": true,
    "src": "/party-lab/audio/m06.ogg",
    "bus": "music",
    "volume": 0.55,
    "loop": true,
    "sha256": "43289fcf8daa8d042a0a5f7078816fa3328ea647413dfabe51a81163e8991002",
    "author": "OatCog",
    "license": "CC0",
    "source": "https://opengameart.org/content/coffee-house-bump"
  },
  "M23": {
    "approved": true,
    "src": "/party-lab/audio/m23.ogg",
    "bus": "music",
    "volume": 0.55,
    "loop": true,
    "sha256": "694e109421e0a1d8fa88463659de00acb84a8a83dc9c899215bfd5da5dc9ae9e",
    "author": "Brandon Morris / AntumDeluge",
    "license": "CC0",
    "source": "https://opengameart.org/content/feel-good-island-loop"
  },
  "M31": {
    "approved": true,
    "src": "/party-lab/audio/m31.ogg",
    "bus": "music",
    "volume": 0.52,
    "loop": true,
    "sha256": "da95a6c87759d0b82f6153970a19c345a30241f2705b798eaca93b0a40e209e8",
    "author": "Fupi",
    "license": "CC0",
    "source": "https://opengameart.org/content/empacotatron"
  },
  "M07": {
    "approved": true,
    "src": "/party-lab/audio/m07.mp3",
    "bus": "music",
    "volume": 0.42,
    "loop": true,
    "sha256": "f92e840209eb8fad1b71b3b11973aa6ed47dcb012a3b6b5bdcfaddd17e975f48",
    "author": "Gigawowski",
    "license": "CC BY 4.0",
    "source": "https://opengameart.org/content/menutown-music"
  },
  "D05": {
    "approved": true,
    "src": "/party-lab/audio/d05.mp3",
    "bus": "ambience",
    "volume": 0.42,
    "loop": true,
    "sha256": "c6c04cce07cbdb11ec8732ca28035213a5bcbcb5d3638112b71d0ed90edeabec",
    "author": "BigSoundBank / LaSonotheque",
    "license": "CC0",
    "source": "https://bigsoundbank.com/forest-s0100.html"
  },
  "D10": {
    "approved": true,
    "src": "/party-lab/audio/d10.mp3",
    "bus": "ambience",
    "volume": 0.24,
    "loop": true,
    "sha256": "153ec87a4b9889efa6c7fa3c9f7115d24a234f25d3178de0056d8cf7f30cd6c1",
    "author": "BigSoundBank / LaSonotheque",
    "license": "CC0",
    "source": "https://bigsoundbank.com/wind-in-tall-grass-s0908.html"
  },
  "D18": {
    "approved": true,
    "src": "/party-lab/audio/d18.mp3",
    "bus": "ambience",
    "volume": 0.3,
    "loop": true,
    "sha256": "4f8bb77496d50e6fed74b46cbd77ce2cfa6aaad118ecd5090321341c730baf29",
    "author": "BigSoundBank / LaSonotheque",
    "license": "CC0",
    "source": "https://bigsoundbank.com/birds-at-night-s0315.html"
  },
  "B01": {
    "approved": true,
    "src": "/party-lab/audio/b01.mp3",
    "bus": "effects",
    "volume": 0.55,
    "loop": false,
    "sha256": "188da2726c7434316f9c5c9499ff747d8783c5440fbd75ca86299492b30471a9",
    "author": "Joseph SARDIN",
    "license": "CC0",
    "source": "https://bigsoundbank.com/splash-small-1-s1529.html"
  },
  "B07": {
    "approved": true,
    "src": "/party-lab/audio/b07.mp3",
    "bus": "effects",
    "volume": 0.55,
    "loop": false,
    "sha256": "235a3f076d0492b62198040fb9132c9d719d029b1d283923977a84246eb4e3f7",
    "author": "BigSoundBank / LaSonotheque",
    "license": "CC0",
    "source": "https://bigsoundbank.com/splash-small-6-s1534.html"
  },
  "H21": {
    "approved": true,
    "src": "/party-lab/audio/h21.mp3",
    "bus": "effects",
    "volume": 0.4,
    "loop": false,
    "sha256": "dbe2ba7ccd174a8889e01c88aa660db18e831584f5b1c84b6cb42f1d6cfce254",
    "author": "MentalSanityOff / qubodup",
    "license": "CC0",
    "source": "https://opengameart.org/content/jump-landing-sound"
  },
  "U04": {
    "approved": true,
    "src": "/party-lab/audio/u04.ogg",
    "bus": "ui",
    "volume": 0.42,
    "loop": false,
    "sha256": "adcd1f4adc35f1b41bc1b5bbefeff7aa44f2f3f0d96d3199b544140c7c1e761c",
    "author": "Kenney",
    "license": "CC0",
    "source": "https://kenney.nl/assets/interface-sounds"
  },
  "U12": {
    "approved": true,
    "src": "/party-lab/audio/u12.ogg",
    "bus": "ui",
    "volume": 0.48,
    "loop": false,
    "sha256": "063564703b6094d70718a3e787a55cc9141611e4ecd6b6637f8828f79b4a8c3a",
    "author": "Kenney",
    "license": "CC0",
    "source": "https://kenney.nl/assets/interface-sounds"
  },
  "U19": {
    "approved": true,
    "src": "/party-lab/audio/u19.ogg",
    "bus": "ui",
    "volume": 0.45,
    "loop": false,
    "sha256": "43d086d50f90493a98cd2e09aa6dbf150d164f1578e1ec768d21cb185571ad87",
    "author": "Kenney",
    "license": "CC0",
    "source": "https://kenney.nl/assets/interface-sounds"
  },
  "U23": {
    "approved": true,
    "src": "/party-lab/audio/u23.ogg",
    "bus": "ui",
    "volume": 0.38,
    "loop": false,
    "sha256": "ca1d2dde5f0b286abac4f070e23edab8f30927c8a533665cdf2ac6492a415e49",
    "author": "Kenney",
    "license": "CC0",
    "source": "https://kenney.nl/assets/interface-sounds"
  }
};
const routes={
  "music.city.day": [
    "M08"
  ],
  "music.city.golden": [
    "M10"
  ],
  "music.city.night": [
    "M14"
  ],
  "music.forest.day": [
    "M08"
  ],
  "music.forest.golden": [
    "M10"
  ],
  "music.forest.night": [
    "M14"
  ],
  "music.cafe": [
    "M06"
  ],
  "music.fish-shop": [
    "M23"
  ],
  "music.arcade": [
    "M31"
  ],
  "music.home": [
    "M07"
  ],
  "ambience.city.day": [
    "D05"
  ],
  "ambience.city.golden": [
    "D10"
  ],
  "ambience.city.night": [
    "D18"
  ],
  "ambience.forest.day": [
    "D05"
  ],
  "ambience.forest.golden": [
    "D05"
  ],
  "ambience.forest.night": [
    "D18"
  ],
  "fish.splash": [
    "B01",
    "B07"
  ],
  "land.wood": [
    "H21"
  ],
  "ui.click": [
    "U04"
  ],
  "ui.panel.open": [
    "U23"
  ],
  "ui.panel.close": [
    "U23"
  ],
  "inventory.move": [
    "U19"
  ],
  "inventory.equip": [
    "U12"
  ],
  "trade.buy": [
    "U12"
  ],
  "trade.sale": [
    "U12"
  ],
  "home.place": [
    "U19"
  ],
  "home.store": [
    "U19"
  ]
};
for(const a of Object.values(assets))Object.freeze(a);
for(const a of Object.values(routes))Object.freeze(a);
const candidate=Object.freeze({assets:Object.freeze(assets),routes:Object.freeze(routes)});
const empty=Object.freeze({assets:Object.freeze({}),routes:Object.freeze({})});
root.KEKIPCityAudioPrepared=Object.freeze({release,candidate});
// Normal release remains gated. Explicit user-initiated test mode only.
const previewRoutes=Object.fromEntries(Object.entries(routes).filter(([key])=>!key.startsWith('step.')));
const previewIds=new Set(Object.values(previewRoutes).flat());
const previewAssets=Object.fromEntries(Object.entries(assets).filter(([id])=>previewIds.has(id)&&!['H02','H05','H15'].includes(id)));
for(const ids of Object.values(previewRoutes))if(ids.some(id=>!previewAssets[id]))throw Error('Unapproved preview route');
const preview=Object.freeze({assets:Object.freeze(previewAssets),routes:Object.freeze(previewRoutes)});
root.KEKIPCityAudioPreviewConfig=preview;
root.KEKIPCityAudioConfig=release.dashboardConfirmed&&release.browserPlaybackConfirmed?candidate:empty;
})(typeof window!=='undefined'?window:globalThis);
