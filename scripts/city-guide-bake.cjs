// Offline capture using the original camera, lights, GLB and all nine poses.
const express=require('express'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const app=express(),lab='public/party-lab/';
 app.get('/party-lab/bake.html',(_,res)=>res.send(fs.readFileSync(lab+'city.html','utf8').match(/<script type="importmap">.*?<\/script>/)[0]+'<script>window.bakingGuide=true</script><script src="city-guide-model.js"></script>'));
 app.use('/vendor/three/0.170.0',express.static('node_modules/three'));
 app.use(express.static('public'));
 const server=app.listen(0,'127.0.0.1');
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CITY_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/party-lab/bake.html');
  const data=await page.evaluate(async()=>{
   const frames=[],orig=document.createElement.bind(document);
   document.createElement=(tag,...args)=>{const e=orig(tag,...args);if(tag==='canvas')frames.push(e);return e};
   if(!await CityGuideModel.prepare())throw Error(CityGuideModel.status().error);
   const atlas=orig('canvas');atlas.width=atlas.height=960;
   const poses=frames.filter(c=>c.width===320&&c.getContext('2d'));
   if(poses.length!==9)throw Error('Missing frames '+poses.length);
   poses.forEach((c,i)=>atlas.getContext('2d').drawImage(c,(i%3)*320,Math.floor(i/3)*320));
   return atlas.toDataURL().split(',')[1];
  });
  fs.writeFileSync(lab+'assets/npcs/city-guide/poses-v4.png',Buffer.from(data,'base64'));
 }finally{await browser?.close();server.close()}
})();
