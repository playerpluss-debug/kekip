import test from 'node:test';
import assert from 'node:assert/strict';
import {fitPortraitFrame} from '../public/party-lab/arena-world-hall-camera.mjs';
const points=[{x:-5.6,y:-4},{x:5.6,y:9},{x:-4,y:0},{x:4,y:-8}];
for(const [width,height,top,bottom] of [[390,844,90,746],[320,568,100,476],[768,1024,85,916],[390,844,0,480]]){
 test('portrait safe frame '+width+'x'+height+' '+bottom,()=>{
  const f=fitPortraitFrame(points,{width,height,top,bottom});
  assert.ok(Math.abs((f.right-f.left)/(f.top-f.bottom)-width/height)<1e-9);
  for(const p of points){const x=(p.x-f.left)/(f.right-f.left)*width,y=(f.top-p.y)/(f.top-f.bottom)*height;assert.ok(x>=11.99&&x<=width-11.99);assert.ok(y>=top+11.99&&y<=bottom-11.99);}
 });
}

test('wide hall reserves right selection panel',()=>{const width=1100,height=760,left=0,right=748,top=0,bottom=height;const f=fitPortraitFrame(points,{width,height,left,right,top,bottom});for(const p of points){const x=(p.x-f.left)/(f.right-f.left)*width,y=(f.top-p.y)/(f.top-f.bottom)*height;assert.ok(x>=11.99&&x<=right-11.99);assert.ok(y>=11.99&&y<=height-11.99);}});
