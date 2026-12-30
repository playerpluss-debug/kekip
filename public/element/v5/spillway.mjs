// Both capstans are driven by the same lift as the water curtain. The
// counterweights descend as the copper vanes open, staying outside the hull.
export function spillway({put,rod,box,low},z,part,step){
  const bronze=0xb86d39,steel=0x20353b,gilt=0xe3b66c;
  const lift=part*part*(3-2*part);
  for(const side of [-1,1]){
    const x=side*6.78,y=6.6,face=z+2.29;
    const paint=side>0?0xa83c25:0x196e76;
    const angle=side*(lift*5.2+.19*step);
    put('brassPole',steel,x,y,face,2.36,.36,2.36,Math.PI/2);
    put('brassRing',bronze,x,y,face+.21,1.23,1.23,.91);
    put('brassRing',gilt,x,y,face+.27,.92,.92,.59);
    for(let i=0;i<8;i++){
      const a=angle+i*Math.PI/4;
      box(i%2?paint:gilt,x+.56*Math.cos(a),y+.56*Math.sin(a),face+.31,.81,.13,.17,0,0,a);
      if(!low)box(steel,x+1.31*Math.cos(a),y+1.31*Math.sin(a),face,.31,.29,.48,0,0,a);
    }
    put('brassPole',bronze,x,y,face+.37,.62,.33,.62,Math.PI/2);
    put('lamp',step>=3?0xffebb6:paint,x,y,face+.56,.31,.31,.11);
    const weight=x+side*1.18;
    const h=4.61-3.79*lift;
    rod([weight,y,face],[weight,h,face],.092,0xcaaa67);
    put('pole',steel,weight,h,face,.9,1.61,.9);
    for(const d of [-.66,0,.66])put('brassPole',bronze,weight,h+d,face,.94,.17,.94);
    // Split bird-wing fan. A telescoping tie rod connects the first vane
    // to a fixed bearing on the floodgate frame.
    for(let i=0;i<5;i++){
      const a=.25+i*.21-.68*lift;
      const len=3.41-i*.31;
      const tx=x-side*Math.cos(a)*len,ty=y+Math.sin(a)*len;
      const root=[x,y,face-.66],tip=[tx,ty,face-.66];
      rod(root,tip,.27,i%2?paint:bronze);
      rod([x,y,face-.53],[tx,ty,face-.53],.064,gilt);
      if(!i)rod(tip,[x,8.73,face-.92],.15,steel);
      if(!low)put("brassPole",gilt,...tip,.26,.33,.26,Math.PI/2);
    }
    for(let j=0;j<3;j++){
      const latched=j<step;
      put('lamp',latched?0x87fce2:0x392f2c,x,3.52+j*.69,face,.39,.39,.22);
      put('brassRing',gilt,x,3.52+j*.69,face,.235,.235,.42);
    }
  }
}
