import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../public/party-lab/home-studio.html',import.meta.url),'utf8');
const start=html.indexOf('const initial='),mid=html.indexOf('function overlaps(',start),migration=html.indexOf('function migrateRows(',mid),end=html.indexOf('try{const saved=',migration);
const mock=[{name:'bed',visible:true,userData:{},position:{x:1,z:1},rotation:{y:0}},{name:'shelf',visible:true,userData:{},position:{x:0,z:0},rotation:{y:0}},{name:'lav-sofa',visible:false,userData:{collection:'lavender-life',owned:false},position:{x:0,z:0},rotation:{y:0}}];
const {initial,migrateRows,safeRows}=new Function('items',html.slice(start,mid)+html.slice(migration,end)+';return {initial,migrateRows,safeRows}')(mock);
const old=[{id:'bed',x:2,z:1,turn:1,stored:false},{id:'shelf',x:0,z:0,turn:0,stored:false}];
test('eight unique collection objects are separate from starter catalog',()=>{const ids=[...html.matchAll(/premium\('([^']+)'/g)].map(m=>m[1]);assert.equal(ids.length,8);assert.equal(new Set(ids).size,8)});
test('legacy layouts keep existing positions and do not grant premium items',()=>{const rows=migrateRows(old);assert.ok(safeRows(rows));assert.equal(rows[0].x,2);assert.equal(rows[2].owned,false);assert.equal(rows[2].stored,true)});
test('unowned premium items cannot appear in room and starter ownership cannot be revoked',()=>{const rows=migrateRows(old);assert.equal(safeRows(rows.map(r=>r.id==='lav-sofa'?{...r,stored:false}:r)),false);assert.equal(safeRows(rows.map(r=>r.id==='bed'?{...r,owned:false,stored:true}:r)),false);assert.equal(migrateRows([...old,old[0]]),null)});
test('owned collection item can persist in storage or room',()=>{const rows=migrateRows(old);for(const stored of [true,false])assert.ok(safeRows(rows.map(r=>r.id==='lav-sofa'?{...r,owned:true,stored}:r)))});

test('Midnight collection adds eight unique entries without changing Lavender IDs',()=>{const lav=[...html.matchAll(/premium\('([^']+)'/g)].map(m=>m[1]),night=[...html.matchAll(/night\('([^']+)'/g)].map(m=>m[1]);assert.equal(night.length,8);assert.ok(night.every(id=>id.startsWith('night-')));assert.equal(new Set([...lav,...night]).size,16);assert.match(html,/premium\(id,name,category,build,'midnight'\)/)});
test('shop exposes collection and category filters and uses the existing renderer for product thumbnails',()=>{assert.match(html,/id="collectionFilter"/);assert.match(html,/id="categoryFilter"/);assert.match(html,/renderer\.render\(previewScene,cam\)/);assert.match(html,/previewCache\.set\(g\.name/);assert.equal((html.match(/new T\.WebGLRenderer\(/g)||[]).length,1)});
