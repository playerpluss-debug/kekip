// Read-only inventory: never infer that a dynamic asset is safe to delete
// solely from the absence of its literal basename in source code.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,statSync} from 'node:fs';
import {basename,dirname,extname} from 'node:path';
import {createHash} from 'node:crypto';
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean);
const city=files.filter(p=>p.startsWith('public/party-lab/'));
const assets=city.filter(p=>/\.(?:webp|png|jpe?g|svg|glb|gltf|fbx|zip)$/i.test(p));
const sourceFiles=files.filter(p=>/\.(?:html?|m?js|cjs|json|css|ya?ml|md|ts|txt)$/i.test(p)&&!p.endsWith('package-lock.json'));
const text=sourceFiles.map(p=>({p,content:readFileSync(p,'utf8')}));
const groups=new Map();
for(const p of files.filter(p=>p.startsWith('public/')&&/\.(?:webp|png|jpe?g|svg|glb|gltf|fbx|zip|js)$/i.test(p))){
 const bytes=readFileSync(p);if(bytes.length<1000)continue;
 const hash=createHash('sha256').update(bytes).digest('hex');
 const group=groups.get(hash)||[];group.push({path:p,bytes:bytes.length});groups.set(hash,group);
}
const duplicates=[...groups.values()].filter(g=>g.length>1&&g.some(a=>a.path.startsWith('public/party-lab/')));
const report=assets.map(p=>{
 const name=basename(p),encoded=encodeURIComponent(name),partial=name.replace(/\s/g,'%20'),rel=p.slice('public/party-lab/'.length);
 const references=text.filter(t=>t.p!==p&&(t.content.includes(name)||t.content.includes(encoded)||t.content.includes(partial)||t.content.includes(rel))).map(t=>t.p);
 return {path:p,bytes:statSync(p).size,references};
});
const unverified=report.filter(x=>!x.references.length).sort((a,b)=>b.bytes-a.bytes);
const legacyCandidates=unverified.filter(x=>/\b(?:old|legacy|backup|draft|test|preview)\b|\(\d+\)|-v[12]\./i.test(x.path));
const result={trackedFiles:files.length,cityFiles:city.length,cityBytes:city.reduce((sum,p)=>sum+statSync(p).size,0),assetFiles:assets.length,duplicateGroups:duplicates,unverifiedLiteralReferences:unverified,legacyReviewCandidates:legacyCandidates,warning:'Literal-reference absence is not proof of disuse. Review dynamic filename generators, manifests, account cosmetics, tests and other game routes before deleting.'};
mkdirSync('city-cleanup-qa',{recursive:true});writeFileSync('city-cleanup-qa/asset-inventory.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({cityFiles:result.cityFiles,cityBytes:result.cityBytes,assets:assets.length,duplicateGroups:duplicates.length,unverifiedLiteralReferences:unverified.length,legacyReviewCandidates:legacyCandidates.slice(0,20)},null,2));
