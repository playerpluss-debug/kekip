import hashlib, html, json, pathlib, subprocess, tempfile, urllib.parse, urllib.request
from html.parser import HTMLParser
root=pathlib.Path.cwd(); cdn=root/'cdn-tree'; out=cdn/'public/party-lab/audio';out.mkdir(parents=True,exist_ok=True)
spec=json.loads((root/'docs/cozy-audio-round3-sources.json').read_text())
hosts={'opengameart.org','www.opengameart.org'}
class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a' and dict(attrs).get('href'):self.links.append(dict(attrs)['href'])
def get(url,limit):
    p=urllib.parse.urlparse(url);assert p.scheme=='https' and p.hostname in hosts and not p.username and not p.password
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'KEKIP licensed audition'}),timeout=30) as r:
        assert urllib.parse.urlparse(r.geturl()).hostname in hosts
        b=r.read(limit+1);assert 0<len(b)<=limit;return b
records=[]
for row in spec['openCandidates']:
    rec=dict(row,status='held')
    try:
        page=get(row['source'],4*1024*1024).decode('utf-8','replace');assert 'creativecommons.org/publicdomain/zero/1.0' in page
        p=Links();p.feed(page);urls=sorted({urllib.parse.urljoin(row['source'],html.unescape(x)) for x in p.links})
        matches=[u for u in urls if urllib.parse.urlparse(u).hostname in hosts and '/sites/default/files/' in urllib.parse.urlparse(u).path and pathlib.PurePosixPath(urllib.parse.unquote(urllib.parse.urlparse(u).path)).name.casefold()==row['file'].casefold()]
        assert len(matches)==1,'Source-listed filename missing or ambiguous'
        raw=get(matches[0],65*1024*1024)
        with tempfile.TemporaryDirectory() as tmp:
            src=pathlib.Path(tmp)/('source'+pathlib.PurePosixPath(row['file']).suffix);src.write_bytes(raw)
            name='cozy-round3-'+row['id'].lower()+'.ogg';dst=pathlib.Path(tmp)/name
            subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(src),'-map','0:a:0','-vn','-map_metadata','-1','-c:a','libvorbis','-q:a','5',str(dst)],check=True,timeout=60)
            p=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type:format=duration','-of','json',str(dst)],timeout=15))
            duration=float(p['format']['duration']);assert len(p['streams'])==1 and p['streams'][0]['codec_type']=='audio' and .1<=duration<=900
            b=dst.read_bytes();assert 0<len(b)<=25*1024*1024
            target=out/name
            if target.exists():assert target.read_bytes()==b
            else:target.write_bytes(b)
            rec.update(status='preview-only',download=matches[0],sourceSha256=hashlib.sha256(raw).hexdigest(),sha256=hashlib.sha256(b).hexdigest(),size=len(b),duration=duration,logicalPath='/party-lab/audio/'+name)
    except Exception as e:rec['reason']=str(e)[:300] or repr(e)
    records.append(rec);print(rec['id'],rec['status'],rec.get('reason',''),flush=True)
(cdn/'docs/cozy-round3-open-preview.json').write_text(json.dumps({'round':3,'gameplayEnabled':False,'records':records},ensure_ascii=False,indent=2)+'\n')
