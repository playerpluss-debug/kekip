/* 19.2.3 — isolated vegetation catalog; no city placement or new art activation. */
(function(root){'use strict';
const sizes=Object.freeze({small:Object.freeze({label:'Küçük',scale:.70,foot:.55}),medium:Object.freeze({label:'Orta',scale:1,foot:.80}),large:Object.freeze({label:'Büyük',scale:1.32,foot:1.08}),landmark:Object.freeze({label:'Anıt',scale:1.65,foot:1.32})});
const species=Object.freeze([["tree-green","Geniş yapraklı yeşil",142,1.6,3,"tree-green",1],["tree-cherry","Kiraz çiçeği",142,1.6,12,"tree-cherry",1],["tree-wisteria","Mor salkım",142,1.6,12,"tree-wisteria",1],["tree-gold","Altın yapraklı",142,1.6,3,"tree-gold",1],["tree-maple","Akçaağaç",142,1.6,3,"tree-maple",1],["tree-pine","Çam",90,2,3,"tree-pine",0.9],["tree-birch","Huş",110,1.85,3,null,0.85],["tree-willow","Söğüt",160,1.45,6,null,1.2],["tree-palm","Palmiye",105,2.1,3,null,0.85],["tree-purple","Mor çiçekli",142,1.6,3,null,1],["tree-flower-white","Beyaz çiçekli",142,1.6,3,null,1],["tree-flower-pink","Pembe çiçekli",132,1.6,3,null,0.95]].map(([id,name,width,ratio,groundDepth,legacy,footScale])=>Object.freeze({id,name,width,ratio,groundDepth,legacy,footScale,artStatus:'pending-production-art'})));
function profile(id,size='medium'){
 const p=species.find(p=>p.id===id);
 if(!p||!Object.prototype.hasOwnProperty.call(sizes,size))return null;
 const s=sizes[size],width=p.width*s.scale,estimatedHeight=width*p.ratio,groundDepth=p.groundDepth*s.scale;
 return Object.freeze({id:p.id,size,width,estimatedHeight,groundDepth,anchorX:.5,anchorY:Math.max(.5,Math.min(.98,1-groundDepth/estimatedHeight)),footprint:s.foot*p.footScale,scale:s.scale,legacySrc:p.legacy?'city-art/nature/'+p.legacy+'.webp':null,artStatus:p.artStatus});
}
const api=Object.freeze({version:'19.2.3',sizes,species,profile});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityVegetationCatalog=api;
})(globalThis);