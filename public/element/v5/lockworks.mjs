// Each reach uses the same clearance line as passage.mjs. A beam means
// lower the yard, an open vaulted bay means hoist it. Nothing crosses
// the middle of a raised-sail lane below the tip of the mast.
const oak=0x603b29, iron=0x233944, copper=0xb45c35, gold=0xedb15e, slate=0x375661;
export function lockworks({put,box,rod,low}, {x,z,index,arch,hue,good,t,active}) {
  const beacon=good?0xffe7ad:hue;
  const district=Math.floor(index/4);
  const trim=[oak,slate,iron][district];
  const beam=(a,b,r,c)=>rod([x+a[0],a[1],z+(a[2]||0)],[x+b[0],b[1],z+(b[2]||0)],r,c);
  // The flared masonry foot keeps each marker anchored at the waterline.
  for(const s of [-1,1]) {
    const foot=x+s*4.2;
    put("pole",trim,foot,.23,z,1.68,1.55,1.68);
    put("pole",gold,foot,.96,z,1.55,.12,1.55);
    box(trim,foot+s*.61,2.45,z,.31,3.86,.64,0,0,s*.18);
    if(!low) {
      for(let j=0;j<3;j++)
        box(j===1?copper:iron,foot,1.45+.86*j,z+.53,.82,.13,.13);
    }
    if(arch) {
      beam([s*4.2,1.15],[s*3.04,2.91],.3,trim);
      beam([s*4.2,4.2],[s*2.66,3.45],.094,gold);
    }
  }
  if(arch) {
    box(trim,x,3.1,z,9.46,.81,1.22);
    for(const y of [2.72,3.49])box(iron,x,y,z+.62,9.48,.118,.16);
    for(let j=-3;j<=3;j++) {
      for(const s of [-1,1])
        beam([j*.93+s*.34,3.31,.71],[j*.93,2.92,.71],.119,beacon);
    }
    if(district===0) {
      // A narrow service gallery with a sagging handline.
      for(let k=-4;k<=4;k++){
        box(oak,x+k,3.95,z,.091,.96,.12);
        if(k<4)beam([k,4.34],[k+1,4.34],.082,gold);
      }
    }else if(district===1){
      for(let j=0;j<2;j++){
        put("pole",j?copper:iron,x,3.88+j*.48,z, .43,8.42,.43,0,0,Math.PI/2);
        for(const k of [-3,-1,1,3])
          put("pole",gold,x+k,3.88+j*.48,z,.56,.13,.56,0,0,Math.PI/2);
      }
    }else{
      for(const s of [-1,1]){
        beam([s*4.52,3.54],[0,4.82],.28,slate);
        for(let k=1;k<=4;k++)beam([s*k,3.48],[s*(k-1),4.82-(k-1)*.28],.15,copper);
      }
    }
    return;
  }
  const count=low?10:16;
  const archPoint=(j,r)=>[Math.cos(Math.PI*j/count)*r,3.58+Math.sin(Math.PI*j/count)*r*.82];
  for(let j=0;j<count;j++){
    const a=archPoint(j,4.2), b=archPoint(j+1,4.2);
    const c=archPoint(j,3.78), d=archPoint(j+1,3.78);
    beam(a,b,district===0?.47:.34,trim);
    beam(c,d,.135,j%4===0?gold:beacon);
    beam(c,j%2===0?b:a,.11,j%2?iron:copper);
  }
  // Distinct upper silhouettes mark the mill, wind and storm reaches.
  if(district===0){
    for(const s of [-1,1]){
      beam([s*2.54,6.47],[0,7.94],.27,oak);
      beam([s*1.2,6.86],[s*1.2,7.27],.16,gold);
    }
  }else if(district===1){
    for(const s of [-1,1]){
      const hub=x+3.42*s;
      put("brassPole",gold,hub,6,z+.38,.47,.95,.47,Math.PI/2);
      for(let j=0;j<4;j++){
        const a=t*1.85*s+j*Math.PI/2;
        box(j%2?copper:0xe1ba82,hub+.79*Math.cos(a),6+.79*Math.sin(a),z+.91,
          1.37,.31,.12,0,0,a);
      }
    }
  }else{
    for(const s of [-1,1]){
      beam([s*3.64,5.27],[s*3.64,8.15],.32,iron);
      beam([s*3.64,8.15],[0,7.02],.105,gold);
      put("lamp",beacon,x+s*3.64,8.21,z,.34,.46,.34);
    }
  }
  for(const s of [-1,1]){
    const y=4.42+(active ? .11*Math.sin(t*4):0);
    beam([s*.44,y+.68,.22],[0,y+1.12,.22],.124,beacon);
    beam([s*.44,y+1.12,.22],[0,y+1.56,.22],.124,beacon);
    beam([s*.44,y+1.12,.22],[s*.44,6.68,.22],.042,gold);
  }
}

// The storm sheet gathers around the yard. Mast height, aim and the
// two players' control range are still driven by the simulation.
export function gather(b){
  if(b.index!==11)return 0;
  const u=Math.max(0,Math.min(1,(8-b.d)/8));
  return u*u*(3-2*u);
}
