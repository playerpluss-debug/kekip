const cityModelVersions=Object.freeze({
 '/party-lab/gece/Gece_Natural_50.glb':'3a8548757934ce78955b34e9c7530d06914476ebd8a755bec3f4c713b6863b47',
 '/party-lab/gece/Gece_V73_Uzak.glb':'e21343f17eb8bcb123865b5eccc11c41520ef3b9cadd27b77304516460c703d2',
 '/party-lab/Golge_GUNCEL_ORTAK_CORE.glb':'3f02a7fcb9024341d09e7138395e0063e21885c9b34103c16607006378a103a8',
 '/party-lab/gece/Gece_FaceCore_332.glb':'ba8512dd7c80637fd016e0f841c93044cc4d880554e6a73b27d90b4e4ec43dcf'
});
const path=require('node:path'),fs=require('node:fs');
const cache=path.join(__dirname,'node_modules','.cache','city-models-v4');
const fileFor=hash=>path.join(cache,hash+'.gz');
function serve(req,res,next){
 if(!['GET','HEAD'].includes(req.method)||!Object.hasOwn(cityModelVersions,req.path))return next();
 const hash=cityModelVersions[req.path];
 res.vary('Accept-Encoding');
 if(req.query.asset===hash)res.set('Cache-Control','public, max-age=604800, immutable');
 if(req.headers.range||!req.headers['accept-encoding']||req.acceptsEncodings('gzip','identity')!=='gzip')return next();
 const file=fileFor(hash);
 fs.stat(file,(error,stat)=>{
  if(error||!stat.isFile())return next();
  res.set({'Content-Encoding':'gzip','Content-Type':'model/gltf-binary','ETag':'W/"'+hash+'-gz4"'});
  res.sendFile(file,{dotfiles:'allow',acceptRanges:false,lastModified:false},err=>{
   if(!err)return;
   if(res.headersSent)return next(err);
   for(const key of ['Content-Encoding','Content-Type','ETag','Content-Length'])res.removeHeader(key);
   next();
  });
 });
}
module.exports={serve,cityModelVersions,fileFor};
if(require.main===module){
 const {createHash}=require('node:crypto'),z=require('node:zlib');
 fs.mkdirSync(cache,{recursive:true});
 for(const [url,hash] of Object.entries(cityModelVersions)){
  const raw=fs.readFileSync(path.join(__dirname,'public',url));
  if(createHash('sha256').update(raw).digest('hex')!==hash)throw Error('Update city asset digest for '+url);
  const gz=z.gzipSync(raw,{level:6}),file=fileFor(hash);
  fs.writeFileSync(file+'.tmp',gz);fs.renameSync(file+'.tmp',file);
  const g=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
  const parts=g.meshes.flatMap(m=>m.primitives),count=i=>g.accessors[i].count;
  const sum=(rows,fn)=>rows.reduce((s,x)=>s+fn(x),0),clips=g.animations||[];
  console.log(JSON.stringify({url,bytes:raw.length,gzip:gz.length,bin:g.buffers[0].byteLength,meshes:g.meshes.length,
   vertices:sum(parts,p=>count(p.attributes.POSITION)),triangles:sum(parts,p=>count(p.indices??p.attributes.POSITION))/3,
   targets:sum(parts,p=>p.targets?.length||0),materials:g.materials.length,skins:g.skins?.length||0,
   joints:new Set(g.skins?.flatMap(s=>s.joints)).size,clips:clips.length,keys:sum(clips,a=>sum(a.samplers,s=>count(s.input)))}));
 }
}
