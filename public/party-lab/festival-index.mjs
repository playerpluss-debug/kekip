import * as mod from './festival.js?v=studio2';
export const { games, create, unpack } = mod.default ?? globalThis.kpFestival;
export const festival = Object.keys(games);
export const current = (s) => festival.find((k) => s?.[k]);
export const actions = (k) => games[k].slice(3, -2);
