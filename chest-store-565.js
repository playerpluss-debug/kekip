'use strict';
(()=>{
 const edit=(ch,fn)=>{let doc=window.AVATAR_DOCS[ch];fn((a,b)=>{if(doc.split(a).length!==2)throw Error('5.6.5 '+ch+' kaynak uyuşmazlığı: '+a.slice(0,70));doc=doc.replace(a,b);});window.AVATAR_DOCS[ch]=doc;};
 edit('gece',p=>{
 p("['Gümüş','#444252','#9b9aaa','#e5e2eb']]", "['Gümüş','#444252','#9b9aaa','#e5e2eb'],['Ay gümüşü','#39354e','#b6b2d9','#f0e9ff'],['Gece ipeği','#171022','#51345d','#a778b7']]");
 p('["E-spor","#39294f",[57,41,79]]]', '["E-spor","#39294f",[57,41,79]],["Ay muhafızı","#40355f",[64,53,95]],["Göksel zırh","#b6abd4",[182,171,212]],["Ay tutulması","#30264d",[48,38,77]]]');
 p('if(cuff||hem)shade*=.77;',`if(cuff||hem)shade*=.77;
 if(outerColor>=6){const edge=Math.abs(abs-.26)<.027||Math.abs(v-.74)<.022||cuff||hem;const plate=Math.abs(v-.32-.33*abs)<.024||Math.abs(v-.53+.22*abs)<.018; if(edge||plate){ink=outerColor===7?[236,217,161]:[187,159,233];shade=.98;} if(!rear&&!sleeve&&abs<.08&&Math.abs(v-.39)<.05){ink=[239,218,172];shade=1;}}`);
 p("['Kestane','#9c7154']]", "['Kestane','#9c7154'],['Yıldız','#b4a3d8']]");
 p('const colors=[[[222,214,216],[53,48,73],[156,105,77]],[[220,214,221],[57,48,86],[148,97,75]],[[161,145,132],[51,47,65],[115,75,54]]];', 'const colors=[[[222,214,216],[53,48,73],[156,105,77],[180,163,216]],[[220,214,221],[57,48,86],[148,97,75],[180,163,216]],[[161,145,132],[51,47,65],[115,75,54],[151,132,190]]];');
 });
 edit('golge',p=>{
 p("top:{tee:'Oversize", "top:{hunter:'Gölge Avcısı',armor:'Karanlık Zırh',mythic:'Karanlık Hükümdar',tee:'Oversize");
 p("bottom:{tech:'Techwear'", "bottom:{tactic:'Taktik Pantolon',mythic:'Hükümdar altı',tech:'Techwear'");
 p("shoe:{chunky:'Chunky", "shoe:{obsidian:'Obsidyen Botlar',mythic:'Hükümdar botu',chunky:'Chunky");
 p("switch(id){case 'tee':", "switch(id){case 'hunter':return tone(v,Math.abs(dx-.19)<.024||Math.abs(t-.52)<.012?[108,82,139]:[33,34,49]);case 'armor':return tone(v,Math.abs(t-.38-.22*dx)<.016||Math.abs(t-.54+.18*dx)<.014?[151,119,173]:[43,39,57]);case 'mythic':return tone(v,Math.abs(dx-.19)<.025||Math.abs(t-.38-.24*dx)<.018||Math.abs(t-.54+.20*dx)<.016?[211,102,151]:(!back&&dx<.045&&Math.abs(t-.46)<.032)?[248,172,190]:[30,23,44]);case 'tee':");
 p("switch(id){case 'tech':return tone(v,Math.abs(t-.69)", "switch(id){case 'tactic':return tone(v,Math.abs(t-.68)<.012||Math.abs(t-.76)<.009?[102,100,123]:[42,43,55]);case 'mythic':return tone(v,Math.abs(t-.69)<.012||Math.floor(u*18)%5===0?[133,67,111]:[32,27,46]);case 'tech':return tone(v,Math.abs(t-.69)");
 p("switch(id){case 'chunky':", "switch(id){case 'obsidian':return tone(v,t>.95||Math.abs(t-.91)<.009?[99,83,125]:[27,26,38]);case 'mythic':return tone(v,t>.95||Math.floor(u*20)%5===0?[154,76,117]:[29,23,40]);case 'chunky':");
 });
})();
