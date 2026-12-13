const {test}=require('node:test');
const assert=require('node:assert/strict');
const {entryTarget,legacyTarget,resolveNext,partyTextAsset}=require('../public/city-entry');
const city='/party-lab/city.html';
test('normal root and index enter City or login',()=>{assert.equal(entryTarget('/',{},true),city);assert.equal(entryTarget('/index.html',{},false),'/welcome.html');assert.equal(entryTarget('/settings.html',{},true),null);});
test('legacy battleship and settings links remain valid',()=>{for(const q of [{room:'ABCDE'},{partyRoom:'ABCDE'},{lobby:'battleship'},{settings:'password'}])assert.equal(entryTarget('/',q,true),'/city-tools.html'+legacyTarget(q).slice(1));assert.equal(legacyTarget({room:'abcde',evil:'//evil'}),'/?room=ABCDE');assert.equal(entryTarget('/',{room:'bad'},true),city);});
test('safe onboarding next routes',()=>{assert.equal(resolveNext('/?room=ABCDE'),'/city-tools.html?room=ABCDE');assert.equal(resolveNext('//evil.com'),city);assert.equal(resolveNext('/?room=ABCDE&evil=x'),city);assert.equal(resolveNext('/party-lab/cosmetic-studio.html',['/party-lab/cosmetic-studio.html']),'/party-lab/cosmetic-studio.html');});
test('City compression restricts file paths and formats',()=>{assert.equal(partyTextAsset('/party-lab/city.html'),'party-lab/city.html');assert.equal(partyTextAsset('/party-lab/avatar30-city-renderer.mjs'),'party-lab/avatar30-city-renderer.mjs');for(const p of ['/party-lab/../server.js','/party-lab/a.glb','/party-lab/sub/a.js','/party-lab/%2e%2e.js'])assert.equal(partyTextAsset(p),null);});

test('dedicated compatibility routes are allowlisted',()=>{assert.equal(resolveNext('/city-tools.html?settings=profile'),'/city-tools.html?settings=profile');assert.equal(resolveNext('/city-tools.html?room=ABCDE&evil=1'),'/party-lab/city.html');});
