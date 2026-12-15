#!/usr/bin/env python3
"""Download source-listed cozy audio candidates for audition only, not for runtime approval."""
import concurrent.futures, hashlib, html, json, pathlib, re, subprocess, tempfile, urllib.parse, urllib.request
from html.parser import HTMLParser
ROOT=pathlib.Path.cwd()
OUT=ROOT/'cdn-tree/public/party-lab/audio'
OUT.mkdir(parents=True,exist_ok=True)
CAT=json.loads((ROOT/'docs/cozy-audio-catalog-v2.json').read_text())
assert CAT['version']==2 and CAT['status']=='pending'
HOSTS={'opengameart.org','www.opengameart.org'}
def read(url,limit):
    p=urllib.parse.urlparse(url)
    assert p.scheme=='https' and p.hostname in HOSTS and not p.username and not p.password
    req=urllib.request.Request(url,headers={'User-Agent':'KEKIP audio audition/2.0'})
    with urllib.request.urlopen(req,timeout=25) as response:
        final=urllib.parse.urlparse(response.geturl())
        assert final.scheme=='https' and final.hostname in HOSTS
        data=response.read(limit+1)
        assert 0<len(data)<=limit,'invalid download size'
        return data
class Links(HTMLParser):
    def __init__(self):super().__init__();self.hrefs=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a' and dict(attrs).get('href'):self.hrefs.append(dict(attrs)['href'])
def norm(url):
    p=urllib.parse.urlparse(url);return (p.hostname,urllib.parse.unquote(p.path))
pages={}
receipt=ROOT/'cdn-tree/docs/cozy-audio-preview-v2.json'
previous=json.loads(receipt.read_text()) if receipt.exists() else {'records':[]}
verified={}
for rec in previous['records']:
    if rec.get('status')!='preview-only':continue
    target=OUT/pathlib.PurePosixPath(rec['logicalPath']).name
    if target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest()==rec['sha256']:verified[rec['id']]=rec
pending=[row for row in CAT['catalog'] if row['audio'] and row['id'] in {'B301','B302','B303','B304'} and row['id'] not in verified]

for row in pending:
    if row['source'] in pages:continue
    try:
        raw=read(row['source'],4*1024*1024).decode('utf-8','replace')
        required={'CC0':'creativecommons.org/publicdomain/zero/1.0','CC BY 3.0':'creativecommons.org/licenses/by/3.0'}[row['license']]
        assert required in raw,'Declared license not confirmed'
        p=Links();p.feed(raw)
        pages[row['source']]={norm(urllib.parse.urljoin(row['source'],html.unescape(x))) for x in p.hrefs}
    except Exception as e:pages[row['source']]=str(e)[:200]
def stage(row):
    rec={k:row[k] for k in ['id','name','author','license','source','audio']}
    rec['status']='held'
    if row.get('attribution'):rec['attribution']=row['attribution'];rec['licenseUrl']=row['licenseUrl']
    try:
        assert re.fullmatch(r'[MHABDU][1-9][0-9]{2}',row['id']) and row['license'] in {'CC0','CC BY 3.0'}
        links=pages[row['source']]
        assert isinstance(links,set),links
        # Match the source-listed filename, allowing Drupal's numeric collision suffix.
        # Never guess an unlisted URL or silently choose from multiple matches.
        requested=pathlib.PurePosixPath(urllib.parse.unquote(urllib.parse.urlparse(row['audio']).path))
        selected=row['audio']
        if norm(selected) not in links:
            options=sorted((host,path) for host,path in links if host in HOSTS and '/sites/default/files/' in path and re.fullmatch(re.escape(requested.stem)+r'(?:_[0-9]+)?'+re.escape(requested.suffix),pathlib.PurePosixPath(path).name,re.I))
            assert len(options)==1,'Source filename absent or ambiguous; listed media: '+repr(sorted(path for host,path in links if pathlib.PurePosixPath(path).suffix.lower() in ('.ogg','.wav','.mp3','.flac')))[:350]
            host,path=options[0]
            selected=urllib.parse.urlunsplit(('https',host,urllib.parse.quote(path,safe='/'),'', ''))
        rec['audio']=selected
        raw=read(selected,80*1024*1024)
        ext='.ogg' if row['id'].startswith('M') else '.wav'
        target=OUT/('cozy-v2-'+row['id'].lower()+ext)
        with tempfile.TemporaryDirectory() as tmp:
            src=pathlib.Path(tmp)/('input'+pathlib.PurePosixPath(urllib.parse.urlparse(selected).path).suffix)
            src.write_bytes(raw)
            output=pathlib.Path(tmp)/target.name
            codec=['-c:a','libvorbis','-q:a','5'] if ext=='.ogg' else ['-c:a','pcm_s16le']
            subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(src),'-map','0:a:0','-vn','-map_metadata','-1',*codec,str(output)],check=True,timeout=60)
            probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name:format=duration','-of','json',str(output)],timeout=15))
            assert len(probe['streams'])==1 and probe['streams'][0]['codec_type']=='audio'
            duration=float(probe['format']['duration']);assert .01<=duration<=1800
            data=output.read_bytes();assert 0<len(data)<=25*1024*1024
            if target.exists():assert target.read_bytes()==data,'existing candidate conflict'
            else:target.write_bytes(data)
            rec.update(status='preview-only',sourceSha256=hashlib.sha256(raw).hexdigest(),sha256=hashlib.sha256(data).hexdigest(),size=len(data),duration=duration,logicalPath='/party-lab/audio/'+target.name)
    except Exception as e:rec['reason']=str(e)[:250]
    print(rec['id'],rec['status'],rec.get('reason',''),rec.get('audio',''),flush=True)
    return rec
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    records=list(verified.values())+list(pool.map(stage,pending))
receipt=ROOT/'cdn-tree/docs/cozy-audio-preview-v2.json'
receipt.parent.mkdir(parents=True,exist_ok=True)
receipt.write_text(json.dumps({'version':2,'library':'cozy-v2','gameplayApproved':False,'records':records},indent=2,ensure_ascii=False)+'\n')
print('Validated preview files:',sum(x['status']=='preview-only' for x in records),'/',len(records),flush=True)
assert any(x['status']=='preview-only' for x in records),'No validated candidate'
