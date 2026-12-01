'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../public/party-lab/catalog-561'),S=require('../public/party-lab/cosmetic-standard-570'),G=require('../public/party-lab/party-game-650');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/party-lab/motion-store-691.js'),'utf8'),ctx);const tint=ctx.window.MotionStore691.tintHair8084;
function pixels(w,h){const a=new Uint8ClampedArray(w*h*4);return {a,rect(x,y,ww,hh,c){for(let j=y;j<y+hh;j++)for(let i=x;i<x+ww;i++)a.set(c,(j*w+i)*4);},pixel(x,y){return Array.from(a.slice((y*w+x)*4,(y*w+x)*4+4));}};}
test('all 132 customizable hair model and color pairs map, including native Golge hair',()=>{
 for(const ch of ['gece','golge']){
  const cat=require('../'+ch+'-catalog.json');
  for(const i of cat.items.filter(i=>i.slot==='av_hair'&&i.colorCustomization))for(const color of cat.colors.hair.filter(c=>c.key!=='original')){
   const a=G.appearance({character:ch,items:{av_hair:i.id},hairColor:color.key});assert.equal(a.look.hairColor,color.key);assert.equal(a.unsupported.length,0);
  }
 }
 let color;const b=S.bind('golge',{resolve(){},apply(){},render(){},setHairTint(v){color=v;}});b.apply(S.snapshot('golge',{av_hair:'golge_hair_short'},undefined,'teal'));assert.equal(color,'#328c90');b.apply(S.snapshot('golge',{av_hair:'golge_hair_short'}));assert.equal(color,null);
});
test('native hair tint leaves warm skin, eyes, lower clothes and alpha unchanged',()=>{
 const p=pixels(8,12);p.rect(2,1,4,3,[65,52,70,255]);p.rect(2,4,4,3,[210,157,120,255]);p.rect(2,7,4,4,[65,52,70,255]);const before=p.a.slice();assert.equal(tint(p.a,8,12,'#328c90'),12);assert.notDeepEqual(p.pixel(2,1),Array.from(before.slice(40,44)));assert.deepEqual(p.pixel(2,5),[210,157,120,255]);assert.deepEqual(p.pixel(2,8),[65,52,70,255]);for(let i=3;i<p.a.length;i+=4)assert.equal(p.a[i],before[i]);
});
test('aligned bald reference excludes unchanged head pixels and disjoint dark details',()=>{
 const p=pixels(10,16),ref=pixels(8,14);p.rect(2,1,6,3,[65,52,70,255]);p.rect(2,5,6,4,[210,157,120,255]);p.rect(4,6,2,1,[65,52,70,255]);p.rect(2,10,6,5,[65,52,70,255]);ref.rect(1,0,2,3,[65,52,70,255]);const n=tint(p.a,10,16,'#a3382b',{reference:{width:8,height:14,data:ref.a},pad:1});assert.equal(n,12);assert.deepEqual(p.pixel(2,1),[65,52,70,255]);assert.deepEqual(p.pixel(4,6),[65,52,70,255]);assert.deepEqual(p.pixel(2,11),[65,52,70,255]);
});
test('fixed collection palettes cannot be overridden',()=>{
 for(const ch of ['gece','golge'])for(const i of C.catalog[ch].filter(i=>['av_hair','av_eye'].includes(i.slot)&&i.source!=='Mağaza')){
  const a=G.appearance({character:ch,items:{[i.slot]:i.id},hairColor:'black',eyeColor:'blue'});assert.equal(a.look.hairColor,undefined);assert.equal(a.look.eyeColor,undefined);assert.equal(a.unsupported.length,0);
 }
});
