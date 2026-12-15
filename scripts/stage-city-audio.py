#!/usr/bin/env python3
"""Stage only user-approved audio from verified source pages; no publish or Render fallback."""
import hashlib, html, json, pathlib, re, shutil, subprocess, tempfile, urllib.parse, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
SELECTION=ROOT/'docs/city-audio-selection-v1.json'
OUTPUT=ROOT/'audio-stage'
LIMIT=25*1024*1024
HOSTS={'bigsoundbank.com','www.bigsoundbank.com','opengameart.org','www.opengameart.org'}
def read(url, allowed, limit):
    p=urllib.parse.urlparse(url)
    if p.scheme!='https' or p.hostname not in allowed or p.username or p.password:
        raise ValueError('Unapproved source URL')
    req=urllib.request.Request(url,headers={'User-Agent':'KEKIP audio asset staging/1.0'})
    with urllib.request.urlopen(req,timeout=20) as response:
        final=urllib.parse.urlparse(response.geturl())
        if final.scheme!='https' or final.hostname not in allowed:
            raise ValueError('Unexpected redirect')
        data=response.read(limit+1)
        if not data or len(data)>limit: raise ValueError('Empty or oversized response')
        return data
def norm(s):
    return re.sub(r'\s+',' ',html.unescape(s)).strip().casefold()
def inspect(path, expected):
    result=subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name:format=duration','-of','json',str(path)],capture_output=True,text=True,check=True,timeout=20)
    info=json.loads(result.stdout)
    audio=[s for s in info.get('streams',[]) if s.get('codec_type')=='audio']
    if len(audio)!=1 or len(info.get('streams',[]))!=1: raise ValueError('Not a single audio stream')
    codec=audio[0].get('codec_name')
    if codec not in {'mp3','vorbis','opus','pcm_s16le','pcm_s24le','pcm_f32le','aac'}: raise ValueError('Unsupported audio codec')
    if expected=='.mp3' and codec!='mp3' or expected=='.ogg' and codec not in {'vorbis','opus'}: raise ValueError('Unexpected audio codec')
    duration=float(info['format']['duration'])
    if not 0.05<=duration<=1800: raise ValueError('Unexpected duration')
    return codec,duration
def main():
    selection=json.loads(SELECTION.read_text())
    if not shutil.which('ffprobe'): raise RuntimeError('ffprobe unavailable; no install attempted')
    OUTPUT.mkdir(exist_ok=True)
    manifest=[]
    for row in selection['selected']:
        id=row['id']; record={'id':id,'source':row['source'],'license':row['license'],'author':row['author'],'status':'held'}
        try:
            if selection['decisions'].get(id)!='approved' or not re.fullmatch(r'[A-Z]\d{2}',id): raise ValueError('Not an approved recording')
            if row['kind']!='recording': raise ValueError('Pack requires individual approval')
            url=row.get('previewUrl')
            source=row['source']; host=urllib.parse.urlparse(source).hostname
            if not url or host not in HOSTS: raise ValueError('Needs official individual download')
            page=read(source,HOSTS,4*1024*1024).decode('utf-8','replace')
            title=re.search(r'<title\b[^>]*>(.*?)</title>',page,re.I|re.S)
            if not title or norm(row['name']) not in norm(title.group(1)): raise ValueError('Source title mismatch')
            plain=norm(re.sub(r'<[^>]+>',' ',page))
            if host.endswith('bigsoundbank.com'):
                match=re.search(r'-s(\d{4})\.html$',source)
                if not match or 'cc0' not in plain: raise ValueError('Missing CC0 or recording identifier')
                if urllib.parse.urlparse(url).path!='/UPLOAD/mp3/'+match.group(1)+'.mp3': raise ValueError('Recording ID mismatch')
                if urllib.parse.urlparse(url).path.lower() not in page.lower(): raise ValueError('Exact recording URL absent from source page')
            else:
                if row['license']=='CC BY 4.0':
                    if 'creativecommons.org/licenses/by/4.0' not in page: raise ValueError('CC BY 4.0 not confirmed')
                elif 'creativecommons.org/publicdomain/zero/1.0' not in page: raise ValueError('CC0 not confirmed')
                if url not in html.unescape(page): raise ValueError('Exact file URL absent from source page')
            ext=pathlib.PurePosixPath(urllib.parse.urlparse(url).path).suffix.lower()
            if ext not in {'.mp3','.ogg','.wav','.m4a','.webm'}: raise ValueError('Unsupported extension')
            data=read(url,HOSTS,LIMIT)
            with tempfile.TemporaryDirectory() as tmp:
                p=pathlib.Path(tmp)/(id.lower()+ext);p.write_bytes(data)
                codec,duration=inspect(p,ext)
                target=OUTPUT/p.name
                shutil.copyfile(p,target)
            record.update(status='staged',filename=target.name,sha256=hashlib.sha256(data).hexdigest(),size=len(data),duration=duration,codec=codec,download=url)
        except Exception as exc:
            record['reason']=str(exc)[:300]
        manifest.append(record)
        print(id,record['status'],record.get('reason',''),flush=True)
    (OUTPUT/'stage-report.json').write_text(json.dumps({'version':1,'status':'staging-only','records':manifest},ensure_ascii=False,indent=2)+'\n')
    print('Staged:',sum(r['status']=='staged' for r in manifest),'/',len(manifest))
if __name__=='__main__': main()
