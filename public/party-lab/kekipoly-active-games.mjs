import {games,festival,current,actions} from './festival-index.mjs';
// Public KEKIPOLY pool. Keep in sync with arena-world-live.js ORDER; regression test asserts parity.
// Retired engines remain available only to isolated development/QA fixtures.
export const practiceGames=Object.freeze({
 ...Object.fromEntries(festival.map(k=>[k,games[k][0]])),
 color:'Renk Farkı',luck:'Şans Butonları',glass:'Cam Geçit',
 balance:'Denge Savaşı',ice:'Buz Pistinde İtişme',
 fishing:'Balıkçı Kapışması',monster:'Dev Canavar'
});
export const activeGames=Object.freeze(Object.keys(practiceGames));
export const isActiveGame=kind=>Object.hasOwn(practiceGames,kind);
