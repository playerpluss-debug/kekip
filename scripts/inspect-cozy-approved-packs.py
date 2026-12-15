#!/usr/bin/env python3
"""Inspect exact members of user-approved packs. No generated sounds, gameplay activation, or unrelated archive members."""
import hashlib, html, io, json, pathlib, re, subprocess, tempfile, urllib.parse, urllib.request, zipfile
from html.parser import HTMLParser
root=pathlib.Path.cwd()
out=root/'cdn-tree/public/party-lab/audio'
out.mkdir(parents=True,exist_ok=True)
specs=json.loads((root/'docs/cozy-approved-pack-specs.json').read_text())
class Links(HTMLParser):
    def __init__(self):super().__init__();self.hrefs=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a' and dict(attrs).get('href'):self.hrefs.append(dict(attrs)['href'])
def read(url,cap):
    p=urllib.parse.urlparse(url)
    assert p.scheme=='https' and p.hostname in {'opengameart.org','www.opengameart.org'} and not p.username and not p.password
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'KEKIP approved pack review'}),timeout=25) as r:
        assert urllib.parse.urlparse(r.geturl()).hostname in {'opengameart.org','www.opengameart.org'}
        b=r.read(cap+1);assert 0<len(b)<=cap;return b
receipt=root/'cdn-tree/docs/cozy-approved-pack-members-v2.json'
previous=json.loads(receipt.read_text()) if receipt.exists() else {'records':[],'packs':[]}
records=[];summary=[]
for rec in previous['records']:
    target=out/pathlib.PurePosixPath(rec['logicalPath']).name
    if target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest()==rec['sha256']:records.append(rec)
known={x['id'] for x in records}

for spec in specs:
    if spec['id']=='U108' and sum(x['pack']=='U108' for x in records)==9:
        summary.append(dict(pack='U108',status='inspected',matchingMembers=9,reused=True));continue
    try:
        page=read(spec['source'],4*1024*1024).decode('utf-8','replace')
        assert 'creativecommons.org/publicdomain/zero/1.0' in page,'CC0 not confirmed'
        parser=Links();parser.feed(page)
        links=sorted({urllib.parse.urljoin(spec['source'],html.unescape(x)) for x in parser.hrefs})
        members=[]
        if spec['archive']:
            matches=[u for u in links if urllib.parse.unquote(urllib.parse.urlparse(u).path).rsplit('/',1)[-1].casefold()==spec['archive'].casefold()]
            if not matches:
                expected=pathlib.PurePosixPath(spec['archive'])
                matches=[u for u in links if re.fullmatch(re.escape(expected.stem)+r'(?:_[0-9]+)?'+re.escape(expected.suffix),urllib.parse.unquote(urllib.parse.urlparse(u).path).rsplit('/',1)[-1],re.I)]
            assert len(matches)==1,'archive missing or ambiguous: '+str([u for u in links if urllib.parse.urlparse(u).path.lower().endswith('.zip')])[:300]
            z=zipfile.ZipFile(io.BytesIO(read(matches[0],25*1024*1024)))
            assert len(z.infolist())<=600 and sum(i.file_size for i in z.infolist())<=100*1024*1024
            for i in z.infolist():
                name=pathlib.PurePosixPath(i.filename).name
                if not i.is_dir() and pathlib.PurePosixPath(name).suffix.lower() in ('.ogg','.wav','.mp3','.flac') and re.search(spec['match'],name,re.I):
                    members.append((name,i.filename,z.read(i),matches[0]))
        else:
            for u in links:
                name=urllib.parse.unquote(urllib.parse.urlparse(u).path).rsplit('/',1)[-1]
                if pathlib.PurePosixPath(name).suffix.lower() in ('.ogg','.wav','.mp3','.flac') and re.search(spec['match'],name,re.I):
                    members.append((name,name,read(u,4*1024*1024),u))
        assert members,'No relevant exact members'
        for name,member,data,url in members[:spec['limit']]:
            try:
                stem=re.sub('[^a-z0-9]+','-',pathlib.PurePosixPath(name).stem.lower()).strip('-')
                ident=spec['id'].lower()+'-'+stem
                target=out/('cozy-pack-'+ident+'.wav')
                if ident in known:continue
                with tempfile.TemporaryDirectory() as tmp:
                    src=pathlib.Path(tmp)/('input'+pathlib.PurePosixPath(name).suffix);src.write_bytes(data)
                    dst=pathlib.Path(tmp)/target.name
                    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(src),'-map','0:a:0','-vn','-map_metadata','-1','-c:a','pcm_s16le',str(dst)],check=True,timeout=30)
                    p=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(dst)],timeout=15))
                    duration=float(p['format']['duration']);assert .02<=duration<=10,'long/non-effect'
                    b=dst.read_bytes()
                    if target.exists():assert target.read_bytes()==b,'filename collision'
                    else:target.write_bytes(b)
                    records.append(dict(pack=spec['id'],id=ident,member=member,author=spec['author'],license='CC0',source=spec['source'],download=url,sourceSha256=hashlib.sha256(data).hexdigest(),sha256=hashlib.sha256(b).hexdigest(),duration=duration,size=len(b),logicalPath='/party-lab/audio/'+target.name,status='pack-approved-analysis-only'))
                known.add(ident)
                print(ident,'prepared',duration,flush=True)
            except Exception as e:print(spec['id'],name,'held',str(e)[:120],flush=True)
        summary.append(dict(pack=spec['id'],status='inspected',matchingMembers=len(members)))
    except Exception as e:summary.append(dict(pack=spec['id'],status='held',reason=str(e)[:200]));print(spec['id'],'held',e,flush=True)
receipt=root/'cdn-tree/docs/cozy-approved-pack-members-v2.json'
receipt.write_text(json.dumps(dict(version=1,gameplayEnabled=False,packs=summary,records=records),ensure_ascii=False,indent=2)+'\n')
