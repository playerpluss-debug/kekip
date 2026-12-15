#!/usr/bin/env python3
"""Second pass: discover official download links for the remaining approved recordings.
No pack-level approval is interpreted as individual approval. Never publish automatically.
"""
import pathlib, re, json, html, hashlib, io, zipfile, tempfile, subprocess, urllib.parse
from html.parser import HTMLParser
from importlib.machinery import SourceFileLoader
base=SourceFileLoader('stage',str(pathlib.Path(__file__).with_name('stage-city-audio.py'))).load_module()
ROOT=base.ROOT
OUT=ROOT/'audio-stage-third'
HOSTS=base.HOSTS|{'kenney.nl','www.kenney.nl'}
class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a':
            href=dict(attrs).get('href')
            if href:self.links.append(href)
def links(page,url):
    parser=Links(); parser.feed(page)
    return sorted(set(urllib.parse.urljoin(url,html.unescape(x)) for x in parser.links))
def basename(url):
    return urllib.parse.unquote(urllib.parse.urlparse(url).path.rsplit('/',1)[-1])
def official(page,url,extensions):
    return [x for x in links(page,url) if urllib.parse.urlparse(x).hostname in HOSTS and basename(x).lower().endswith(extensions)]
def page_at(url):
    return base.read(url,HOSTS,4*1024*1024).decode('utf-8','replace')
def cc0(page):
    return 'creativecommons.org/publicdomain/zero/1.0' in page or bool(re.search(r'\bcc0\b',base.norm(re.sub(r'<[^>]+>',' ',page))))
def archive(data):
    z=zipfile.ZipFile(io.BytesIO(data))
    if len(z.infolist())>2000 or sum(i.file_size for i in z.infolist())>300*1024*1024:raise ValueError('Archive limits')
    return z
def pick(urls, pattern):
    matched=[x for x in urls if re.search(pattern,basename(x),re.I)]
    if len(matched)!=1:raise ValueError('Expected one official file; candidates: '+str([basename(x) for x in urls])[:400])
    return matched[0]
def save(row,data,ext,download,member=None):
    if len(data)>base.LIMIT:raise ValueError('Audio exceeds CDN single file limit')
    p=OUT/(row['id'].lower()+ext)
    with tempfile.TemporaryDirectory() as tmp:
        t=pathlib.Path(tmp)/p.name;t.write_bytes(data)
        codec,duration=base.inspect(t,ext)
    p.write_bytes(data)
    return {'id':row['id'],'source':row['source'],'license':row['license'],'author':row['author'],'status':'staged','filename':p.name,'sha256':hashlib.sha256(data).hexdigest(),'size':len(data),'duration':duration,'codec':codec,'download':download,'archiveMember':member}
def main():
    s=json.loads(base.SELECTION.read_text()); OUT.mkdir(exist_ok=True)
    expected={'H21','U04','U12','U16','U19','U23'}
    results=[];kenney=None
    for row in s['selected']:
        ident=row['id']
        if ident not in expected:continue
        rec={'id':ident,'status':'held','source':row['source']}
        try:
            assert s['decisions'][ident]=='approved' and row['kind']=='recording'
            source=row['source']
            page=page_at(source)
            if ident.startswith('U'):
                if kenney is None:
                    assert cc0(page),'CC0 not confirmed'
                    # Kenney official download anchor may be a zip on its own domain.
                    urls=official(page,source,('.zip',))
                    url=urls[0] if len(urls)==1 else 'https://kenney.nl/media/pages/assets/interface-sounds/fa43c1dd4d-1677589452/kenney_interface-sounds.zip'
                    kenney=(url,archive(base.read(url,HOSTS,80*1024*1024)))
                url,z=kenney
                names=[i for i in z.infolist() if not i.is_dir() and pathlib.PurePosixPath(i.filename).name==row['name']]
                assert len(names)==1,'Exact approved clip not unique in official archive'
                rec=save(row,z.read(names[0]),'.ogg',url,names[0].filename)
            elif ident=='B01':
                assert 's1529.html' in source and cc0(page)
                title=re.search(r'<title\b[^>]*>(.*?)</title>',page,re.I|re.S)
                assert title and 'splash, small #1' in base.norm(title.group(1))
                url=row['previewUrl']
                assert '/UPLOAD/mp3/1529.mp3'.lower() in page.lower()
                rec=save(row,base.read(url,HOSTS,base.LIMIT),'.mp3',url)
            else:
                assert cc0(page),'CC0 not confirmed'
                title=re.search(r'<title\b[^>]*>(.*?)</title>',page,re.I|re.S)
                assert title and base.norm(row['name']) in base.norm(title.group(1)),'Title mismatch'
                urls=official(page,source,('.ogg','.wav','.mp3','.zip'))
                if ident=='M14':
                    url=pick(urls,r'^exploration_theme\.zip$')
                    z=archive(base.read(url,HOSTS,80*1024*1024))
                    names=[i for i in z.infolist() if not i.is_dir() and i.filename.lower().endswith('.ogg') and not i.filename.startswith('__MACOSX/')]
                    if len(names)>1:
                        names=[i for i in names if 'loop' in i.filename.lower()]
                    if len(names)!=1:raise ValueError('Ambiguous OGG members: '+str([i.filename for i in z.infolist()])[:450])
                    rec=save(row,z.read(names[0]),'.ogg',url,names[0].filename)
                elif ident=='M06':
                    url=pick(urls,r'^little_cafe_0\.wav$')
                    data=base.read(url,HOSTS,100*1024*1024)
                    # Lossless source stays untouched; delivery Ogg Vorbis q8 is a derivative.
                    with tempfile.TemporaryDirectory() as tmp:
                        wav=pathlib.Path(tmp)/'source.wav';ogg=pathlib.Path(tmp)/'delivery.ogg';wav.write_bytes(data)
                        subprocess.run(['ffmpeg','-nostdin','-v','error','-i',str(wav),'-map','0:a:0','-c:a','libvorbis','-q:a','8',str(ogg)],check=True,timeout=60)
                        rec=save(row,ogg.read_bytes(),'.ogg',url)
                        rec['processing']='WAV to Ogg Vorbis quality 8; no edits'
                        rec['originalSha256']=hashlib.sha256(data).hexdigest()
                else:
                    patterns={'H21':r'^jumpland44100\.mp3:r'forget.*loop.*\.ogg$','M31':r'^empacotatron_loop\.ogg$'}
                    url=pick(urls,patterns[ident])
                    rec=save(row,base.read(url,HOSTS,base.LIMIT),pathlib.PurePosixPath(basename(url)).suffix.lower(),url)
        except Exception as e:
            rec['reason']=str(e)[:500]
        results.append(rec);print(ident,rec['status'],rec.get('reason',rec.get('filename','')),flush=True)
    (OUT/'stage-report.json').write_text(json.dumps({'version':1,'status':'staging-only','records':results},ensure_ascii=False,indent=2)+'\n')
    print('Third pass staged:',sum(r['status']=='staged' for r in results),'/',len(results))
if __name__=='__main__':main()
,'M10':r'forget.*loop.*\.ogg$','M31':r'^empacotatron_loop\.ogg$'}
                    url=pick(urls,patterns[ident])
                    rec=save(row,base.read(url,HOSTS,base.LIMIT),pathlib.PurePosixPath(basename(url)).suffix.lower(),url)
        except Exception as e:
            rec['reason']=str(e)[:500]
        results.append(rec);print(ident,rec['status'],rec.get('reason',rec.get('filename','')),flush=True)
    (OUT/'stage-report.json').write_text(json.dumps({'version':1,'status':'staging-only','records':results},ensure_ascii=False,indent=2)+'\n')
    print('Second pass staged:',sum(r['status']=='staged' for r in results),'/',len(results))
if __name__=='__main__':main()
