import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {gaitPhase,HOME_ACTIONS} from '../public/party-lab/home-city-motion.mjs';
const require=createRequire(import.meta.url),{cleanFrame}=require('../home-live');
const html=readFileSync(new URL('../public/party-lab/home-studio.html',import.meta.url),'utf8');
test('gait phase follows actual traveled distance at actor scale',()=>{assert.ok(Math.abs(gaitPhase(.3,0,{modelSpeed:1,duration:1},.5)-.3)<1e-8);assert.ok(Math.abs(gaitPhase(.8,.25,{modelSpeed:1,duration:1},.5)-.3)<1e-8)});
test('new motion actions are public, validated and reject forged fields',()=>{for(const action of HOME_ACTIONS){const f=cleanFrame({kind:'gece',action,x:0,z:0,yaw:0,phase:.4,actionTime:.7,accountId:'forged'});assert.equal(f.action,action);assert.equal(f.phase,.4);assert.equal(f.actionTime,.7);assert.equal(Object.hasOwn(f,'accountId'),false)}assert.equal(cleanFrame({kind:'gece',action:'run',x:0,z:0,yaw:0,phase:Infinity}).phase,undefined)});
test('right-click actions reuse the validated edit transaction and are restricted to owners',()=>{assert.match(html,/function openFurnitureMenu\(g,x,y\)\{if\(!editing\|\|VISIT_MODE\|\|!g\?\.visible\)return/);assert.match(html,/\['contextMove','place'\],\['contextRotate','turn'\],\['contextStore','store'\]/);assert.match(html,/addEventListener\('contextmenu'/);assert.match(html,/pointerType==='touch'/)});

const speedStart=html.indexOf('function homeMovementSpeed('),speedEnd=html.indexOf('function loop(now)',speedStart);
assert.ok(speedStart>=0&&speedEnd>speedStart);
const speed=new Function(html.slice(speedStart,speedEnd)+';return homeMovementSpeed')();
test('home walking and running are faster without unbounded speed',()=>{const scale=1.38/1.75;for(const v of [.8,1.1,1.5]){const p={modelSpeed:v};assert.ok(speed(p,scale,false)>Math.max(.65,Math.min(1.6,v*scale)));assert.ok(speed(p,scale,true)>speed(p,scale,false))}assert.equal(speed({modelSpeed:100},1,false),2);assert.equal(speed({modelSpeed:100},1,true),4)});
test('placement preview stays separate from saved source and confirms through validated edit',()=>{assert.match(html,/const ghost=source\.clone\(true\)/);assert.match(html,/p\.ghost\.position\.x=x;p\.ghost\.position\.z=z/);assert.match(html,/p\.valid=allowed\(b,isRug\(p\.source\)\?\[\]:p\.others\)/);assert.match(html,/setPlacing\(false\);return change\(source,x,z,turn\)/);assert.match(html,/o\.layers\.mask=mask/);assert.match(html,/p\.mat\.dispose\(\)/);assert.match(html,/previewAtPointer\(e\)&&e\.pointerType!=='touch'/)});
