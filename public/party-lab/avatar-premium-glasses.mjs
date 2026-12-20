import {measureHead} from './avatar-head-measurements.mjs?v=1';
// Eye-position fitted eyewear; rigid bone attachment, no face mesh edits.
import {runway} from './runway.mjs';
const contours=[[.73,.21,.13,-.2],[.42,.25,0,.12],[1,.31,0,0],[.35,.14,0,0],
 [.62,.18,.09,-.18],[.85,.29,-.03,.27],[1.65,.26,.03,0],[.72,.22,-.02,-.36],
 [.58,.3,.094,-.2],[.92,.154,.05,0],[.31,.29,0,0],[1,.27,-.072,.28],
 [.44,.22,.01,.31],[1,.23,0,0],[.62,.32,-.04,.16]];
const styles={moonlight:{metal:0xd9e2f5,lens:0xc9b7ef,round:true},neon:{metal:0x27e3d6,lens:0x8055b6,round:false},guardian:{metal:0x9da9bb,lens:0x303b50,round:false},street:{metal:0xc3a478,lens:0x6e5a41,round:true}};
export function mountPremiumGlasses(T,model,id){
 const spec=runway[id], contour=spec?.glasses && contours[spec.design/2];
 const style=contour?{metal:spec.color,lens:spec.color}:styles[id];if(!style)throw Error('Unknown eyewear');
 const {head,shell,eye:[a,b],middle:mid,matrix}=measureHead(T,model,spec?.character||(id==='moonlight'||id==='neon'?'gece':'golge'));
 const root=new T.Group();root.name='premium-eyewear';root.matrixAutoUpdate=false;root.matrix.copy(matrix);
 const gap=Math.abs(a.x-b.x);
 if(!Number.isFinite(gap)||gap<.01||gap>.30)throw Error('Geçersiz gözlük ölçüsü.');
 // Fit each lens to its own orbit, excluding the projecting nose.
 const p=shell.geometry.getAttribute('position'),v=new T.Vector3(),rx=gap*.325,ry=gap*(style.round?.265:.218),thickness=gap*.018;
 const sides=[a,b].map(eye=>({eye,sign:Math.sign(eye.x-mid.x),front:eye.z,ear:null}));
 let nose=mid.z;
 for(let i=0;i<p.count;i++){
  shell.getVertexPosition(i,v);
  if(Math.abs(v.x-mid.x)<gap*.13&&Math.abs(v.y-mid.y)<gap*.15)nose=Math.max(nose,v.z);
  for(const side of sides){
   const e=side.eye;
   if(Math.abs(v.x-e.x)<gap*.24&&Math.abs(v.y-e.y)<gap*.27)side.front=Math.max(side.front,v.z);
   if(Math.abs(v.y-e.y)<gap*.23&&Math.abs(v.z-mid.z)<gap*1.5&&side.sign*(v.x-mid.x)>gap*.65&&(!side.ear||side.sign*v.x>side.sign*side.ear.x))side.ear=v.clone();
  }
 }
 const slope=.43,clearance=gap*.012;
 const resources=[],own=x=>(resources.push(x),x);
 const metal=own(new T.MeshStandardMaterial({color:style.metal,metalness:.65,roughness:.28}));
 const lens=own(new T.MeshStandardMaterial({color:style.lens,transparent:true,opacity:.22,depthWrite:false,roughness:.26,side:T.DoubleSide}));
 function add(g,m,x,y,zz){const o=new T.Mesh(own(g),m);o.position.set(x,y,zz);root.add(o);return o;}
 try{
  const bridgeEnds=[];
  for(const {eye,sign,front,ear} of sides){
   const z=front+clearance,rotation=sign*Math.atan(slope);
   const [k,height,lift,taper]=contour||[style.round?1:.55,ry/gap,0,0];
   const power=v=>Math.sign(v)*Math.abs(v)**k;
   const curve=new T.CatmullRomCurve3(Array.from({length:32},(_,i)=>{
    const t=i/32*Math.PI*2,x=power(Math.cos(t)),y=power(Math.sin(t));
    return new T.Vector3(rx*x*(1+taper*y),gap*(height*y+sign*lift*x),0);
   }),true);
   const frame=add(new T.TubeGeometry(curve,48,thickness,8,true),metal,eye.x,eye.y,z);frame.rotation.y=rotation;
   const shape=new T.Shape(curve.getPoints(48).map(p=>new T.Vector2(p.x,p.y)));
   const glass=add(new T.ShapeGeometry(shape),lens,eye.x,eye.y,z);glass.rotation.y=rotation;
   const outer=eye.x+sign*rx*Math.cos(rotation),outerZ=z-rx*Math.abs(Math.sin(rotation));
   const target=ear?new T.Vector3(ear.x+sign*gap*.035,ear.y,ear.z):new T.Vector3(outer+sign*gap*.13,eye.y-gap*.05,z-gap*1.25);
   const temple=new T.CatmullRomCurve3([new T.Vector3(outer,eye.y+lift*gap,outerZ),new T.Vector3(outer+sign*gap*.055,eye.y,outerZ-gap*.18),target]);
   add(new T.TubeGeometry(temple,16,thickness,8,false),metal,0,0,0);
   bridgeEnds.push(new T.Vector3(eye.x-sign*rx*Math.cos(rotation),eye.y-lift*gap,z+rx*Math.abs(Math.sin(rotation))));
  }
  const bridge=new T.QuadraticBezierCurve3(bridgeEnds[0],new T.Vector3(mid.x,mid.y+gap*.10,Math.max(nose+clearance,...bridgeEnds.map(v=>v.z))),bridgeEnds[1]);
  add(new T.TubeGeometry(bridge,16,thickness,8,false),metal,0,0,0);head.add(root);
 }catch(e){for(const r of resources)r.dispose();throw e;}
 let disposed=false;return {dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const r of resources)r.dispose();}};
}
