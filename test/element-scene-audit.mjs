import * as T from "three";
import {world,tick,camera,follow} from "../public/element/v5/world.mjs";
import {story} from "../public/element/v5/story.mjs";
import {pilot} from "./tide-pilot.mjs";
// CPU-only Three.js scene audit. Does not compile shaders or rasterize.
// Run separately so the DOM stubs never reach browser or network tests.
const mock=new Proxy(function(){return mock},{get(o,k){return k===Symbol.iterator?function*(){}:k==='contains'?()=>false:k==='checked'?false:k==='length'?0:k==='then'?undefined:mock}});
global.document={createElement:()=>mock,body:mock,querySelector:()=>null,querySelectorAll:()=>[]};
global.window=global;
const {coast}=await import("../public/element/v5/coast.mjs");
for (const mode of [4,5]) for(const low of [true,false]) {
let s=story(world(),mode);s.singleChapter=true;
let scene=new T.Scene(),rigs=s.players.map(camera),paint=coast(scene,s,null,rigs,low),lens=new T.PerspectiveCamera(59,1,.055,120);
let frames=0,peak=0;
for(let n=0;n<8000&&!s.tale.finished;n++){
 tick(s,[pilot(s,0),pilot(s,1)]);rigs.forEach((c,i)=>follow(c,s.players[i],s.solids));
 if(n%4)continue;
 paint();frames++;
 for(const [i,c] of rigs.entries()){lens.position.set(...c.eye);lens.lookAt(...c.target);paint.direct(lens,i);lens.updateMatrixWorld();if(!lens.matrixWorld.elements.every(Number.isFinite))throw Error("camera "+n)}
 scene.traverse(m=>{if(m.isInstancedMesh){peak=Math.max(peak,m.count);if(m.count>m.instanceMatrix.count||!m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite))throw Error(n+" instances "+m.count+"/"+m.instanceMatrix.count)}})
}
if (!s.tale.finished) throw Error("Pilot stalled");
console.log({mode,low,frames,peak,t:s.t,done:s.tale.finished})
}
