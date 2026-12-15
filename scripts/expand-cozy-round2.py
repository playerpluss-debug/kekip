#!/usr/bin/env python3
"""Expand second-round source cards into exact licensed audition recordings; never touch gameplay."""
import hashlib, html, io, json, pathlib, re, subprocess, tempfile, urllib.parse, urllib.request, zipfile, concurrent.futures, shutil
assert shutil.which('ffmpeg') and shutil.which('ffprobe'), 'Required audio tools missing'
from html.parser import HTMLParser
root=pathlib.Path.cwd()
cdn=root/'cdn-tree'
out=cdn/'public/party-lab/audio'
out.mkdir(parents=True,exist_ok=True)
cat=json.loads((root/'docs/cozy-audio-catalog-v2.json').read_text())
old=json.loads((cdn/'docs/cozy-audio-preview-v2.json').read_text())
packs=json.loads((cdn/'docs/cozy-approved-pack-members-v2.json').read_text())
excluded={x.get('sourceSha256') for x in old['records']+packs['records']}
seen=set(excluded)
extensions={'.mp3','.ogg','.wav','.flac','.m4a'}
hosts={'opengameart.org','www.opengameart.org'}
def read(url,limit):
    p=urllib.parse.urlparse(url)
    assert p.scheme=='https' and p.hostname in hosts and not p.username and not p.password
    req=urllib.request.Request(url,headers={'User-Agent':'KEKIP Cozy asset audition'})
    with urllib.request.urlopen(req,timeout=30) as res:
        assert urllib.parse.urlparse(res.geturl()).hostname in hosts
        data=res.read(limit+1);assert 0<len(data)<=limit,'download size'
        return data
class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a' and dict(attrs).get('href'):self.links.append(dict(attrs)['href'])
def basename(url):return urllib.parse.unquote(urllib.parse.urlparse(url).path).rsplit('/',1)[-1]
def stem(name):return re.sub(r'[^a-z0-9]+','-',pathlib.PurePosixPath(name).stem.lower()).strip('-')
def priority(name):
    ext=pathlib.PurePosixPath(name).suffix.lower()
    return {'.ogg':0,'.wav':1,'.flac':2,'.mp3':3,'.m4a':4}.get(ext,9)
def get_members(row):
    page=read(row['source'],4*1024*1024).decode('utf-8','replace')
    parser=Links();parser.feed(page)
    required='creativecommons.org/publicdomain/zero/1.0' if row['license']=='CC0' else 'creativecommons.org/licenses/by/4.0'
    assert any(required in u for u in parser.links),'license not confirmed'
    links=sorted({urllib.parse.urljoin(row['source'],html.unescape(x)) for x in parser.links})
    links=[u for u in links if urllib.parse.urlparse(u).hostname in hosts and '/sites/default/files/' in urllib.parse.urlparse(u).path]
    # Find author's profile in the source's author field, not commenter names.
    author_match=re.search(r'Author:\s*(?:</?[^>]+>\s*)*<a[^>]*href=["\'][^"\']*/users/[^"\']+["\'][^>]*>(.*?)</a>',page,re.I|re.S)
    author=html.unescape(re.sub('<[^>]+>','',author_match.group(1))).strip() if author_match else row['author']
    if author in ('Kaynak üreticisi','Kaynakta belirtilen üretici'):author='OpenGameArt source author (see source page)'
    files=[]
    for u in links:
        name=basename(u);ext=pathlib.PurePosixPath(name).suffix.lower()
        if ext in extensions:files.append((name,u,None,None))
    # ZIP archives only when there are no individual recordings, to avoid duplicate encodes.
    if not files:
        zips=[u for u in links if pathlib.PurePosixPath(basename(u)).suffix.lower()=='.zip']
        assert 0<len(zips)<=4,'no usable source files'
        for u in zips:
            z=zipfile.ZipFile(io.BytesIO(read(u,95*1024*1024)))
            assert len(z.infolist())<=600 and sum(i.file_size for i in z.infolist())<=250*1024*1024,'archive limit'
            for i in z.infolist():
                name=pathlib.PurePosixPath(i.filename).name
                if not i.is_dir() and pathlib.PurePosixPath(name).suffix.lower() in extensions and i.file_size<=50*1024*1024:
                    files.append((name,u,i.filename,z.read(i)))
    # One format per member; exclude irrelevant tool/harvest/combat sounds.
    if row['id']=='A203':
        files=[f for f in files if re.search(r'fish|cast|bite|reel|door|drink|sleep|buy|sell|shop|cook|craft|item|dialog|new.?day|error|success|bell|water|jump|land',f[0],re.I) and not re.search(r'harvest|attack|weapon|monster',f[0],re.I)]
    unique={}
    for f in sorted(files,key=lambda f:(priority(f[0]),f[0].lower())):
        k=re.sub(r'-(?:[0-9]+)?$','',stem(f[0])) if False else stem(f[0])
        unique.setdefault(k,f)
    caps={'M206':3,'M207':8,'M208':1,'M209':2,'M210':2,'H204':3,'D201':6,'A203':20,'U203':6,'U204':4}
    selected=list(unique.values())[:caps[row['id']]]
    print(row['id'],'source-listed candidates:',[x[0] for x in selected],flush=True)
    return author,selected
def prepare(row):
    records=[];errors=[]
    try:author,files=get_members(row)
    except Exception as e:return {'id':row['id'],'status':'held','reason':str(e)[:300],'records':[]}
    for name,url,member,raw in files:
        try:
            if raw is None:raw=read(url,50*1024*1024)
            sourcehash=hashlib.sha256(raw).hexdigest()
            if sourcehash in excluded:continue
            ident=row['id']+'-'+stem(name)
            ext='.ogg' if ident.startswith('M') else '.wav'
            target=out/('cozy-round2-'+ident.lower()+ext)
            with tempfile.TemporaryDirectory() as tmp:
                src=pathlib.Path(tmp)/('input'+pathlib.PurePosixPath(name).suffix);src.write_bytes(raw)
                dst=pathlib.Path(tmp)/target.name
                codec=['-c:a','libvorbis','-q:a','5'] if ext=='.ogg' else ['-c:a','pcm_s16le']
                subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(src),'-map','0:a:0','-vn','-map_metadata','-1',*codec,str(dst)],check=True,timeout=60)
                p=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type:format=duration','-of','json',str(dst)],timeout=15))
                duration=float(p['format']['duration']);assert len(p['streams'])==1 and p['streams'][0]['codec_type']=='audio'
                assert .025<=duration<=(900 if ext=='.ogg' else 25),'duration outside audition range'
                data=dst.read_bytes();assert 0<len(data)<=25*1024*1024
                if target.exists():assert target.read_bytes()==data,'existing file conflict'
                else:target.write_bytes(data)
            records.append(dict(id=ident,parent=row['id'],category=row['category'],name=row['name']+' — '+name,author=author,license=row['license'],source=row['source'],download=url,archiveMember=member,sourceSha256=sourcehash,sha256=hashlib.sha256(data).hexdigest(),size=len(data),duration=duration,logicalPath='/party-lab/audio/'+target.name,description=row['description'],status='preview-only'))
            print(ident,'prepared',duration,flush=True)
        except Exception as e:
            reason=str(e)[:300] or repr(e)
            errors.append({'file':name,'reason':reason})
            print(row['id'],name,'held:',reason,flush=True)
    return {'id':row['id'],'status':'prepared' if records else 'held','records':records,'errors':errors}
pending=[x for x in cat['catalog'] if not x.get('audio') and x['id'] not in cat['lockedRound1']]
assert len(pending)==10
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:results=list(pool.map(prepare,pending))
records=[];duplicates=[]
for result in results:
    for rec in result.pop('records'):
        if rec['sourceSha256'] in seen:duplicates.append(rec['id']);continue
        seen.add(rec['sourceSha256']);records.append(rec)
    result['count']=sum(r['parent']==result['id'] for r in records)
    print(result['id'],result['status'],result['count'],result.get('reason',''),json.dumps(result.get('errors',[]),ensure_ascii=False),flush=True)
receipt=cdn/'docs/cozy-round2-source-expansion.json'
receipt.write_text(json.dumps({'version':1,'status':'audition-only','gameplayEnabled':False,'parents':results,'records':records,'duplicates':duplicates},ensure_ascii=False,indent=2)+'\n')
print('Expanded recordings',len(records),flush=True)
if not records:print('No newly validated recordings; report retained for diagnosis',flush=True)
