'use strict';
// Run only after the Pages production deployment has succeeded.
// Usage: node scripts/import-cdn-manifest.cjs <downloaded-manifest.json> <pinned-pages-origin> <source-commit>
const fs=require('node:fs');
const path=require('node:path');
function convert(doc,origin,sourceCommit){
 if(!/^https:\/\/[a-f0-9]{8,64}\.kekip-assets\.pages\.dev$/.test(origin))throw Error('Use the immutable KEKIP deployment origin, not the production alias');
 if(!/^[a-f0-9]{40}$/.test(sourceCommit)||doc.version!==1||!doc.files||typeof doc.files!=='object')throw Error('Invalid snapshot');
 const files=Object.create(null);
 for(const [p,e] of Object.entries(doc.files)){
  if(!/^\/(?:images\/|party-lab\/|first-light\/|city-twilight\.webp$|kepi-mascot\.png$|futbol-kariyer\.webp$)/.test(p)||!/^\/[a-zA-Z0-9_./-]+$/.test(p)||p.split('/').some(x=>x==='..'||x==='.'))continue;
  if(!/\.(glb|webp|png|jpe?g|avif|gif)$/i.test(p))continue;
  if(!e||!/^[a-f0-9]{40}$/.test(e.git)||!/^[a-f0-9]{64}$/.test(e.sha256)||!Number.isSafeInteger(e.size)||e.size<=0||e.size>25*1024*1024||e.url!=='/media-v1/'+e.sha256+p)throw Error('Invalid entry: '+p);
  files[p]=[e.git,e.size,e.url];
 }
 if(!Object.keys(files).length)throw Error('Empty snapshot');
 return {origin,sourceCommit,files};
}
if(require.main===module){
 const [input,origin,sourceCommit]=process.argv.slice(2);
 const out=convert(JSON.parse(fs.readFileSync(input,'utf8')),origin,sourceCommit);
 fs.writeFileSync(path.resolve(__dirname,'../cdn-media-manifest.json'),JSON.stringify(out,null,1)+'\n');
 console.log('Prepared '+Object.keys(out.files).length+' versioned entries; runtime verifies local Git blob bytes before redirect.');
}
module.exports={convert};
