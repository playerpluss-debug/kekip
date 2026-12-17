'use strict';
// Static media-only Cloudflare Pages build. Never publish application pages,
// JavaScript, backend source, config, account data or fallback JSON.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'public');
const output = path.join(root, 'cdn-dist');
const allowedDirs = new Set(['avatar-life','images','part-1','part-2','part-3','part-4','party-lab','audio','sounds','music','first-light']);
const rootFiles = new Set(['futbol-kariyer.webp','kepi-mascot.png','city-twilight.webp']);
const allowedExtensions = new Set(['.glb','.gltf','.bin','.webp','.png','.jpg','.jpeg','.avif','.gif','.ogg','.mp3','.wav','.m4a','.opus','.webm','.mp4','.ktx2','.basis','.woff','.woff2']);
const maxBytes = 25 * 1024 * 1024;
let count = 0, bytes = 0;
const versions = Object.create(null);
let versionCount = 0;
const versionable = new Set(['.glb','.webp','.png','.jpg','.jpeg','.avif','.gif','.ogg','.mp3','.wav','.m4a','.opus','.webm','.mp4','.ktx2','.basis','.woff','.woff2']);
fs.rmSync(output, {recursive:true,force:true});
fs.mkdirSync(output,{recursive:true});
function visit(dir) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir,entry.name);
    const rel = path.relative(source,full);
    const first = rel.split(path.sep)[0];
    if (!allowedDirs.has(first) && !rootFiles.has(rel)) continue;
    if (entry.isDirectory()) { visit(full); continue; }
    if (!entry.isFile() || !allowedExtensions.has(path.extname(entry.name).toLowerCase())) continue;
    const size = fs.statSync(full).size;
    if (size > maxBytes) throw new Error('Cloudflare 25 MiB limit exceeded: '+rel);
    const dest = path.join(output,rel);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.copyFileSync(full,dest);
    count++; bytes+=size;
    // Keep the original layout for relative glTF dependencies and legacy URLs.
    // Independent files get a content-addressed alias; mutable paths never receive immutable caching.
    if (versionable.has(path.extname(entry.name).toLowerCase()) && /^[a-zA-Z0-9_./-]+$/.test(rel)) {
      const data = fs.readFileSync(full);
      const hash = crypto.createHash('sha256').update(data).digest('hex');
      const git = crypto.createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
      const url = '/media-v1/'+hash+'/'+rel.split(path.sep).join('/');
      const alias = path.join(output,url.slice(1));
      fs.mkdirSync(path.dirname(alias),{recursive:true});
      fs.copyFileSync(full,alias);
      versions['/'+rel.split(path.sep).join('/')]={url,sha256:hash,git,size};
      versionCount++;
    }
  }
}
visit(source);
if (!count) throw new Error('No public media assets found');
if (count+versionCount+5 > 20000) throw new Error('Too many assets for Pages Free');
fs.writeFileSync(path.join(output,'_headers'),[
  '/*',
  '  Access-Control-Allow-Origin: *',
  '  X-Content-Type-Options: nosniff',
  '  X-Robots-Tag: noindex',
  '',
  '/media-v1/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
  '/media-manifest.json',
  '  Cache-Control: no-cache',
  ''
].join('\n'));
fs.writeFileSync(path.join(output,'media-manifest.json'),JSON.stringify({version:1,files:versions}));
fs.writeFileSync(path.join(output,'index.html'),'<!doctype html><meta charset="utf-8"><title>KEKIP media</title><p>KEKIP static media service</p>');
fs.writeFileSync(path.join(output,'404.html'),'<!doctype html><meta charset="utf-8"><title>Not found</title><p>Asset not found</p>');
console.log('KEKIP media: '+count+' original files, '+versionCount+' immutable aliases, '+(bytes/1048576).toFixed(2)+' MiB source media');

// Browser-only diagnostics for the previous pinned release; no Render traffic.
fs.writeFileSync(path.join(output,'cdn-check.html'),"<!doctype html><html lang=\"tr\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>KEKIP CDN Testi</title><style>body{font:16px system-ui;background:#171321;color:#f5edff;max-width:650px;margin:60px auto;padding:24px}h1{color:#c4a5ff}p{line-height:1.6}li{margin:12px 0}button{background:#8053c8;color:white;border:0;border-radius:9px;padding:12px 20px;cursor:pointer}#summary{font-weight:bold}</style><h1>KEKIP CDN testi</h1><p>Bu test yalnızca Cloudflare üzerinden çalışır. Render'a istek göndermez. Bir küçük görsel indirilir; büyük model için yalnızca HTTP başlığı kontrol edilir.</p><button id=\"run\">Testi başlat</button><ul id=\"results\"></ul><p id=\"summary\"></p><script>\nconst origin='https://5c08d287.kekip-assets.pages.dev';\nconst imageHash='d28d1313b902de75d0030acd0ba1715763a6d815a854148c6847211eb174838a';\nconst imageURL=origin+'/media-v1/'+imageHash+'/images/avatar-wings/wing_frost.webp';\nconst modelURL=origin+'/media-v1/3f02a7fcb9024341d09e7138395e0063e21885c9b34103c16607006378a103a8/party-lab/Golge_GUNCEL_ORTAK_CORE.glb';\nconst run=document.getElementById('run'),results=document.getElementById('results'),summary=document.getElementById('summary');\nrun.onclick=async()=>{\n run.disabled=true;results.replaceChildren();summary.textContent='Test çalışıyor';let ok=0,total=0;\n async function check(name,fn){total++;const li=document.createElement('li');li.textContent=name+': kontrol ediliyor';results.append(li);try{await fn();ok++;li.textContent=name+': BAŞARILI';li.style.color='#9de5b2';}catch(e){li.textContent=name+': BAŞARISIZ — '+e.message;li.style.color='#ffadaf';}}\n let response,bytes;\n await check('CDN ve çapraz kaynak erişimi',async()=>{response=await fetch(imageURL,{mode:'cors',credentials:'omit'});if(!response.ok)throw Error('HTTP '+response.status);bytes=await response.arrayBuffer();if(bytes.byteLength!==33986)throw Error('Dosya boyutu eşleşmedi');});\n await check('SHA-256 dosya bütünlüğü',async()=>{if(!bytes)throw Error('Görsel alınamadı');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==imageHash)throw Error('Dosya parmak izi eşleşmedi');});\n await check('Bir yıllık önbellek başlığı',async()=>{const header=response?.headers.get('cache-control')||'';if(!/max-age=31536000/i.test(header)||!/immutable/i.test(header))throw Error(header||'Başlık yok');});\n await check('Canvas çizimi ve piksel erişimi',async()=>{const img=new Image();img.crossOrigin='anonymous';img.src=imageURL;await img.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,1,1);ctx.getImageData(0,0,1,1);});\n await check('Gölge GLB model başlığı',async()=>{const r=await fetch(modelURL,{method:'HEAD',mode:'cors',credentials:'omit'});if(!r.ok)throw Error('HTTP '+r.status);const size=r.headers.get('content-length');if(size&&Number(size)!==19260448)throw Error('Model boyutu eşleşmedi');});\n summary.textContent=ok+' / '+total+' kontrol başarılı. Bu test canlı oyun entegrasyonunu doğrulamaz.';run.disabled=false;\n};\n</script></html>");
