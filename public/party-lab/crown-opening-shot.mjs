// Client presentation only; preserve the authoritative opening duration.
export function openingShot(opening,now,players){
 const count=players.length,age=opening.start===null?-1:now-opening.start;
 if(age<0)return {stage:'loading',index:-1,seat:null,age};
 const index=Math.floor((age-2600)/1050),seat=players[index]??null;
 const end=Math.max(0,Math.min(1,(age-opening.duration+1600)/1600));
 return {stage:seat?'player':index<0?'panorama':'team',index,seat,age,end,count};
}
export function openingGroupFrame(points,aspect=1.6){
 if(!points.length)return {x:0,z:0,distance:12};
 const x=points.reduce((a,p)=>a+p.x,0)/points.length,z=points.reduce((a,p)=>a+p.z,0)/points.length;
 const radius=Math.max(0,...points.map(p=>Math.hypot(p.x-x,p.z-z)));
 return {x,z,distance:Math.max(12,7+radius*2.2)+Math.max(0,1/Math.max(.4,aspect)-1)*(3+radius)};
}
