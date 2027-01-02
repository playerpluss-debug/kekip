/* KEKIP CITY 16.0.8: continuous local world clock and atmosphere. No network or storage. */
(function(root){'use strict';
const DAY_MS=720000,TRANSITION_MS=2200,START_HOUR=8;
const MODES=Object.freeze([{label:'Otomatik',hour:null},{label:'Gündüz',hour:12},{label:'Gece',hour:0},{label:'Sabah',hour:7},{label:'Altın saat',hour:17},{label:'Gün batımı',hour:19.5}]);
const keys=[
 // hour, night, warm, cool, light lift, lamp intensity, shadow X/Y, shadow strength
 [0,.49,0,.12,0,1,-.12,.32,.05],
 [4,.49,0,.12,0,1,-.12,.32,.05],
 [5.5,.27,.06,.07,0,.65,-.65,.43,.10],
 [6.25,.15,.10,.060,.018,.38,-.78,.48,.14],
 [7,.06,.14,.015,.035,.10,-.85,.50,.19],
 [9,.01,.045,0,.025,0,-.46,.28,.19],
 [12,0,.015,0,.032,0,.08,.14,.17],
 [15,.015,.035,0,.018,0,.45,.26,.17],
 [17,.015,.065,.012,.045,.035,.58,.34,.16],
 [18.25,.045,.095,.018,.026,.13,.74,.42,.17],
 [19.5,.20,.21,.045,0,.58,1.05,.57,.15],
 [20.25,.28,.115,.073,0,.73,.81,.45,.10],
 [21,.42,.025,.105,0,.96,.50,.35,.07],
 [24,.49,0,.12,0,1,-.12,.32,.05]
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wrap=x=>((x%24)+24)%24;
const smooth=x=>x*x*(3-2*x);
const fields=['night','warm','cool','lift','lamps','shadowX','shadowY','shadowStrength'];
function phaseAt(hour){const v=wrap(hour);return v>=6&&v<9?'Sabah':v>=9&&v<16?'Gündüz':v>=16&&v<19?'Altın saat':v>=19&&v<21?'Gün batımı':'Gece';}
function sample(hour){hour=wrap(Number.isFinite(hour)?hour:START_HOUR);let i=0;while(i<keys.length-2&&hour>=keys[i+1][0])i++;const a=keys[i],b=keys[i+1],v=smooth(clamp((hour-a[0])/(b[0]-a[0]),0,1));const state={hour,phase:phaseAt(hour)};for(let j=0;j<fields.length;j++)state[fields[j]]=a[j+1]+(b[j+1]-a[j+1])*v;return state;}
function format(hour){const mins=Math.floor(wrap(Number.isFinite(hour)?hour:START_HOUR)*60+1e-7)%1440;return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');}
function create(options={}){const dayMs=Number.isFinite(options.dayMs)&&options.dayMs>=60000?options.dayMs:DAY_MS;let mode=0,origin=null,transition=null,lastT=0;
 function auto(t){if(Number.isFinite(root.CityResidents?.hour))return root.CityResidents.hour;if(origin===null)origin=t;return wrap(START_HOUR+Math.max(0,t-origin)*24/dayMs);}
 function target(t){return sample(MODES[mode].hour??auto(t));}
 function read(t){t=Number.isFinite(t)?Math.max(lastT,t):lastT;lastT=t;const dest=target(t);if(transition){const f=smooth(clamp((t-transition.at)/TRANSITION_MS,0,1));if(f>=1)transition=null;else{const delta=wrap(dest.hour-transition.from.hour+12)-12;const hour=wrap(transition.from.hour+delta*f);const s={hour,phase:phaseAt(hour)};for(const key of fields)s[key]=transition.from[key]+(dest[key]-transition.from[key])*f;return {...s,mode,transitioning:true};}}return {...dest,mode,transitioning:false};}
 function setMode(next,t,instant=false){if(!Number.isInteger(next)||!MODES[next])return false;t=Number.isFinite(t)?Math.max(lastT,t):lastT;const from=read(t);if(next===mode)return true;mode=next;transition=instant?null:{from,at:t};return true;}
 return {read,setMode,get mode(){return mode;},dayMs};
}
const api={DAY_MS,TRANSITION_MS,START_HOUR,MODES,sample,phaseAt,format,create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityAtmosphere1608=api;
})(globalThis);
