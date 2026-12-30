import * as T from "three";

// Fractured shale with a recessed ledge. The ring samples are shared by
// adjacent faces so the coastline stays closed even under the tide.
export function shale(low) {
  const positions=[], indices=[], n=low?6:9;
  const profile=low?[[.52,-.57],[.59,.06],[.43,.41],[.27,.52]]:
    [[.47,-.58],[.61,-.24],[.54,.03],[.43,.12],[.47,.16],[.38,.41],[.23,.52]];
  for(const [j,[r,h]] of profile.entries()) {
    for(let i=0;i<n;i++) {
      const a=i*Math.PI*2/n+.071*Math.sin(j*1.31+i);
      const radius=r*(1+.14*Math.cos(i*2.48)+.062*Math.sin(i*6+j));
      const y=h+.061*Math.sin(i*4.7)+.044*Math.cos(a*2);
      positions.push(Math.sin(a)*radius+y*.17,y,Math.cos(a)*radius*.92);
      if(j){
        const k=j*n+i, l=j*n+(i+1)%n;
        indices.push(k-n,l-n,k,k,l-n,l);
      }
    }
  }
  const top=(profile.length-1)*n;
  for(let i=1;i<n-1;i++)indices.push(top,top+i,top+i+1,0,i+1,i);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Landmarks have fixed positions along the 12 reaches. Only the local
// water moves past the boat. Keep every footprint outside both channels.
export function landmarks({put,rod,box,rock,low},b,t) {
  const mile=(b.index+1)*27-b.d;
  const iron=0x23353b, brass=0xb78142, timber=0x694437;
  for(let j=0;j<10;j++){
    const z=mile-(19+j*31);
    if(z>15||z< -73)continue;
    const s=j%2?-1:1, x=s*(18+2*Math.cos(j*2.2));
    const h=3.7+1.6*Math.sin(j*4);
    rock(0x435359,x,0,z,11,h*2,12,0,j*.73);
    const y=h*.83;
    if(j%3===0){
      // A tapered masonry daymark with a rotating Fresnel lantern.
      put("pole",0xdfbf91,x,y+3.5,z,3.18,7.5,3.18);
      for(const level of [1.3,4.6,6.99])
        put("pole",0x9e4831,x,y+level,z,3.53-level*.064,.86,3.53-level*.064);
      put("pole",iron,x,y+7.37,z,4.28,.32,4.28);
      put("pole",0x347076,x,y+8.38,z,2.35,1.85,2.35);
      put("cone",iron,x,y+9.92,z,3.04,1.42,3.04);
      put("lamp",0xffdb8b,x+1.16*Math.sin(t+j),y+8.38,z+1.16*Math.cos(t+j),.8,1.28,.8);
      for(const k of [-1,1])box(iron,x+k*1.16,y+8.29,z+.41,.12,1.91,.13);
    }else if(j%3===1){
      // The cableway ends in an abandoned ore-loading cradle.
      for(const k of [-1,1]){
        const foot=[x+2.3*k,y-.48,z],top=[x+.64*k,y+6,z];
        rod(foot,top,.38,timber);
        rod(foot,[x-.64*k,y+5,z],.18,iron);
      }
      const tip=[x-s*5,y+6.98,z];
      rod([x+s*2.8,y+5.61,z],tip,.48,timber);
      rod([x,y+2.14,z],tip,.27,iron);
      put("ring",brass,...tip,.81,.81,.81);
      rod(tip,[tip[0],y+3,z],.08,0xdfa564);
      put("ring",iron,tip[0],y+2.65,z,.39,.39,.39);
    }else{
      for(let i=0;i<3;i++){
        const px=x+(i-1)*2.63, roof=y+1.6+i*.85;
        box(i===1?0x974b34:0xb78a56,px,(roof-1)/2,z,2.57,roof+1,4);
        for(const k of [-1,1]){
          box(iron,px+k*.73,roof+.48,z,1.98,.22,4.57,0,0,-k*.61);
          box(0xffbd63,px+k*.49,roof-.91,z+2.02,.53,.88,.05);
        }
      }
    }
    if(!low)for(let i=0;i<5;i++){
      const a=i*1.25+t*.52, spread=4.4+.3*Math.sin(a*4);
      put("ball",0x9dbeb4,x+spread*Math.cos(a),-.31,z+5.3*Math.sin(a),.64,.09,1.28,0,-a);
    }
  }
}

// Riveted, rolled coaming around a shallow fishing skiff.
export function gunwale(put,rod,x,y,z) {
  for(const side of [-1,1]){
    let last;
    for(let j=0;j<=9;j++){
      const u=j/9, beam=1.86-.44*Math.pow(2*u-1,4);
      const p=[x+side*beam,y+.17+.19*Math.pow(2*u-1,2),z+2.16-u*4.41];
      if(last){
        rod(last,p,.125,0xd79a52);
        rod([last[0],last[1]-.19,last[2]],[p[0],p[1]-.19,p[2]],.27,0x165057);
      }
      if(j%3===0)put("brassPole",0xd09a54,...p,.132,.19,.132);
      last=p;
    }
    rod(last,[x,y+.34,z-2.95],.13,0xd79a52);
    rod([x+side*1.42,y+.34,z+2.16],[x,y+.24,z+2.47],.16,0x66392c);
  }
}
