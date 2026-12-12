// Brow Core 1 — independent, reversible surface-pigment cosmetics.
// The approved GLBs have baked vertex-color eyebrows; no separate brow mesh.
// Never move face geometry or alter eye/blink data.
export const BROW_STYLES=Object.freeze({
 default:Object.freeze({label:'Orijinal'}),
 soft:Object.freeze({label:'İnce',thickness:.60,arch:.002,tilt:0}),
 straight:Object.freeze({label:'Düz',thickness:.91,arch:-.008,tilt:0}),
 arch:Object.freeze({label:'Kavisli',thickness:.82,arch:.013,tilt:.003}),
 bold:Object.freeze({label:'Dolgun',thickness:1.30,arch:.003,tilt:.002}),
 natural:Object.freeze({label:'Doğal',thickness:1.04,arch:.001,tilt:-.001,taper:.25}),
 feather:Object.freeze({label:'Zarif',thickness:.84,arch:.006,tilt:.001,taper:.55}),
 softarch:Object.freeze({label:'Yumuşak kavis',thickness:1.06,arch:.008,tilt:0,taper:.35})
});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
export function bindBrowStyle(model,character){
 if(!['gece','golge'].includes(character))throw Error('Unsupported brow character');
 const root=character==='gece'?model.getObjectByName('Gece_Natural_50'):model;
 if(!root)throw Error('Approved face required');
 const shell=root.getObjectByName('head_neck_implicit'),g=shell?.geometry,p=g?.getAttribute('position'),c=g?.getAttribute('color');
 if(!p||!c||p.count!==c.count||c.itemSize<3)throw Error('Missing brow surface');
 root.updateWorldMatrix(true,true);
 const to=root.matrixWorld.clone().invert().multiply(shell.matrixWorld),v=shell.position.clone();
 const yMin=character==='gece'?1.222:1.455,yMax=character==='gece'?1.348:1.57,zMin=character==='gece'?.060:.10;
 const width=.012,rows=[[],[]],points=[];
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(to);
  const x=Math.abs(v.x),y=v.y,z=v.z;
  if(x<.032||x>.225||y<yMin-.012||y>yMax+.018||z<zMin)continue;
  const r=c.getX(i),gg=c.getY(i),b=c.getZ(i),side=v.x<0?0:1,k=Math.floor(x/width),dark=Math.max(r,gg,b)<(character==='gece'?.35:.27);
  const pt={i,x,y,z,r,gg,b,side,k,dark};points.push(pt);
  if(dark&&y>=yMin&&y<=yMax)(rows[side][k]??=[]).push(pt);
 }
 const lines=rows.map(bins=>Object.entries(bins).filter(([,a])=>a.length>=3).map(([k,a])=>({x:(Number(k)+.5)*width,y:median(a.map(p=>p.y)),radius:clamp((Math.max(...a.map(p=>p.y))-Math.min(...a.map(p=>p.y)))/2,.006,.016),rgb:[median(a.map(p=>p.r)),median(a.map(p=>p.gg)),median(a.map(p=>p.b))]})));
 if(lines.some(l=>l.length<4))throw Error('Original eyebrow pigment could not be located');
 function lineAt(line,x){
  let a=line[0],b=line[line.length-1];
  for(let i=1;i<line.length;i++)if(x<=line[i].x){a=line[i-1];b=line[i];break;}
  const t=clamp((x-a.x)/Math.max(.00001,b.x-a.x));
  return {y:a.y+(b.y-a.y)*t,radius:a.radius+(b.radius-a.radius)*t,rgb:a.rgb.map((n,i)=>n+(b.rgb[i]-n)*t)};
 }
 const skinBins=new Map();
 for(const pt of points){if(pt.dark||pt.r<.38||pt.gg<.15)continue;const k=pt.side+':'+pt.k;(skinBins.get(k)??(skinBins.set(k,[]),skinBins.get(k))).push(pt);}
 const samples=[];
 for(const pt of points){
  const line=lines[pt.side],first=line[0].x,last=line[line.length-1].x;
  if(pt.x<first-.014||pt.x>last+.014)continue;
  const loc=lineAt(line,pt.x),dy=pt.y-loc.y;
  if(Math.abs(dy)>.039)continue;
  const original=[pt.r,pt.gg,pt.b],skin=[0,0,0];let total=0;
  for(let k=pt.k-1;k<=pt.k+1;k++)for(const s of skinBins.get(pt.side+':'+k)||[]){
   const dist=(s.x-pt.x)**2+(s.y-pt.y)**2+.15*(s.z-pt.z)**2;
   if(dist>.0036)continue;const w=1/(dist+.000055);skin[0]+=s.r*w;skin[1]+=s.gg*w;skin[2]+=s.b*w;total+=w;
  }
  if(!total)continue;
  for(let j=0;j<3;j++)skin[j]/=total;
  const erase=(1-smooth(loc.radius*.75,loc.radius+.009,Math.abs(dy)))*smooth(.015,.19,skin[0]-pt.r);
  const clean=original.map((n,j)=>n+(skin[j]-n)*erase);
  samples.push({i:pt.i,original,clean,loc,dy,u:clamp((pt.x-first)/Math.max(.01,last-first)),end:smooth(first-.010,first+.008,pt.x)*(1-smooth(last-.006,last+.012,pt.x))});
 }
 if(samples.length<100)throw Error('Insufficient brow samples');
 let active='default',disposed=false;
 function set(id){
  if(disposed||!Object.hasOwn(BROW_STYLES,id))throw Error('Invalid brow style');
  if(id===active)return;
  for(const s of samples){
   let rgb=s.original;
   if(id!=='default'){
    const style=BROW_STYLES[id],curve=style.arch*Math.sin(Math.PI*s.u)+style.tilt*(2*s.u-1);
    const taper=1-(style.taper??0)*smooth(.52,1,s.u);
    const radius=s.loc.radius*style.thickness*(.80+.20*Math.sin(Math.PI*s.u))*taper;
    const alpha=s.end*(1-smooth(radius*.65,radius+.003,Math.abs(s.dy-curve)));
    rgb=s.clean.map((n,j)=>n+(s.loc.rgb[j]-n)*alpha);
   }
   c.setXYZ(s.i,...rgb);
  }
  c.needsUpdate=true;active=id;
 }
 return Object.freeze({set,get active(){return active;},report:Object.freeze({vertices:samples.length,lines:lines.map(l=>l.length)}),dispose(){if(disposed)return;set('default');disposed=true;}});
}
