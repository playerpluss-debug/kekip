'use strict';
(()=>{
 let doc=window.AVATAR_DOCS.gece;
 const patch=(a,b)=>{if(doc.split(a).length!==2)throw Error('Gece 5.6.2: uyumsuz çizim kaynağı: '+a.slice(0,60));doc=doc.replace(a,b);};
 patch('"Petrol","#327c7b",[50,124,123]]];','"Petrol","#327c7b",[50,124,123]],["Kömür","#292731",[41,39,49]],["Pudra","#dc87ae",[220,135,174]],["E-spor","#39294f",[57,41,79]]];');
 patch("modelOptions('topStyles',['Klasik','Varsity','Astral']", "modelOptions('topStyles',['Klasik','Varsity','Astral','Kalp','Yıldız']");
 // These patterns use the existing per-frame garment mask. No head/hand pixels are repainted.
 patch('if(k===1&&style===1){',`if(k===0&&(style===3||style===4)&&!rear){const cx=f>=32&&f<40?.50:.64,dx=(u-cx)/.17,dy=(v-.39)/.24;if(style===3){const x=dx*1.14,y=-dy*1.15;const z=x*x+y*y-1;if(z*z*z-x*x*y*y*y<0){ink=[232,93,150];opacity=.90;}}else{const a=Math.atan2(dy,dx)+Math.PI/2,r=Math.hypot(dx,dy),limit=.50+.35*Math.cos(5*a);if(r<limit){ink=[121,79,193];opacity=.90;}}}
if(k===1&&style===1){`);
 patch('if(cuff||hem)shade*=.77;',`if(cuff||hem)shade*=.77;
 if(outerColor===5&&!sleeve&&v>.18&&v<.67&&(Math.abs(abs-.30)<.032)){ink=[154,87,228];shade=.97;}
 if(outerStyle===1&&outerColor===3&&!rear&&!sleeve){const dx=(u-(front?.50:.72))/.16,dy=(v-.43)/.19;const skull=dx*dx+dy*dy<.66||Math.abs(dx)<.42&&dy>.35&&dy<.85;if(skull){ink=[211,207,222];shade=.96;if((Math.abs(dx-.32)<.18||Math.abs(dx+.32)<.18)&&Math.abs(dy)<.22||Math.abs(dx)<.12&&dy>.15&&dy<.40){ink=col;shade=.78;}}}`);
 window.AVATAR_DOCS.gece=doc;
})();
