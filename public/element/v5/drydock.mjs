// A vessel on slipway stocks, seen in profile from the starting wharf.
// The ribs curve back to the keel. One open end exposes the repair work.
export function boatyard({put,rod,box,low}){
  const tar=0x233947, oak=0x784325, paint=0x257273, trim=0xc88c51;
  const point=(u,k,side)=>{
    const beam=1.51*(1-.81*u*u)*Math.sqrt(k);
    return [9.68+side*beam,.58+k*1.66+u*u*.67,11.8+4.86*u];
  };
  const n=low?8:14;
  for(let j=0;j<n;j++){
    const u=2*j/n-1, v=2*(j+1)/n-1;
    rod(point(u,0,1),point(v,0,1),.28,tar);
    for(const s of [-1,1]){
      const rib=point(u,1,s);
      rod(point(u,0,s),point(u,.43,s),.126,oak);
      rod(point(u,.43,s),rib,.126,oak);
      for(let r=1;r<=5;r++){
        if(r<5 && s<0 && u>-.52 && u<.04)continue;
        const color=[tar,tar,paint,paint,0xe0bb7e,oak][r];
        rod(point(u,r/5,s),point(v,r/5,s),r===5?.21:.34,color);
      }
    }
    if(j%2===0)rod(point(u,.94,-1),point(u,.94,1),.14,trim);
  }
  for(const z of [8.48,11.8,15.12]){
    box(oak,9.68,.13,z,4.21,.39,.55);
    for(const s of [-1,1]){
      const x=9.68+1.87*s;
      put("pole",tar,x,-.41,z,.43,1.22,.43);
      rod([x,.26,z],[9.68+1.01*s,1.48,z],.23,oak);
    }
  }
  // Twin derricks carry the spar above the cradle.
  for(const z of [8.35,15.25]){
    rod([11.56,-.7,z],[11.56,6.34,z],.32,tar);
    rod([11.56,6.21,z],[8.25,5.7,z],.27,oak);
    rod([11.56,4.17,z],[8.71,5.77,z],.19,trim);
    rod([8.82,5.81,z],[8.82,3.74,z],.063,0xdfa564);
    put("ring",trim,8.82,3.62,z,.238,.238,.238);
  }
  rod([8.82,3.58,7.42],[8.82,3.58,16.14],.23,oak);
}

// Two halves of a shipyard stamp inlaid into the deck. Meshes remain
// flush with the boards and share their shadow and occlusion passes.
export const stamp = `
 float brassMark=0.;
 float bedMark=0.;
 vec2 stampP=dockPoint.xz-vec2(0.,12.85);
 float outer=max(abs(stampP.x),abs(stampP.y));
 float pen=clamp(fwidth(stampP.x)+fwidth(stampP.y),.005,.09);
 if(deck>.5 && outer<2.08 && abs(dockPoint.y)<.05){
   vec2 p=abs(stampP);
   float ridge=max(p.x,p.y)+.41*min(p.x,p.y);
   float frame=abs(ridge-1.78);
   float inner=abs(ridge-1.56);
   float fold=min(p.x,p.y);
   float spoke=fold+.23*max(p.x,p.y);
   float blade=(1.-smoothstep(.314,.314+pen,spoke))*smoothstep(.14,.24,ridge);
   float bevelLine=1.-smoothstep(.012,.017+pen,abs(spoke-.32));
   float band=1.-smoothstep(.045,.05+pen,frame);
   float fillet=1.-smoothstep(.009,.012+pen,inner);
   float tip=1.-smoothstep(.06,.066+pen,abs(p.x-p.y));
   float brace=tip*smoothstep(.68,.77,ridge)*(1.-smoothstep(1.3,1.48,ridge));
   float nail=1.-smoothstep(.035,.038+pen,length(vec2(ridge-1.78,fold)));
   bedMark=(1.-smoothstep(1.8,1.87,ridge))*.83;
   vec3 enamel=stampP.x<0.?vec3(.012,.102,.118):vec3(.172,.043,.019);
   diffuseColor.rgb=mix(diffuseColor.rgb,enamel,bedMark*(.91+.075*scar));
   brassMark=max(max(band,fillet),max(brace,max(bevelLine,blade*.65)));
   float shine=.77+.16*sin(7.*stampP.x+stampP.y*4.)+.06*scar;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.344,.123)*shine,brassMark);
   diffuseColor.rgb*=1.-nail*.84;
 }
`;
