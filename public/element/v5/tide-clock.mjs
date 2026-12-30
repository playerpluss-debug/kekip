// Two hands meet at noon only when the brake and reservoir are both ready.
// The brass vanes unfold with the net instead of running a separate timer.
export function tideClock({put,rod,low},w,lift,t) {
  const brass=0xeab666, bronze=0xb86837, ink=0x132936, pearl=0xffe8b8;
  const y=2.82+1.54*lift, z=9.38;
  put("brassPole",ink,0,y,z-.18,1.57,.29,1.57,Math.PI/2);
  put("brassRing",bronze,0,y,z,.766,.766,.92);
  put("brassRing",brass,0,y,z+.03,.668,.668,.49);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    const x=Math.sin(a),h=Math.cos(a);
    rod([x*(j%3 ? .54:.46),y+h*(j%3 ? .54:.46),z],[x*.61,y+h*.61,z],j%3 ? .026:.058,brass);
  }
  for(const side of [-1,1]){
    const fire=side>0;
    const level=w?.open?1:Math.min(1,(fire?w?.heat||0:w?.water||0)/36);
    const alarm=fire&&w?.jammed;
    const color=alarm?0xff2910:fire?0xff9639:0x49dbef;
    const angle=side*(1-level)*2.16+(alarm ? .09*Math.sin(t*17):0);
    const tip=[.52*Math.sin(angle),y+.52*Math.cos(angle),z+.09+side*.03];
    rod([0,y,tip[2]],tip,.066,color);
    put("lamp",color,...tip,.087,.11,.07);
    const hinge=[side*.68,y,z-.14];
    for(let i=0;i<(low?3:5);i++){
      const a=.11+i*.13+lift*.39;
      const length=1.96-i*.29;
      const end=[side*(.68+Math.cos(a)*length),y+Math.sin(a)*length,z-.14];
      rod(hinge,end,.135,i%2?bronze:brass);
      rod([hinge[0],y,z-.06],[end[0],end[1],z-.06],.069,level*(low?3:5)>i?color:ink);
      put("brassPole",bronze,...end,.13,.21,.13,Math.PI/2);
    }
    rod([side*2.63,4.03,8.8],[side*.45,y+.36,9.13],.12,ink);
  }
  put("brassPole",brass,0,y,z+.15,.32,.19,.32,Math.PI/2);
  put("lamp",w?.open?pearl:bronze,0,y,z+.26,.17,.17,.09);
}
