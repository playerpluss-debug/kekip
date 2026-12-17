import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/first-light/three-170.mjs';
import {hallViewport,fitPortraitFrame} from '../public/party-lab/arena-world-hall-camera.mjs';
import {decorate,hallBackdrop} from '../public/party-lab/kekipoly-stage.mjs';
import {hallAction} from '../public/party-lab/crown-hall-action.mjs';
import {glassAssistLane,glassCanAssist} from '../public/party-lab/arena-world-glass.mjs';
const kinds=['reflex','color','length','timing','luck','glass','balance','ice'];
test('camera reserves real bottom or right dock and clock, independent of orientation',()=>{
 for(const [width,height,panel,expected] of [
  [1100,760,{left:335,right:765,top:565,bottom:750},'bottom'],
  [740,390,{left:515,right:732,top:8,bottom:365},'right'],
  [320,568,{left:12,right:308,top:385,bottom:558},'bottom'],
  [390,844,{left:12,right:378,top:655,bottom:834},'bottom']]){
  const frame=hallViewport({width,height,panel,clockBottom:50,kind:'color'});
  assert.ok(frame.top>=50);
  if(expected==='bottom')assert.ok(frame.bottom<=panel.top);
  else assert.ok(frame.right<=panel.left);
  const points=[{x:-3,y:-4},{x:3,y:4}],f=fitPortraitFrame(points,{width,height,...frame});
  for(const p of points){const x=(p.x-f.left)/(f.right-f.left)*width,y=(f.top-p.y)/(f.top-f.bottom)*height;assert.ok(x>=frame.left&&x<=frame.right&&y>=frame.top&&y<=frame.bottom)}
 }
 assert.deepEqual(hallViewport({width:320,height:568,kind:'reflex',clockBottom:50,infoBottom:98,buttonTop:480}),{left:0,right:320,top:98,bottom:480});
});
test('all eight authored backdrops and static sets construct, animate and dispose with Three',()=>{
 globalThis.matchMedia=()=>({matches:false});
 for(const kind of kinds){
  const tex=hallBackdrop(T,kind);assert.equal(tex.image.data.length,64*128*4);assert.ok(tex.image.data.some((v,i)=>i%4!==3&&v!==tex.image.data[0]));tex.dispose();
  const scene=new T.Scene(),background=new T.Color('#000');scene.background=background;scene.fog=new T.Fog('#000',5,50);
  const animate=decorate(T,scene,kind);assert.ok(scene.background.isTexture);animate(0);animate(250);
  assert.ok(scene.children.length>=4);animate.dispose();assert.equal(scene.background,background);assert.equal(scene.children.length,0);
 }
});
test('contact shadows follow current parent, are reset per frame, and clean up on exit',()=>{
 globalThis.matchMedia=()=>({matches:false});
 const stage=new T.Scene(),disk=new T.Group(),pawn=new T.Group();stage.add(disk);disk.add(pawn);
 pawn.position.set(2,.6,-3);const fx=hallAction(T,stage,'balance');fx.begin();fx.ground(0,pawn,.025);
 const shadow=disk.children.find(x=>x!==pawn);assert.ok(shadow.visible);assert.deepEqual(shadow.position.toArray(),[2,.025,-3]);
 fx.begin();assert.equal(shadow.visible,false);stage.add(pawn);fx.ground(0,pawn,.1);assert.equal(shadow.parent,stage);fx.reset();assert.equal(shadow.parent,null);
 fx.dispose();assert.equal(stage.children.length,2);
});
test('glass assist selects only 3 public lanes, including late-air buffer, never a hidden answer',()=>{
 for(const [x,lane] of [[-9,0],[-2.2,0],[0,1],[2.2,2],[9,2]])assert.equal(glassAssistLane(x),lane);
 assert.equal(glassAssistLane(NaN),null);
 assert.equal(glassCanAssist({status:'racing',grounded:true}),true);
 assert.equal(glassCanAssist({status:'racing',grounded:false,jumpProgress:.89}),true);
 assert.equal(glassCanAssist({status:'racing',grounded:false,jumpProgress:.2}),false);
 assert.equal(glassCanAssist({status:'falling',grounded:true}),false);
});
