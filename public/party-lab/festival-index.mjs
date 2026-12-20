import * as mod from './festival.js';
export const {games,create}=mod.default??globalThis.kpFestival;
export const festival=Object.keys(games);
export const current=s=>festival.find(k=>s?.[k]);
export const actions=k=>games[k].slice(3,-2);
