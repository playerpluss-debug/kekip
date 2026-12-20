import {bodyLayers,exposedRegion} from './avatar-body-layers.mjs?v=1';
import {season,mantles,tailor} from './atelier-cuts.mjs';
export const WEEKEND={...season,...mantles,
 meadow:{character:'gece',label:'Pazar Sabahı',slots:['top','bottom','shoes','clip']},
 harbor:{character:'golge',label:'Sahil Molası',slots:['top','bottom','shoes','clip']}
};
const full=()=>1;
const knit=`
 vec3 milk=vec3(.95,.81,.62),pine=vec3(.045,.26,.22);
 vec3 fabric=mix(vec3(.24,.61,.46),milk,smoothstep(.092,.100,ax+.54*(q.y-.87)));
 float rib=step(q.y,.609);
 fabric=mix(fabric,pine,rib*.79);
 fabric*=1.+rib*.07*sin(490.*q.x);
 float band=abs(q.y-.724-.23*ax);
 fabric=mix(fabric,milk,1.-smoothstep(.014,.018,band));
 if(q.z>.055 && length(q.xy-vec2(.051,.825))<.021)fabric=pine;
 if(q.z>.055 && length(q.xy-vec2(.055,.830))<.014)fabric=milk;
`;
const denim=`
 vec3 fabric=mix(vec3(.043,.09,.18),vec3(.14,.26,.42),.5+.32*sin(q.y*21.+q.z*9.));
 float seam=1.-smoothstep(.001,.004,abs(q.z+.009));
 float pocket=abs(q.y-.53-.57*(ax-.09));
 if(q.z>.035 && ax>.051 && pocket<.0025)seam=1.;
 fabric=mix(fabric,vec3(.73,.49,.24),seam*(.35+.45*step(0.,sin(q.y*480.))));
 if(ax<.003 && q.z>.044)fabric*=.56;
 if(edge<.032)fabric=vec3(.25,.40,.55);
 if(abs(edge-.027)<.002)fabric=vec3(.75,.61,.39);
`;
export function mountEveryday(T,model,ch,look){
 const layer=bodyLayers(T,model,ch),cuts={},gece=ch==='gece';

 if(look.skirt&&look.skirt!=='none'&&look.bottom==='none')cuts.bottom=exposedRegion;
 if(look.top==='meadow'){
  cuts.top={mask:full,ease:(x,y)=>y<.603?.009:.017,folds:true,pattern:knit};
  cuts.arms={mask:(x,y)=>y-.547,ease:(x,y)=>y<.59?.007:.016,folds:true,pattern:`
   vec3 fabric=vec3(.95,.81,.62);
   if(edge<.048)fabric=vec3(.047,.27,.22)*(1.+.07*sin(q.x*540.));
   if(abs(edge-.068)<.006 || abs(edge-.093)<.004)fabric=vec3(.20,.54,.40);`};
 }
 if(look.top==='harbor'){
  cuts.top={mask:full,ease:(x,y)=>.003+.017*(1-Math.min(1,Math.abs(y-.76)*4)),folds:true,pattern:`
   vec3 ink=vec3(.025,.045,.102),cream=vec3(.85,.72,.51);
   vec3 fabric=ink;
   if(q.y>.955)fabric=cream;
   if(q.y>1.07 && q.z>.035 && abs(ax-.058+.46*(q.y-1.07))<.021)fabric=ink;
   if(abs(q.y-.937)<.008||abs(q.y-.899)<.004)fabric=vec3(.76,.20,.076);
   if(q.y<.688)fabric=vec3(.017,.024,.05);
   if(ax<.015 && q.y>1.015 && q.z>.048)fabric=ink;
   if(q.z>.06 && length(q.xy-vec2(0.,1.048))<.005)fabric=cream;
   if(ax>.176 && q.y<.96)fabric=ink;`};
 }
 if(look.bottom==='meadow')cuts.bottom={mask:(x,y)=>y-.36,ease:(x,y)=>y<.392?.010:.007,pattern:denim,folds:true};
 if(look.bottom==='harbor'){
  cuts.bottom={mask:full,ease:(x,y)=>y<.42?.008:.012,pattern:denim,folds:true};
  cuts.legs={mask:(x,y)=>y-.118,ease:(x,y)=>.009+.004*Math.sin(12*y),pattern:denim,folds:true};
 }
 if(WEEKEND[look.shoes])cuts.shoes={mask:full,ease:()=>.003,pattern:`
  vec3 accent=${gece?'vec3(.05,.36,.28)':'vec3(.72,.16,.045)'};
  vec3 fabric=vec3(.84,.78,.67);
  if(q.z<-.03 || abs(q.z+.45*q.y-.041)<.011)fabric=accent;
  if(q.z>.018 && q.z<.082 && q.y>.078 && sin(q.z*320.)>.17)fabric=vec3(.98,.94,.84);
  if(q.y<.049)fabric=vec3(.36,.23,.13);`};
 tailor(cuts,look,ch);
 layer.apply(cuts);return layer;
}
