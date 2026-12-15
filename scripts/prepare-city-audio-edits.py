#!/usr/bin/env python3
"""Generate audition-only short clips from approved source recordings, never synthesized.
Transient selection is heuristic, not a listening test. No game routes or CDN publication.
"""
import array, hashlib, json, math, pathlib, subprocess, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
SRC=ROOT/'cdn-source'
OUT=ROOT/'audio-edit-review'
RATE=16000
STEP=160
def ff(args):
    return subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error',*args],check=True,capture_output=True,timeout=60).stdout
def envelope(path):
    samples=array.array('h',ff(['-i',str(path),'-map','0:a:0','-ac','1','-ar',str(RATE),'-f','s16le','-']))
    if sys.byteorder!='little':samples.byteswap()
    rms=[math.sqrt(sum(x*x for x in samples[i:i+STEP])/STEP) for i in range(0,len(samples)-STEP+1,STEP)]
    return rms,len(samples)/RATE
def peaks(rms):
    # Select separated transients with a pronounced rise relative to local noise.
    if not rms:return []
    sorted_rms=sorted(rms); noise=sorted_rms[len(rms)//4]; threshold=max(noise*3, max(rms)*.09,20)
    candidates=[]
    for i in range(8,len(rms)-8):
        if rms[i]<threshold or rms[i]<max(rms[i-3:i+4]):continue
        before=sum(rms[i-8:i-2])/6
        if rms[i]<max(before*1.6,threshold):continue
        candidates.append((rms[i],i))
    selected=[]
    for _,i in sorted(candidates,reverse=True):
        if all(abs(i-j)>=55 for j in selected):selected.append(i)
    return sorted(selected[:6])
def emit(row,path,start,end,tag):
    duration=end-start
    if duration<.12 or duration>3.5:raise ValueError('Invalid audition clip length')
    name=row['id'].lower()+'_'+tag+'.ogg'
    target=OUT/name
    # Keep native sample rate/channels; short edge fades remove cut clicks, not the transient.
    fade=min(.025,duration/8)
    ff(['-y','-ss',f'{start:.3f}','-i',str(path),'-t',f'{duration:.3f}','-map','0:a:0','-af',f'afade=t=in:st=0:d={fade:.3f},afade=t=out:st={duration-fade:.3f}:d={fade:.3f}','-c:a','libvorbis','-q:a','7',str(target)])
    data=target.read_bytes()
    return {'id':row['id'],'file':name,'sourceSha256':row['sha256'],'sha256':hashlib.sha256(data).hexdigest(),'startSeconds':round(start,3),'endSeconds':round(end,3),'size':len(data),'license':row['license'],'author':row['author'],'source':row['source'],'status':'audition-required'}
def main():
    OUT.mkdir(exist_ok=True)
    receipt=json.loads((SRC/'docs/city-audio-cdn-media-v1.json').read_text())
    rows={r['id']:r for r in receipt['records']}
    clips=[]; issues=[]
    for ident in ('H02','H05','H15','H16','H17','H18','B04'):
        row=rows[ident];path=SRC/'public'/row['logicalPath'].lstrip('/')
        try:
            assert hashlib.sha256(path.read_bytes()).hexdigest()==row['sha256'],'Original hash mismatch'
            rms,duration=envelope(path)
            if ident=='B04':
                # Choose a strong contiguous short reel excerpt; no invented sound.
                win=min(len(rms),180)
                if win<30:raise ValueError('Reel source too short')
                energy=sum(rms[:win]);best=(energy,0)
                for i in range(1,len(rms)-win+1):
                    energy+=rms[i+win-1]-rms[i-1]
                    if energy>best[0]:best=(energy,i)
                start=best[1]*.01
                clips.append(emit(row,path,start,min(duration,start+win*.01),'reel_review'))
            else:
                selected=peaks(rms)
                if not selected:raise ValueError('No separated transient found')
                for k,p in enumerate(selected):
                    t=p*.01
                    start=max(0,t-.08)
                    # Never conflate takeoff with landing. Candidates remain unlabeled until audition.
                    end=min(duration,t+.30)
                    if k+1<len(selected):end=min(end,selected[k+1]*.01-.09)
                    if end-start>=.12:clips.append(emit(row,path,start,end,f'transient_{k+1:02d}'))
            print(ident,'review clips prepared',flush=True)
        except Exception as e:
            issues.append({'id':ident,'reason':str(e)})
            print(ident,'HELD',str(e),flush=True)
    (OUT/'edit-review.json').write_text(json.dumps({'version':1,'status':'audition-only','sourceCommit':'d4e157c0d9902604a1f149ff0b79527b1a5d7e9b','records':clips,'issues':issues},ensure_ascii=False,indent=2)+'\n')
    print('Review clips:',len(clips),'source issues:',len(issues),flush=True)
if __name__=='__main__':main()
