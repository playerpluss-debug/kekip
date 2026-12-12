import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
const root=resolve('public'),three=resolve('node_modules/three'),out=resolve('face-format-qa');
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
 try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),isThree=p.startsWith('/three/'),base=isThree?three:root;
 if(p==='/audit'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><body style="margin:0;background:#201a30"><canvas></canvas>');}
 const file=resolve(base,'.'+(isThree?p.slice(6):p));if(!file.startsWith(base+sep))throw Error('path');
 res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary','.png':'image/png'})[extname(file)]||'application/octet-stream');res.end(readFileSync(file));
 }catch{res.writeHead(404);res.end();}
});
let browser;const report={};
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:1024}});
 await page.goto('http://127.0.0.1:'+server.address().port+'/audit');
 const result=await page.evaluate(async()=>{
  const T=await import('/three/build/three.module.js'),{GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js');
  const loader=new GLTFLoader(),canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(960,960);renderer.setClearColor(0x201a30);renderer.setScissorTest(true);
  const specs=[['Golge','/party-lab/Golge_GUNCEL_ORTAK_CORE.glb'],['Gece','/party-lab/gece/Gece_V73_Uzak.glb']];
  const audit={},assets=[];
  const round=n=>Math.round(n*1e5)/1e5,vec=v=>v.toArray().map(round);
  for(const [name,url] of specs){
   const gltf=await loader.loadAsync(url),model=gltf.scene;model.updateMatrixWorld(true);model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
   const meshes=[];model.traverse(o=>{if(o.isMesh)meshes.push(o);});
   const eyes=meshes.filter(o=>name==='Golge'?/^eye_[LR]$/.test(o.name):/^Gece_fixed_eye_[LR]$/.test(o.name));
   if(eyes.length!==2)throw Error(name+' eye meshes missing');
   const eyeBox=new T.Box3();for(const o of eyes)eyeBox.union(new T.Box3().setFromObject(o,true));
   const center=eyeBox.getCenter(new T.Vector3()),width=eyeBox.getSize(new T.Vector3()).x;
   const bodyBox=new T.Box3().setFromObject(model,true),sign=Math.sign(center.z-bodyBox.getCenter(new T.Vector3()).z)||1;
   const inventory=meshes.map(o=>{
    const g=o.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),box=new T.Box3().setFromObject(o,true);
    const skin=new Map(),j=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight');
    if(j&&w&&o.skeleton)for(let i=0;i<j.count;i++)for(let k=0;k<4;k++){const v=w.getComponent(i,k),b=o.skeleton.bones[j.getComponent(i,k)]?.name;if(v>0&&b)skin.set(b,(skin.get(b)||0)+v);}
    const colors={dark:0,pale:0,green:0,amber:0,warm:0,other:0},palette=new Map();
    if(c)for(let i=0;i<c.count;i++){const r=c.getX(i),g=c.getY(i),b=c.getZ(i),hi=Math.max(r,g,b),lo=Math.min(r,g,b);
     const key=hi<.25?'dark':lo>.52&&hi-lo<.13?'pale':g>r+.025&&g>b+.015?'green':r-b>.16&&g-b>.05&&b<.3?'amber':r>g+.025&&r>b+.025?'warm':'other';colors[key]++;
     const bin=[r,g,b].map(x=>Math.round(x*10)/10).join(',');palette.set(bin,(palette.get(bin)||0)+1);
    }
    return {name:o.name,vertices:p.count,triangles:(g.index?.count??p.count)/3,box:[vec(box.min),vec(box.max)],nearEyes:box.max.y>=center.y-width*.6&&box.min.y<=center.y+width*.7,attributes:Object.keys(g.attributes),morphs:Object.keys(o.morphTargetDictionary??{}),skin:[...skin].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([n,v])=>[n,round(v/p.count)]),materials:[].concat(o.material).map(m=>({name:m.name,type:m.type,vertexColors:m.vertexColors,map:!!m.map,color:m.color?vec(m.color):null,side:m.side,transparent:m.transparent,alphaTest:m.alphaTest})),colors:c?colors:null,palette:[...palette].sort((a,b)=>b[1]-a[1]).slice(0,6)};
   });
   const facial=inventory.filter(o=>o.nearEyes||/head|face|eye|lid|lash|brow|ear|mouth|nose/i.test(o.name));
   const eyeNames=new Set(eyes.map(o=>o.name)),lidNames=new Set(meshes.filter(o=>/lid|lash/i.test(o.name)).map(o=>o.name));
   const headMeshes=facial.filter(o=>/head|face/i.test(o.name)&&!eyeNames.has(o.name)&&!lidNames.has(o.name)).sort((a,b)=>b.vertices-a.vertices);
   audit[name]={eyes:{center:vec(center),width:round(width),facing:sign},meshCount:meshes.length,facial,headCandidates:headMeshes.map(x=>x.name),clips:gltf.animations.filter(a=>/blink|gaze/i.test(a.name)).map(a=>({name:a.name,tracks:a.tracks.filter(t=>/morphTargetInfluences/.test(t.name)).map(t=>t.name)})).slice(0,8)};
   const scene=new T.Scene();scene.add(model,new T.HemisphereLight(0xffffff,0xada4cf,2));const light=new T.DirectionalLight(0xfff0e1,2.1);light.position.set(2,3,4);scene.add(light);
   assets.push({name,model,scene,meshes,center,width,sign,eyeNames,lidNames,headMeshes});
  }
  for(let row=0;row<3;row++)for(let col=0;col<2;col++){
   const a=assets[col];for(const o of a.meshes)o.visible=row===0?true:row===1?!a.eyeNames.has(o.name)&&!a.lidNames.has(o.name):a.eyeNames.has(o.name)||a.lidNames.has(o.name);
   const c=a.center.clone();c.y+=a.width*.12;const cam=new T.OrthographicCamera(-a.width*1.0,a.width*1.0,a.width*.667,-a.width*.667,.0001,100);
   cam.position.copy(c).add(new T.Vector3(0,0,a.sign*Math.max(2,a.width*5)));cam.lookAt(c);
   renderer.setViewport(col*480,(2-row)*320,480,320);renderer.setScissor(col*480,(2-row)*320,480,320);renderer.render(a.scene,cam);
  }
  return {audit,sheet:canvas.toDataURL('image/png').split(',')[1]};
 });
 Object.assign(report,result.audit);writeFileSync(resolve(out,'face-layers.png'),Buffer.from(result.sheet,'base64'));
 console.log(JSON.stringify(report,null,2));
}finally{writeFileSync(resolve(out,'face-format.json'),JSON.stringify(report,null,2));await browser?.close();server.close();}
