// Light the windows in the original artwork. No replacement roof or facade sprites.
(function(root){
 'use strict';
 const world=root.CityLivingWorld;
 if(!world)return;
 const windows={
  townhall:[203,427,127,153,.68],library:[423,355,140,154,.78],
  games:[287,454,154,75,.76],shop:[407,398,142,150,.78],atelier:[452,394,131,134,.82]
 };
 world.architecture=function(ctx,a,model,x,y,z,t,s){
  const pool=windows[a.facadeBuilding];
  if(!pool||a.facing!=='south'||ctx.globalAlpha<.05||s.lamps<.015)return;
  if(a.facadeBuilding==='games'&&a.expectedWidth!==880)return;
  const [u,v,rx,ry,power]=pool;
  const part=model.parts.find(p=>u<p.to)||model.parts.at(-1);
  world.lit.push({kind:'wall',warm:true,x:x+(part.sx*u+part.tx)*z,y:y+(part.sy*v+part.shear*u+part.ty)*z,
   rx:rx*z,ry:ry*z,power:ctx.globalAlpha*s.lamps*power});
 };
})(globalThis);
