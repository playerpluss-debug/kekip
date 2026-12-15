'use strict';
// Static media-only Cloudflare Pages build. Never publish application pages,
// JavaScript, backend source, config, account data or fallback JSON.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'public');
const output = path.join(root, 'cdn-dist');
const allowedDirs = new Set(['avatar-life','images','part-1','part-2','part-3','part-4','party-lab','audio','sounds','music']);
const rootFiles = new Set(['futbol-kariyer.webp','kepi-mascot.png']);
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
if (count+versionCount+4 > 20000) throw new Error('Too many assets for Pages Free');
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
