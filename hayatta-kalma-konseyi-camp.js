'use strict';
const KEYS=['food','water','medicine','materials','energy','security','morale'];
const START={
 island:[65,42,35,48,40,52,70],
 outbreak:[55,58,40,60,45,38,55],
 frost:[62,60,48,55,32,62,58],
 space:[65,70,50,40,48,64,60],
 bunker:[70,58,32,65,62,76,48],
 desert:[60,30,42,52,55,55,65]
};
const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
function init(scenario,mode){const values=START[scenario];if(!values)throw Error('Unknown survival scenario');return {resources:Object.fromEntries(KEYS.map((k,i)=>[k,clamp(values[i]*(mode==='scarcity'&&i<5?.65:1))])),lastNight:null}}
function apply(camp,changes){if(!validResources(camp?.resources)||!changes||typeof changes!=='object'||Object.entries(changes).some(([k,v])=>!KEYS.includes(k)||!Number.isFinite(v)))return false;for(const [k,v] of Object.entries(changes))camp.resources[k]=clamp(camp.resources[k]+v);return true}
function validResources(r){return !!r&&Object.keys(r).length===KEYS.length&&KEYS.every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=100)}
function night(camp,count,scenario,day){if(!validResources(camp?.resources)||!Number.isInteger(count)||count<1||count>10||!Number.isInteger(day)||day<1||!START[scenario]||(camp.lastNight?.day||0)>=day)return false;const demand={food:count+2,water:count+3+(scenario==='desert'?4:scenario==='island'?2:0),energy:Math.ceil(count/2)+2+(scenario==='frost'?5:scenario==='space'?3:0)};const shortage={};const before={...camp.resources};for(const [k,v] of Object.entries(demand)){shortage[k]=Math.max(0,v-before[k]);camp.resources[k]=Math.max(0,before[k]-v)}const missing=Object.values(shortage).reduce((a,b)=>a+b,0);apply(camp,{security:-(scenario==='outbreak'?3:1)-Math.ceil(shortage.energy/2),morale:missing?-2-Math.ceil(missing/2):1});camp.lastNight={day,demand,shortage,changes:Object.fromEntries(KEYS.map(k=>[k,camp.resources[k]-before[k]]))};return true}
function valid(camp,day){if(!validResources(camp?.resources))return false;const n=camp.lastNight;if(n===null)return true;return !!n&&Number.isInteger(n.day)&&n.day>=1&&n.day<=day&&['food','water','energy'].every(k=>Number.isInteger(n.demand?.[k])&&n.demand[k]>=0&&n.demand[k]<=100&&Number.isInteger(n.shortage?.[k])&&n.shortage[k]>=0&&n.shortage[k]<=n.demand[k])&&KEYS.every(k=>Number.isInteger(n.changes?.[k])&&Math.abs(n.changes[k])<=100)}
module.exports={KEYS,init,apply,night,valid};