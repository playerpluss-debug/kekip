'use strict';
(()=>{let doc=window.AVATAR_DOCS.gece;
const p=(a,b)=>{if(doc.split(a).length!==2)throw Error('5.6.6 kaynak uyuşmazlığı: '+a.slice(0,65));doc=doc.replace(a,b);};
p("['Yıldız','#b4a3d8']]","['Yıldız','#b4a3d8'],['Pembe','#d98eae'],['Siyah','#343039'],['Disko','#8664d4']]");
p('[[[222,214,216],[53,48,73],[156,105,77],[180,163,216]],[[220,214,221],[57,48,86],[148,97,75],[180,163,216]],[[161,145,132],[51,47,65],[115,75,54],[151,132,190]]]','[[[222,214,216],[53,48,73],[156,105,77],[180,163,216],[217,142,174],[52,48,57],[134,100,212]],[[220,214,221],[57,48,86],[148,97,75],[180,163,216],[218,133,175],[49,46,57],[135,105,222]],[[161,145,132],[51,47,65],[115,75,54],[151,132,190],[192,111,150],[43,41,51],[107,77,181]]]');
p("['Klasik','Varsity','Astral','Kalp','Yıldız']","['Klasik','Varsity','Astral','Kalp','Yıldız','Sportif','Arcade']");
p("['Klasik','Sport','Cepli']","['Klasik','Sport','Cepli','Pile deseni','Ekose','Ritim deseni']");
p('if(k===1&&style===1){',`if(k===0&&style===5){ink=(u<.16||u>.84||Math.abs(v-.8)<.045)?[146,132,166]:[43,39,53];opacity=.97;}
if(k===0&&style===6){ink=[56,46,83];opacity=.94;if(v>.27&&v<.60&&Math.abs(u-.5)<.22){const x=Math.floor(u*24),y=Math.floor(v*21);ink=(x+y)%3===0?[92,221,215]:[208,125,242];}if(v>.84)ink=[226,177,91];}
if(k===1&&style===3){ink=Math.floor(u*16)%2===0?[39,34,48]:[73,65,87];opacity=.95;}
if(k===1&&style===4){ink=(Math.floor(u*16)%4===0||Math.floor(v*13)%4===0)?[157,111,188]:(Math.floor(u*16)%4===1||Math.floor(v*13)%4===1)?[60,39,84]:[96,59,128];opacity=.95;}
if(k===1&&style===5){ink=Math.abs(v-.22-.50*u)<.065?[233,180,113]:Math.abs(v-.34-.50*u)<.10?[94,202,205]:[81,47,121];opacity=.96;}
if(k===1&&style===1){`);
// Carry new patterns to the existing special pose recolor path as well.
p('if(topStyle===2){const d=Math.abs(u)*.65+Math.abs(v-.37);',`if(topStyle===5)tint(i,Math.abs(u)>.68?[146,132,166]:[43,39,53],Math.max(.5,lum/215),.96);if(topStyle===6)tint(i,v>.27&&v<.60&&Math.abs(u)<.40?[92,221,215]:[56,46,83],Math.max(.5,lum/215),.94);if(topStyle===2){const d=Math.abs(u)*.65+Math.abs(v-.37);`);
p('if(bottomStyle===1&&Math.abs(u)>.68)',`if(bottomStyle>=3){const a=Math.floor((u+1)*8),b=Math.floor(v*13);const col=bottomStyle===3?(a%2?[39,34,48]:[73,65,87]):bottomStyle===4?(a%4===0||b%4===0?[157,111,188]:[96,59,128]):Math.abs(v-.47-.25*u)<.10?[94,202,205]:[81,47,121];tint(i,col,Math.max(.5,lum/95),.93);}if(bottomStyle===1&&Math.abs(u)>.68)`);
p('const shCol=[[[222,214,216],[53,48,73],[156,105,77]],[[220,214,221],[57,48,86],[148,97,75]],[[161,145,132],[51,47,65],[115,75,54]]][shoeStyle][shoeColor];','const shCol=[[[222,214,216],[53,48,73],[156,105,77],[180,163,216],[217,142,174],[52,48,57],[134,100,212]],[[220,214,221],[57,48,86],[148,97,75],[180,163,216],[218,133,175],[49,46,57],[135,105,222]],[[161,145,132],[51,47,65],[115,75,54],[151,132,190],[192,111,150],[43,41,51],[107,77,181]]][shoeStyle][shoeColor];');
window.AVATAR_DOCS.gece=doc;
})();
