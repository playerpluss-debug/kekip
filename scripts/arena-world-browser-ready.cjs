'use strict';
const fs=require('node:fs');
const path=require('node:path');
// Preserve failure evidence; never turn a timeout into a pass or retry silently.
async function openBoard(page,url,seat,out,errors){
 const events=[];
 const add=(kind,value)=>{events.push({kind,value:String(value).slice(0,350)});if(events.length>40)events.shift()};
 page.on('requestfailed',r=>add('request-failed',new URL(r.url()).pathname+' '+r.failure()?.errorText));
 page.on('console',m=>{if(['warning','error'].includes(m.type()))add(m.type(),m.text())});
 page.on('pageerror',e=>add('page-error',e.message));
 try{
  await page.goto(url,{waitUntil:'commit',timeout:90000});
  await page.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:90000,polling:250});
 }catch(error){
  const state=await Promise.race([page.evaluate(()=>{const a=window.arenaWorldAudit,n=a?.network;return {readyState:document.readyState,visibility:document.visibilityState,ready:a?.ready,rendered:a?.rendered,firstFrameMs:a?.firstFrameMs,transport:n?.transport,connected:n?.connected,phase:n?.phase,error:n?.error,assetsSettled:a?.assetsSettled,failedAssets:a?.failedAssets}}).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),4000))]);
  const report={seat,state,events,errors};
  fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'startup-'+seat+'.json'),JSON.stringify(report,null,2));
  console.error('Board startup diagnostics',JSON.stringify(report));
  await page.screenshot({path:path.join(out,'startup-'+seat+'.png'),timeout:10000}).catch(()=>{});
  throw error;
 }
 return page;
}
module.exports={openBoard};
