'use strict';
(function(){
const night=new URLSearchParams(location.search).get('night')==='1',version=document.documentElement.dataset.benchVersion;
let state='idle',start=0,previous=0,dir=1,rows=[],distance=0,from=null,meta=null,result=null;
const panel=document.createElement('aside');panel.style.cssText='position:fixed;left:12px;bottom:12px;z-index:100;background:#221932f5;color:white;padding:12px;border:1px solid #a88bc8;border-radius:10px;font:13px/1.5 system-ui;max-width:min(420px,90vw)';
panel.innerHTML='<b>KEKIP City · A/B '+version+'</b><br><span id="benchStatus">Karakter yüklenince başlat.</span><br><button id="benchStart">Testi başlat</button> <button id="benchCopy" disabled>Sonucu kopyala</button><br><a style="color:#ddc6ff" href="city-benchmark.html">Karşılaştırma ekranı</a>';
document.body.append(panel);
const status=panel.querySelector('#benchStatus'),button=panel.querySelector('#benchStart'),copy=panel.querySelector('#benchCopy');
button.onclick=()=>{if(state==='warm'||state==='run')return;state='warm';start=performance.now();previous=0;rows=[];distance=0;dir=1;from=null;result=null;button.disabled=true;copy.disabled=true;window.cityBenchReset();status.textContent='Isınıyor (10 sn)';};
copy.onclick=async()=>{if(!result)return;const data=JSON.stringify(result,null,2);try{await navigator.clipboard.writeText(data);status.textContent='Sonuç kopyalandı';}catch{const area=document.createElement('textarea');area.value=data;panel.append(area);area.select();}};
function finish(reason){
 state='done';button.disabled=false;window.cityBenchStop();
 if(reason){status.textContent=reason+' — yeniden başlat.';return;}
 if(!rows.length){status.textContent='Ölçüm yok';return;}
 const sorted=col=>rows.map(r=>r[col]).sort((a,b)=>a-b),v=sorted(0),work=sorted(1),n=v.length,pct=(a,p)=>a[Math.ceil(n*p)-1],round=x=>Math.round(x*100)/100;
 result={version,scenario:night?'gece-yagmur':'gunduz-acik',...meta,samples:n,fps:round(1000*n/v.reduce((a,b)=>a+b,0)),p95Ms:round(pct(v,.95)),p99Ms:round(pct(v,.99)),worstMs:round(v[n-1]),over33ms:v.filter(x=>x>33.4).length,workP95Ms:round(pct(work,.95)),distance:round(distance),assets:window.CityArt1501.releaseStatus()};
 try{localStorage.setItem('kekip-city-bench:'+version+':'+result.scenario,JSON.stringify(result));}catch{}
 copy.disabled=false;status.textContent=result.fps+' FPS · P95 '+result.p95Ms+' ms · P99 '+result.p99Ms+' ms · >33 ms '+result.over33ms+'/'+n+' · '+result.distance+' karo';
}
window.CityBenchmark={night,before(t,x,y,ready,viewport){
 if(state==='idle'||state==='done')return 0;
 if(!ready||document.hidden){finish('Karakter hazır değil veya sekme değişti');return 0;}
 if(state==='warm'){if(t-start<10000){status.textContent='Isınıyor: '+Math.ceil((10000-(t-start))/1000)+' sn';return 0;}state='run';start=t;previous=0;from={x,y};meta=viewport;status.textContent='Ölçülüyor: 15 sn';}
 if(t-start>=15000){finish();return 0;}
 if(x>=20.8)dir=-1;else if(x<=17.1)dir=1;
 return dir;
},after(t,work,x,y){if(state!=='run')return;if(previous&&t>previous)rows.push([t-previous,work]);previous=t;if(from)distance+=Math.hypot(x-from.x,y-from.y);from={x,y};if(rows.length%60===0)status.textContent='Ölçülüyor: '+Math.max(0,Math.ceil((15000-(t-start))/1000))+' sn';}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='warm'||state==='run'))finish('Sekme değişti');});
})();