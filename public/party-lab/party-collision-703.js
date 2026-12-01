'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartyCollision703=api;})(globalThis,()=>{
 // Ground footprints, not the full height of the artwork. The arch is passable between its posts.
 const arena=Object.freeze([
 ['seat',210,675,47,16],['console',1620,650,43,12],['arena_seat_b',390,675,47,16],['arena_seat_c',210,865,47,16],['arena_console_b',1620,850,43,12],
 ['scoreboardL',740,245,20,12],['scoreboardR',1180,245,20,12],
 ['podium',960,370,151,20],['speakerL',545,310,32,13],['speakerR',1375,310,32,13],
 ['table',345,815,62,20],['displayA',1510,570,40,12],['displayB',1745,570,40,12],
 ['gateL',815,1240,18,12],['gateR',1105,1240,18,12]
 ].map(([id,x,y,rx,ry])=>Object.freeze({id,x,y,rx,ry})));
 const quiz=Object.freeze([
 ['quiz_screen_l',655,240,13,12],['quiz_screen_r',1105,240,13,12],
 ['quiz_clock',880,570,20,12],['quiz_lectern_a',235,565,46,15],['quiz_lectern_b',445,565,46,15],
 ['quiz_camera_a',610,355,40,13],['quiz_camera_b',1150,355,40,13],
 ['quiz_seat_a',170,990,63,16],['quiz_seat_b',460,990,63,16],['bench',315,990,63,16],
 ['console',1410,610,72,16],['quiz_gate_l',744,1150,15,12],['quiz_gate_r',1016,1150,15,12]
 ].map(([id,x,y,rx,ry])=>Object.freeze({id,x,y,rx,ry})));
 const neon=Object.freeze([["mic_stage",920,320,30,10],["mic_backstage",245,370,30,10],["console",1595,280,86,17],["bench",245,770,70,17],["mic_seat_a",1595,590,70,17],["mic_seat_b",1595,790,70,17],["neon_screen_l",648,205,15,12],["neon_screen_r",1192,205,15,12],["neon_speaker_l",525,340,49,13],["neon_speaker_r",1315,340,49,13],["neon_tower_l",455,240,32,12],["neon_tower_r",1385,240,32,12],["neon_mirror",245,220,80,15],["neon_gate_l",766,1240,16,12],["neon_gate_r",1074,1240,16,12]].map(([id,x,y,rx,ry])=>Object.freeze({id,x,y,rx,ry})));
 const court=Object.freeze([["console",960,265,151,18],["court_prosecutor",315,595,106,17],["court_defense",1605,595,106,17],["court_witness",960,580,46,13],["bench",270,1010,62,16],["court_seat_a",440,1010,62,16],["court_seat_b",440,1140,62,16],["court_archive",1535,1000,85,17],["court_scale",960,125,48,13],["court_column_l",540,220,45,13],["court_column_r",1380,220,45,13],["court_cabinet_l",1360,925,76,17],["court_cabinet_r",1710,925,76,17],["court_gate_l",799,1300,19,11],["court_gate_r",1131,1300,19,11]].map(([id,x,y,rx,ry])=>Object.freeze({id,x,y,rx,ry})));
 const auction=Object.freeze([["console",1000,285,76,16],["auction_art",330,355,70,14],["auction_vault",1670,355,72,17],["auction_appraisal",1670,900,94,17],["bench",240,890,89,17],["auction_seat_a",825,650,63,16],["auction_seat_b",1175,650,63,16],["auction_seat_c",825,825,63,16],["auction_seat_d",1175,825,63,16],["auction_painting_l",180,230,70,14],["auction_painting_r",490,230,70,14],["auction_statue",330,215,49,14],["auction_antique_l",1510,230,49,15],["auction_antique_r",1830,230,49,15],["auction_statue_stage",1250,220,49,14],["auction_gate_l",829,1340,20,12],["auction_gate_r",1177,1340,20,12]].map(([id,x,y,rx,ry])=>Object.freeze({id,x,y,rx,ry})));
 const none=Object.freeze([]),radius=12;
 const footprints=map=>map?.id==='arena_championship'?arena:map?.id==='late_answer_studio'?quiz:map?.id==='microphone_neon_live'?neon:map?.id==='court_grand_hall'?court:map?.id==='auction_royal_gallery'?auction:none;
 const inside=(b,x,y)=>Math.abs(x-b.x)<b.rx+radius&&Math.abs(y-b.y)<b.ry+radius;
 function free(map,x,y){return !footprints(map).some(b=>inside(b,x,y));}
 function distanceToEdge(b,x,y){return Math.min(b.rx+radius-Math.abs(x-b.x),b.ry+radius-Math.abs(y-b.y));}
 function allowed(bs,x,y,nx,ny){return bs.every(b=>!inside(b,nx,ny)||(inside(b,x,y)&&distanceToEdge(b,nx,ny)<distanceToEdge(b,x,y)-1e-7));}
 function move(map,x,y,tx,ty){const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));tx=clamp(tx,map.margin,map.width-map.margin);ty=clamp(ty,map.margin,map.height-map.margin);const bs=footprints(map);if(!bs.length)return {x:tx,y:ty};const dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/4));for(let i=0;i<n;i++){const nx=x+dx/n,ny=y+dy/n;if(allowed(bs,x,y,nx,y))x=nx;if(allowed(bs,x,y,x,ny))y=ny;}return {x,y};}
 return Object.freeze({footprints,free,move});
});
