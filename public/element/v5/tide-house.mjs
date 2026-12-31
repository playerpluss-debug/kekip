import { heave } from "./passage.mjs";
import { load } from "./undertow.mjs";
const iron=0x203039, oak=0x86442c, brass=0xe7a855, copper=0x39736b, rope=0xd39c67;

// The two astronomical dials sit in the bays of a working signal house.
export function signalHouse({put,rod,box,low}) {
  const z=-21.55;
  for (const side of [-1,1]) {
    const x=4*side;
    for (const foot of [-1,1]) {
      const X=x+foot*3.04;
      put("board",oak,X,2.75,z,.39,7.6,.56);
      for (const y of [.29,2.1,5.58,6.48]) {
        box(iron,X,y,z,.55,.34,.68);
        put("brassPole",brass,X,y,z+.35,.15,.12,.15,Math.PI/2);
      }
      rod([X,4.41,z],[x+foot*1.25,6.35,z],.29,oak);
      rod([X,5.24,z+.3],[x+foot*.45,7.12,z+.3],.078,brass);
      for (let j=0;j<6;j++) {
        const h=6.36+j*.24;
        put("board",j%2?copper:0x285855,x+foot*(3.35-.55*j),h,z,.74,.19,2.46,0,0,-foot*.41);
        if (!low) box(0x16383c,x+foot*(3.35-.55*j),h-.09,z+1.16,.73,.09,.14,0,0,-foot*.41);
      }
    }
    put("board",oak,x,6.25,z,6.54,.26,.63);
    for(let j=-5;j<=5;j++){
      const h=.99-Math.abs(j)*.17;
      box(j%2?0x854631:0x603224,x+j*.5,6.38+h*.5,z,.48,h,.19);
    }
    put("brassRing",brass,x,6.86,z+.25,.41,.41,.56);
    put("lamp",side<0?0xffad46:0x80fff6,x,6.86,z+.21,.71,.71,.12);
    // Curved iron ribs follow each dial, leaving its face unobstructed.
    let prev;
    for(let j=0;j<=16;j++){
      const u=j*Math.PI/16;
      const p=[x+2.87*Math.cos(u),3.24+2.87*Math.sin(u),z+.48];
      if(prev) rod(prev,p,.19,iron);
      if(!(j%2)) put("ball",brass,p[0],p[1],p[2]+.09,.17,.17,.14);
      prev=p;
    }
  }
}

export function living({put,rod,box,low},a,t) {
  const b=a.skiff, d=a.dock, stress=load(a);
  if (!b) {
    if (d.lit && d.haul>0) return;
    // Both counterweights rise as the relay catches light.
    const captured=Math.min(3,d.relay?.round||0);
    for (const side of [-1,1]) {
      const x=side*.62, y=1.31+captured*1.18;
      rod([x,y,-20.95],[x,6.62,-20.95],.074,rope);
      put("brassPole",iron,x,y,-20.95,.55,1.34,.55);
      for (const dy of [-.56,.56])
        put("brassPole",brass,x,y+dy,-20.95,.67,.12,.67);
      for(let j=0;j<3;j++)
        put("lamp",captured>j?0xffda79:0x26454c,x,y+(j-1)*.28,-20.67,.15,.15,.1);
    }
    if(a.gate || d.winch?.open) return;
    // Open return pipes carry both fluids into the drum above the net.
    for(const side of [-1,1]){
      const v=Math.min(1,(side>0?d.winch?.heat||0:d.winch?.water||0)/36);
      const light=side>0?0xff7424:0x4be8ff;
      const joint=u=>[side*(3.1-2.32*u),3.49-.82*Math.sin(Math.PI*u)*(1-.72*stress),9.13];
      for(let j=0;j<11;j++){
        const p=joint(j/11),q=joint((j+1)/11);
        rod(p,q,.14,iron);
        put("ball",v>j/11?light:brass,p[0],p[1],p[2]+.08,.12,.12,.12);
      }
      if(v>0){
        const p=joint((t*1.4%1)*v);
        put("lamp",light,p[0],p[1],p[2]+.12,.19,.19,.15);
      }
    }
    return;
  }
  const k=b.prism?.keeper;
  // Emergency steam accumulator. Two separate feed lines converge at the bow.
  if(b.reserve || b.primeTicks || k?.grace){
    const h=heave(b,a.age);
    for(const side of [-1,1]){
      rod([b.x+side*1.43,h+.54,-1],[b.x,h+.78,-2],.095,side>0?0xeb763a:0x50cddd);
    }
    put("brassPole",brass,b.x,h+.8,-2,.58,.68,.58);
    put("lamp",b.reserve?0xffed9d:0x83faff,b.x,h+1.18,-2,.46,.47,.46);
    for(let j=0;j<9;j++){
      const f=(j/9+t*1.33)%1, r=.17*(1-f);
      put("ball",0xd3f2ed,b.x+.35*Math.sin(j*7+t)*f,h+1.3+f,-2-f*.62,r,r*1.62,r);
    }
  }
  if(!k) return;
  // Tension from the trapped arm lifts the breakwater chains. Release runs
  // from the capstan out to the end of the pier as the waterfall divides.
  for(const side of [-1,1]){
    const pull= k.phase==="hook" && side===-k.side ? Math.min(1,k.time/130) : stress;
    const x=side*8.6;
    put("pole",iron,x,2.2,-11,1.45,6.1,1.45);
    for(const h of [.36,3.94,5.06])
      put("brassPole",brass,x,h,-11,1.59,.23,1.59);
    put("lamp",pull>.6?0xff6534:0xffda85,x,5.53,-11,.62,.87,.62);
    let prev;
    const count=low?14:26;
    for(let j=0;j<=count;j++){
      const u=j/count,fall=Math.min(1,Math.max(0,(b.prism.open-u*26)/32));
      const p=[x+side*5*u,4.1+3.9*u-(3.1-1.85*pull)*Math.sin(u*Math.PI)-fall*5*(1-u),-11-9*u];
      if(prev) rod(prev,p,.135,iron);
      put("brassRing",j%3?iron:brass,...p,.31,.19,.75,j%2*1.25,.91,.62);
      prev=p;
    }
  }
}

// A tiller quadrant, two working steering lines and a clinker-built transom.
// Both lines run around the same drum and move in opposite directions.
export function stern({put,rod,low},b,y,t) {
  const x=b.x, steer=b.wheel||0, z=2.17;
  const pivot=[x,y+.26,z];
  const angle=steer*.63;
  const end=[x+.82*Math.sin(angle),y+.36,z-.82*Math.cos(angle)];
  for(let j=0;j<3;j++){
    put("board",[0x284b4e,0x984f2a,0x315f5b][j],x,y-.39+.195*j,z+.14,.01+2.47-.31*j,.21,.22,-.13);
  }
  put("brassPole",iron,x,y+.12,z,.44,.57,.44);
  put("brassRing",brass,x,y+.37,z,.32,.32,.52,Math.PI/2);
  rod(pivot,end,.14,oak);
  put("ball",brass,...end,.21,.18,.25);
  for (const side of [-1,1]) {
    const at=[x+side*1.46,y+.36,1.49];
    rod([at[0],y,at[2]],at,.21,iron);
    put("brassPole",brass,...at,.32,.13,.32);
    const sag=.18*(1-side*steer)*(.87+.13*Math.sin(t*5));
    const mid=[(end[0]+at[0])/2,y+.36-sag,1.57];
    rod(at,mid,.062,rope);
    rod(mid,end,.062,rope);
    for(let j=0;j<3;j++) {
      put("brassPole",brass,x+side*(.98-.14*j),y-.39+.195*j,z+.264,.083,.046,.083,Math.PI/2);
    }
    if(low) continue;
    for(let j=0;j<4;j++){
      put("ring",rope,x+side*1.39,y+.09+.044*j,1.01,.26,.24,.36,Math.PI/2,0,j*.7);
    }
  }
}
