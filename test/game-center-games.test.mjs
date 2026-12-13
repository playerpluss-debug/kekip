import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {games} from '../public/party-lab/game-center-games.mjs';
test('shared game catalog has unique IDs and internal routes',()=>{assert.equal(new Set(games.map(g=>g.id)).size,games.length);assert.equal(games.length,14);for(const g of games){assert.match(g.href,/^\/[\w-]+\.html(?:\?[\w=&-]+)?$/);if(g.id!=='battleship')assert.ok(existsSync('public'+g.href),g.href);}});
test('existing city games are retained',()=>{const html=readFileSync('public/party-lab/city.html','utf8');const old=html.match(/<section id="cityHubGames">[\s\S]*?<\/section>/)?.[0]||'';assert.ok(old);for(const [,href] of old.matchAll(/href="([^"]+)"/g))assert.ok(games.some(g=>g.href===href),href);});

test('every catalog card uses an existing local game cover',()=>{for(const g of games){assert.match(g.cover,/^\/images\/[\w-]+\.webp$/);assert.ok(existsSync('public'+g.cover),g.cover);}});
