/* Staged layout: keep 24 seats, clear central aisle, vary table spacing. */
(function(root){'use strict';
const bounds={x:1,y:30,w:12,h:8};
const tables=[{x:3.1,y:32.05,canopy:true},{x:7.1,y:32.0,lounge:true},{x:10.6,y:32.15,canopy:true},{x:3.4,y:36.15,canopy:true},{x:7.5,y:36.1,lounge:true},{x:10.85,y:35.85,canopy:true}].map((p,i)=>({id:'terrace-premium-'+i,kind:'cafeTable',collection:'terrace-premium',w:1.08,h:1.08,...p}));
const chairs=t=>[[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dy],i)=>({id:t.id+'-seat-'+i,tableId:t.id,kind:'cafeSeat',action:'sit',x:t.x+dx*.77,y:t.y+dy*.77,w:.44,h:.44,entry:{x:t.x+dx*1.25,y:t.y+dy*1.25}}));
const rails=[];for(const y of [30.18,37.82])for(const x of [2,4,6,8,10,12])rails.push({x,y,axis:'east',length:1.7});for(const y of [31,33,35,37])rails.push({x:1.18,y,axis:'south',length:1.7});for(const y of [30.5,34,36.7])rails.push({x:12.82,y,axis:'south',length:.9});
const lanterns=[{x:1.25,y:30.25},{x:1.25,y:37.75},{x:12.75,y:30.25},{x:12.75,y:37.75}];
const api={bounds,tables,chairs,rails,lanterns};if(typeof module!=='undefined')module.exports=api;else root.KekipCafeLayout=api;
})(typeof globalThis!=='undefined'?globalThis:this);
