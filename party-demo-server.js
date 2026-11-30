'use strict';
// Isolated public demo, no database, accounts, cookies, or production game endpoints.
const express=require('express'),http=require('node:http'),crypto=require('node:crypto'),path=require('node:path');
const {Server}=require('socket.io'),{attach}=require('./party-motion');
const app=express(),server=http.createServer(app);
const originOK=req=>{const origin=req.headers.origin;if(!origin)return true;try{return new URL(origin).host===req.headers.host;}catch{return false;}};
const io=new Server(server,{maxHttpBufferSize:8192,allowRequest:(req,cb)=>cb(null,originOK(req))});
const rooms=new Map(),sessions=new Map(),TTL=30*60*1000,MAX_SESSIONS=160;
function sweep(){const t=Date.now();for(const [token,p] of sessions)if(t-p.seen>TTL){sessions.delete(token);const r=rooms.get(p.room);r?.delete(token);if(r&&!r.size)rooms.delete(p.room);}}
app.disable('x-powered-by');
app.use(express.json({limit:'2kb'}));
app.get('/health',(_req,res)=>res.json({ok:true,mode:'isolated-motion-demo'}));
app.post('/demo/session',(req,res)=>{
 if(!originOK(req))return res.sendStatus(403);
 sweep();const b=req.body||{},character=b.character==='golge'?'golge':'gece';
 if(sessions.size>=MAX_SESSIONS)return res.status(503).json({error:'Test kapasitesi dolu.'});
 let code=String(b.code||'').trim().toUpperCase();
 if(b.action==='create'){if(rooms.size>=40)return res.status(503).json({error:'Oda kapasitesi dolu.'});do{code=crypto.randomBytes(6).toString('hex').toUpperCase();}while(rooms.has(code));rooms.set(code,new Set());}
 else if(b.action!=='join'||!/^[A-F0-9]{12}$/.test(code)||!rooms.has(code))return res.status(404).json({error:'Oda bulunamadı.'});
 const room=rooms.get(code);if(room.size>=8)return res.status(409).json({error:'Oda dolu.'});
 const id=crypto.randomBytes(24).toString('hex');const p={id,username:(character==='gece'?'Gece':'Gölge')+'-'+crypto.randomBytes(2).toString('hex'),character,room:code,seen:Date.now(),onboarded:true};sessions.set(id,p);room.add(id);
 res.set('Cache-Control','no-store').json({token:id,code,name:p.username});
});
const accounts={socketAccount:async s=>{const token=s.handshake.auth?.token;return typeof token==='string'&&sessions.has(token)?sessions.get(token):null;},sessionToken:()=>null};
const parties={motionRoom:(id,touch=false)=>{const p=sessions.get(id);if(!p)return null;if(touch)p.seen=Date.now();return p.room;}};
attach(io,accounts,parties,{readAppearance:async a=>({character:a.character,items:{}})});
const cleanup=setInterval(sweep,60000);cleanup.unref();
app.get('/',(_req,res)=>res.redirect('/party-lab/demo.html'));
app.use('/party-lab',express.static(path.join(__dirname,'public','party-lab'),{setHeaders(res,file){if(file.endsWith('.html'))res.setHeader('Cache-Control','no-store');}}));
server.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('KEKIP isolated motion demo ready'));
