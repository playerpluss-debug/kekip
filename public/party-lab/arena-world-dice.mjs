// Local visual prototype only. In a real match the server supplies the result.
export const DICE_FACES=Object.freeze([
 {value:1,axis:[0,1,0]},{value:6,axis:[0,-1,0]},
 {value:2,axis:[1,0,0]},{value:5,axis:[-1,0,0]},
 {value:3,axis:[0,0,1]},{value:4,axis:[0,0,-1]}
]);
export function diceRoute(nodes,start,count){
 if(!Number.isInteger(count)||count<1||count>6)throw RangeError('Zar 1–6 olmalı');
 const byId=new Map(nodes.map(n=>[n.id,n]));let n=byId.get(start);if(!n)throw Error('Durak bulunamadı');
 const path=[];for(let i=0;i<count;i++){n=byId.get(n.next);if(!n)throw Error('Rota kopuk');path.push(n);}return path;
}
export function createBoardDice(T,scene,{still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
 const root=new T.Group();root.name='Arena royal dice';scene.add(root);root.visible=false;
 const body=new T.Group();root.add(body);
 const shape=new T.Shape(),r=.16,a=.64;shape.moveTo(-a+r,-a);shape.lineTo(a-r,-a);shape.quadraticCurveTo(a,-a,a,-a+r);shape.lineTo(a,a-r);shape.quadraticCurveTo(a,a,a-r,a);shape.lineTo(-a+r,a);shape.quadraticCurveTo(-a,a,-a,a-r);shape.lineTo(-a,-a+r);shape.quadraticCurveTo(-a,-a,-a+r,-a);
 const geo=new T.ExtrudeGeometry(shape,{depth:1.12,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.08,bevelThickness:.08,curveSegments:5});geo.translate(0,0,-.56);
 const purple=new T.MeshStandardMaterial({color:'#59278c',metalness:.34,roughness:.23,emissive:'#210d38'}),gold=new T.MeshStandardMaterial({color:'#ffe0a0',metalness:.45,roughness:.24,emissive:'#ad691a',emissiveIntensity:.12});
 const cube=new T.Mesh(geo,purple);cube.castShadow=true;cube.receiveShadow=true;body.add(cube);
 const pipGeo=new T.SphereGeometry(.073,12,8);
 const faceFrame=new T.Shape();faceFrame.moveTo(-.48,-.36);faceFrame.quadraticCurveTo(-.48,-.48,-.36,-.48);faceFrame.lineTo(.36,-.48);faceFrame.quadraticCurveTo(.48,-.48,.48,-.36);faceFrame.lineTo(.48,.36);faceFrame.quadraticCurveTo(.48,.48,.36,.48);faceFrame.lineTo(-.36,.48);faceFrame.quadraticCurveTo(-.48,.48,-.48,.36);faceFrame.closePath();
 const frameGeo=new T.TubeGeometry(new T.CatmullRomCurve3(faceFrame.getPoints(5).slice(0,-1).map(p=>new T.Vector3(p.x,p.y,0)),true),48,.012,5,true);
 const trim=new T.MeshStandardMaterial({color:'#c59bdf',metalness:.26,roughness:.42});
 const dots={1:[[0,0]],2:[[-1,1],[1,-1]],3:[[-1,1],[0,0],[1,-1]],4:[[-1,1],[1,1],[-1,-1],[1,-1]],5:[[-1,1],[1,1],[0,0],[-1,-1],[1,-1]],6:[[-1,1],[1,1],[-1,0],[1,0],[-1,-1],[1,-1]]};
 const z=new T.Vector3(0,0,1),up=new T.Vector3(0,1,0);
 for(const face of DICE_FACES){const normal=new T.Vector3(...face.axis),g=new T.Group();g.quaternion.setFromUnitVectors(z,normal);g.position.copy(normal).multiplyScalar(Math.abs(normal.z)>.5?.642:.72);body.add(g);const frame=new T.Mesh(frameGeo,trim);frame.position.z=.005;g.add(frame);for(const [x,y] of dots[face.value]){const pip=new T.Mesh(pipGeo,gold);pip.position.set(x*.30,y*.30,.006);pip.scale.z=.38;g.add(pip);}}
 const platform=new T.Mesh(new T.CylinderGeometry(1.23,1.35,.14,48),new T.MeshStandardMaterial({color:'#42285b',roughness:.45,metalness:.30}));root.add(platform);
 const halo=new T.Mesh(new T.TorusGeometry(1.17,.035,8,48),gold);halo.rotation.x=-Math.PI/2;halo.position.y=.085;root.add(halo);
 const rippleMat=new T.MeshBasicMaterial({color:'#ffdda0',transparent:true,opacity:0,depthWrite:false});
 const ripple=new T.Mesh(new T.RingGeometry(.75,.79,48),rippleMat);ripple.rotation.x=-Math.PI/2;ripple.position.y=.084;ripple.visible=false;root.add(ripple);
 const extents=new T.Vector3(),rotation=new T.Matrix4();
 let roll=null;const final=new T.Quaternion(),spin=new T.Quaternion(),axis=new T.Vector3(1,.7,.42).normalize(),duration=2250;
 function start(value,position){if(roll)throw Error('Zar dönüyor');const face=DICE_FACES.find(f=>f.value===value);if(!face)throw RangeError('Geçersiz zar');final.setFromUnitVectors(new T.Vector3(...face.axis),up);root.position.copy(position);root.visible=true;body.position.set(0,1.4,0);body.quaternion.identity();ripple.visible=false;roll={value,started:null};}
 function update(time){if(!roll)return null;if(roll.started===null)roll.started=time;const t=Math.min(1,Math.max(0,(time-roll.started)/duration));const ease=1-Math.pow(1-t,3);const spinAngle=still?0:(1-ease)*Math.PI*10;spin.setFromAxisAngle(axis,spinAngle);body.quaternion.copy(final).premultiply(spin);const a=t<.467?0:t<.782?.467:t<.951?.782:.951,b=a===0?.467:a===.467?.782:a===.782?.951:1;
 const u=(t-a)/(b-a),bounce=4*u*(1-u)*(a===0?2.18:a===.467?.66:a===.782?.17:.025);// Account for the rotated die's support height, including its bevelled extents.
 rotation.makeRotationFromQuaternion(body.quaternion);const e=rotation.elements;
 extents.set(.72,.72,.64);
 const support=Math.abs(e[1])*extents.x+Math.abs(e[5])*extents.y+Math.abs(e[9])*extents.z;
 body.position.y=Math.max(.82,support+.10)+(still?0:bounce);
 halo.scale.setScalar(still?1:1+(a===0?.04:.14)*(1-u)*(1-a));
 const impact=t<.467?0:Math.max(0,1-(t-a)*duration/220);
 purple.emissiveIntensity=still?1:1+impact*1.45;
 body.position.x=still?0:.24*Math.sin(Math.PI*t*3)*(1-t);
 body.position.z=still?0:.17*Math.sin(Math.PI*t*2)*(1-t);
 ripple.visible=!still&&impact>0&&t<1;
 if(ripple.visible){ripple.scale.setScalar(1+.64*(1-impact*impact));rippleMat.opacity=.58*impact*impact}
 if(t<1)return null;body.quaternion.copy(final);body.position.y=.82;halo.scale.setScalar(1);ripple.visible=false;const value=roll.value;roll=null;return value;}
 return {root,body,start,update,reset(){roll=null;root.visible=false;body.position.x=body.position.z=0;purple.emissiveIntensity=1;body.quaternion.identity();halo.scale.setScalar(1);ripple.visible=false;},hide(){if(!roll)root.visible=false;},topValue(){const face=DICE_FACES.reduce((best,f)=>new T.Vector3(...f.axis).applyQuaternion(body.quaternion).y>new T.Vector3(...best.axis).applyQuaternion(body.quaternion).y?f:best);return face.value;},dispose(){root.removeFromParent();const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material)});for(const g of gs)g.dispose();for(const m of ms)m.dispose();}};
}
