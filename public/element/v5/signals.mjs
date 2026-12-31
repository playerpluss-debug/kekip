// Instanced geometry only. No new scene nodes, timers or network events.
export function signals({put, rod, low}, a, t) {
  const d = a.dock, b = a.skiff, w = d.winch, g = d.gallery;
  if (b) {
    const k = b.prism?.keeper;
    if (k?.phase === "hook" || k?.phase === "recoil") {
      // Floating channel markers lean into the current on the escape side.
      for (let j = 0; j < 3; j++) {
        const x = k.side * (3.55 + .08*Math.sin(3*t+j)), z = -3-j*3;
        const y = .16*Math.sin(t*3-j);
        put("ball",0x246d66,x,y,z,.52,.62,.52);
        put("pole",0xffe8bb,x,y+.08,z,.52,.12,.52);
        rod([x,y,z],[x+.12*k.side,y+.88,z],.035,0x293839);
        put("lamp",Math.floor(k.time/12)%3===j?0xffefaa:0x60d4c7,x+.12*k.side,y+.91,z,.19,.24,.19);
      }
    }
    if (b.surge && !low) {
      const u = 1-b.surge/48;
      for (const side of [-1,1]) for (let j=0;j<12;j++) {
        const f = (u+j/12)%1, r = .11*(1-f);
        put("ball",0xb9e5e3,b.x+side*(1.2+f*1.6),.08+4*f*(1-f)*(b.surf?1.3:.65),-1+j*.23+f,r,r*2,r);
      }
    }
    return;
  }
  if (d.greeting && a.age-d.greeting.at<90) {
    const {x,z,at}=d.greeting, u=(a.age-at)/90;
    for(const side of [-1,1]) for(let j=0;j<(low?3:8);j++){
      const h=u-j*.021;
      if(h<0) continue;
      const r=.13*(1-h)*(1-j*.09);
      put("lamp",h>.72?0xffebba:side>0?0xff8735:0x6ae8ff,
        x+side*Math.cos(9*h)*.62*(1-h),1+2*h,z+side*Math.sin(9*h)*.48*(1-h),r,1.45*r,r);
    }
  }
  if (w && !w.open && !a.gate) {
    // Pressure columns have a fixed brass witness mark at the lift threshold.
    for (const side of [-1,1]) {
      const x=side*3.88, z=9.67, value=(side>0?w.heat:w.water)/48;
      put("brassPole",0x534435,x,.66,z,.23,1.32,.23);
      for(let j=0;j<8;j++)
        put("lamp",value*8>=j+1?(side>0?0xff8f35:0x64e2fe):0x304453,x,.21+.135*j,z+.1,.14,.09,.065);
      for (const y of [.1,.95,1.33]) put("brassPole",0xd6964d,x,y,z,.31,.055,.31);
      if (w.active && !low) for(let i=0;i<7;i++){
        const u=(t*1.65+i/7)%1;
        if (!(w.active & (1 << (side>0?a.fire:1-a.fire)))) continue;
        const r=.055*(1-u);
        put("lamp",side>0?0xffaa49:0x8eeafd,x+.12*Math.sin(13*u),1.36+(side>0?u:1-u)*.66,z,r,2*r,r);
      }
    }
  }
  if (g?.phase === "crack" || g?.phase === "catchNet") {
    for(let j=0;j<(low?5:16);j++){
      const u=(g.age-3*j)/46;
      if (u<=0 || u>1) continue;
      put("board",j%2?0x845434:0xc4915e,-2+Math.sin(j*9)*(1+u),4.05+.4*u-4.9*u*u,-13+Math.cos(j*5),.06,.05,.14+.05*(j%4),u*7,j,u*4);
    }
  }
  if(d.relay?.clock && d.relay.round<3){
    const r=d.relay;
    for(const side of [-1,1]){
      if(r.round<2 && (r.round===0?side>0:side<0))continue;
      for(let j=0;j<(low?4:10);j++){
        const f=(r.clock*.021-j*.024+1)%1;
        const x=side*4*(1-2*f), z=-10-2*Math.sin(f*Math.PI);
        put("lamp",side<0?0xffc35d:0x69edff,x,1.6+1.4*Math.sin(f*Math.PI),z,.13-j*.01,.13-j*.01,.13-j*.01);
      }
    }
  }
}
