'use strict';
const express = require('express');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();
const xp = require('./xp-system');

const app = express();
const CFG = {
  port: 3001,
  channelId: 2081390,
  botUserId: 1002078265,
  cooldownMs: 30000,
  warningMs: 10000,
  tokenFile: path.join(__dirname, 'tokens-bot.json'),
  overlayKey: process.env.OVERLAY_KEY || ''
};
if (CFG.overlayKey.length < 32) {
  console.error('OVERLAY_KEY eksik veya cok kisa (.env dosyasina ekleyin).');
  process.exit(1);
}
const weights = [[2,32],[4,24],[6,16],[10,11],[12,7],[15,5],[50,3],[100,1.5],[1000,0.3]];
const cooldowns = new Map();
const warningTimes = new Map();
const pending = new Set();
const seen = new Map();
const recentEvents = [];
let sequence = 0;
let kickKey = null;
let kickKeyFetched = 0;

function weightedRoll() {
  const total = weights.reduce((n,x) => n+x[1],0);
  let r = Math.random()*total;
  for (const [value,weight] of weights) if ((r-=weight)<0) return value;
  return 2;
}
function sameSecret(input) {
  if (typeof input !== 'string') return false;
  const a = Buffer.from(input), b = Buffer.from(CFG.overlayKey);
  return a.length === b.length && crypto.timingSafeEqual(a,b);
}
async function getKey(force=false) {
  if (!force && kickKey && Date.now()-kickKeyFetched < 3600000) return kickKey;
  const response = await fetch('https://api.kick.com/public/v1/public-key', { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Kick public key HTTP '+response.status);
  const data = await response.json();
  const key = data.data?.public_key || data.public_key;
  if (typeof key !== 'string' || !key.includes('BEGIN PUBLIC KEY')) throw new Error('Kick public key gecersiz');
  kickKey=key; kickKeyFetched=Date.now();
  return key;
}
async function verified(req) {
  const id=req.get('Kick-Event-Message-Id');
  const timestamp=req.get('Kick-Event-Message-Timestamp');
  const signature=req.get('Kick-Event-Signature');
  if (!id || !timestamp || !signature || !Buffer.isBuffer(req.body)) return false;
  const time=Date.parse(timestamp);
  if (!Number.isFinite(time) || Math.abs(Date.now()-time)>300000) return false;
  const signed=Buffer.concat([Buffer.from(`${id}.${timestamp}.`),req.body]);
  const sig=Buffer.from(signature,'base64');
  for (let attempt=0;attempt<2;attempt++) {
    if (crypto.verify('RSA-SHA256',signed,await getKey(attempt===1),sig)) return true;
  }
  return false;
}
async function sendMessage(content) {
  const tokens=JSON.parse(fs.readFileSync(CFG.tokenFile,'utf8'));
  const response=await fetch('https://api.kick.com/public/v1/chat', {
    method:'POST',
    headers:{Authorization:'Bearer '+tokens.access_token,'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({type:'user',broadcaster_user_id:CFG.channelId,content}),
    signal:AbortSignal.timeout(10000)
  });
  const result=await response.json().catch(()=>({}));
  if (!response.ok || result.data?.is_sent!==true) throw Error('Chat HTTP '+response.status+' '+(result.message||''));
  console.log('[BOT]',content);
}
// HeliDrop: independent overlay routes and chat game; keeps Zeus and XP untouched.
const heli = require('./heli-game')(app, { sameSecret, sendMessage });

function pushOverlay(username,multiplier) {
  const record={seq:++sequence,username,multiplier};
  recentEvents.push(record);
  if (recentEvents.length>100) recentEvents.shift();
  console.log('[OBS]',username,'x'+multiplier,'#'+record.seq);
}
async function handleX(username,userId,messageId) {
  const key=String(userId);
  if (pending.has(key)) return;
  pending.add(key);
  try {
    const now=Date.now();
    const expires=cooldowns.get(key)||0;
    if (now<expires) {
      const remaining=Math.ceil((expires-now)/1000);
      if (now-(warningTimes.get(key)||0)>=CFG.warningMs) {
        warningTimes.set(key,now);
        await sendMessage(`@${username} tekrar oynamak icin ${remaining} saniye beklemelisin!`);
      }
      console.log('[BEKLEME]',username,remaining+'s');
      return;
    }
    const mult=weightedRoll();
    const message=mult===1000 ? `TANRILARIN KRALI! @${username} x1000 TUTTURDU!` :
      mult===100 ? `EFSANE VURUS! @${username} x100 TUTTURDU!` :
      `@${username} Zeus sana x${mult} atti!`;
    await sendMessage(message);
    cooldowns.set(key,Date.now()+CFG.cooldownMs);
    warningTimes.delete(key);
    pushOverlay(username,mult);
    try {
      xp.awardX({userId, username, messageId});
      console.log('[XP]',username,'+20 XP (!x)');
    } catch (xpErr) {
      console.error('[XP HATA] !x puani kaydedilemedi:',xpErr.message);
    }
  } catch(e) {
    console.error('[ZEUS HATA]',username,e.message);
  } finally { pending.delete(key); }
}
app.disable('x-powered-by');
app.get('/health',(req,res)=>res.json({application:'PatoMaticPlay',status:'online'}));
app.get('/overlay',(req,res)=>{
  if (!sameSecret(req.query.key)) return res.sendStatus(403);
  res.set('Cache-Control','no-store');
  res.type('html').sendFile(path.join(__dirname,'overlay.html'));
});
app.get('/overlay/event',(req,res)=>{
  if (!sameSecret(req.query.key)) return res.sendStatus(403);
  const after=Number(req.query.after);
  res.set('Cache-Control','no-store');
  res.json({latest:sequence,events:Number.isSafeInteger(after)&&after>=0 ? recentEvents.filter(x=>x.seq>after) : []});
});
app.post('/kick/webhook',express.raw({type:'application/json',limit:'256kb'}),async(req,res)=>{
  try {
    if (!Buffer.isBuffer(req.body)) return res.sendStatus(415);
    if (!await verified(req)) { console.warn('[WEBHOOK] imza gecersiz'); return res.sendStatus(401); }
    const eventId=req.get('Kick-Event-Message-Id');
    if (seen.has(eventId)) return res.sendStatus(200);
    seen.set(eventId,Date.now());
    if(seen.size>5000)seen.delete(seen.keys().next().value);
    const evt=JSON.parse(req.body.toString('utf8'));
    if(req.get('Kick-Event-Type')!=='chat.message.sent')return res.sendStatus(200);
    if(Number(evt.broadcaster?.user_id)!==CFG.channelId)return res.sendStatus(200);
    if(Number(evt.sender?.user_id)===CFG.botUserId)return res.sendStatus(200);
    const username=evt.sender?.username || evt.sender?.name || 'Bilinmeyen';
    const userId=evt.sender?.user_id;
    const content=String(evt.content||'');
    console.log('[CHAT]',username,':',content);
    res.sendStatus(200);
    if (userId != null) {
      // XP komutlari, chat XP'si ve gunluk odul. Zeus'tan bagimsiz calisir.
      void xp.handleChat({ userId, username, content, messageId: eventId, send: sendMessage })
        .catch(err => console.error('[XP HATA]',username,err.message));
      if (content.trim().toLowerCase() === '!x') void handleX(username,userId,eventId);
      if (content.trim().toLowerCase() === '!heli') void heli.onChat(username,userId,content);
    }
  } catch(e) {
    console.error('[WEBHOOK HATA]',e.message);
    if(!res.headersSent)res.sendStatus(500);
  }
});
app.listen(CFG.port,'127.0.0.1',()=>console.log('PatoMaticPlay / OBS aktif: 127.0.0.1:'+CFG.port));
