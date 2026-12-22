import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/first-light/three-170.mjs';
import {hallViewport,fitPortraitFrame} from '../public/party-lab/arena-world-hall-camera.mjs';
import {decorate,hallBackdrop} from '../public/party-lab/kekipoly-stage.mjs';
import {hallAction} from '../public/party-lab/crown-hall-action.mjs';
import {arenaProps} from '../public/party-lab/crown-arena-props.mjs';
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
test('all eight authored backdrops and static sets construct, animate and dispose with Three',t=>{
 // Inlay art is now drawn on a browser canvas. Supply the 2D drawing boundary
 // in Node while still constructing and disposing the real Three geometry/materials.
 const previousDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
 const previousMatchMedia=Object.getOwnPropertyDescriptor(globalThis,'matchMedia');
 t.after(()=>{
  for(const [key,previous] of [['document',previousDocument],['matchMedia',previousMatchMedia]]){
   if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];
  }
 });
 let canvasCount=0,drawCalls=0;
 globalThis.document={createElement(tag){
  assert.equal(tag,'canvas');canvasCount++;
  const ctx={createRadialGradient(){return {addColorStop(){}}}};
  for(const method of ['translate','fillRect','save','rotate','strokeRect','restore','beginPath','moveTo','lineTo','stroke','arc'])
   ctx[method]=(...args)=>{assert.ok(args.every(Number.isFinite),method);drawCalls++;};
  return {width:0,height:0,getContext(type){assert.equal(type,'2d');return ctx;}};
 }};
 globalThis.matchMedia=()=>({matches:false});
 for(const kind of kinds){
  const tex=hallBackdrop(T,kind);assert.equal(tex.image.data.length,64*128*4);assert.ok(tex.image.data.some((v,i)=>i%4!==3&&v!==tex.image.data[0]));tex.dispose();
  const scene=new T.Scene(),background=new T.Color('#000');scene.background=background;scene.fog=new T.Fog('#000',5,50);
  const animate=decorate(T,scene,kind);assert.ok(scene.background.isTexture);animate(0);animate(250);
  assert.ok(scene.children.length>=4);animate.dispose();assert.equal(scene.background,background);assert.equal(scene.children.length,0);
 }
 assert.ok(canvasCount>=2,'authored hall inlays must create canvases');
 assert.ok(drawCalls>0,'authored hall inlays must draw');
});
test('contact shadows follow current parent, are reset per frame, and clean up on exit',()=>{
 globalThis.matchMedia=()=>({matches:false});
 const stage=new T.Scene(),disk=new T.Group(),pawn=new T.Group();stage.add(disk);disk.add(pawn);
 pawn.position.set(2,.6,-3);const fx=hallAction(T,stage,'balance');fx.begin();fx.ground(0,pawn,.025);
 const shadow=disk.children.find(x=>x!==pawn);assert.ok(shadow.visible);assert.deepEqual(shadow.position.toArray(),[2,.025,-3]);
 fx.begin();assert.equal(shadow.visible,false);stage.add(pawn);fx.ground(0,pawn,.1);assert.equal(shadow.parent,stage);fx.reset();assert.equal(shadow.parent,null);
 fx.dispose();assert.equal(stage.children.length,2);
});
test('arena tools follow the pose and release their scene objects',()=>{
 for(const ice of [true,false]){
  const stage=new T.Group(),props=arenaProps(T,stage,ice);
  for(let slot=0;slot<8;slot++)props.pose({slot,status:'active',jumpProgress:.5,heading:1},slot,1,2,.6);
  stage.updateMatrixWorld();stage.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  props.clear();assert.ok(stage.children.every(o=>!o.visible));props.dispose();assert.equal(stage.children.length,0)
 }
});
