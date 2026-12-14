'use strict';
// PatoMaticPlay HeliDrop -- independent of Zeus / XP commands.
const crypto = require('node:crypto');
const path = require('node:path');

module.exports = function installHeli(app, { sameSecret, sendMessage }) {
  const COOLDOWN_MS = 3 * 60 * 1000;
  const cooldowns = new Map();
  const warns = new Map();
  const pending = new Set();
  const events = [];
  let sequence = 0;
  const SESSION = crypto.randomBytes(8).toString('hex');
  const MAX_EVENTS = 100;
  const KNIFE_DENOMINATOR = 10n ** 33n; // 1 desilyon (short scale)

  // Unbiased sampling: uniformly choose [0, 10^33) using 128 random bits.
  function knifeDrop() {
    const range = 1n << 128n;
    const limit = (range / KNIFE_DENOMINATOR) * KNIFE_DENOMINATOR;
    let n;
    do { n = BigInt('0x' + crypto.randomBytes(16).toString('hex')); } while (n >= limit);
    return (n % KNIFE_DENOMINATOR) === 0n;
  }
  function rollReward() {
    if (knifeDrop()) return { label:'EFSANEVİ BIÇAK', tier:'knife', value:0 };
    const r = crypto.randomInt(10000);
    if (r < 5800) return {label:'x1.5',tier:'common',value:1.5};
    if (r < 8500) return {label:'x2',tier:'common',value:2};
    if (r < 9700) return {label:'x10',tier:'rare',value:10};
    if (r < 9950) return {label:'x50',tier:'epic',value:50};
    return {label:'x100',tier:'legendary',value:100};
  }
  function pushEvent(username, reward) {
    const event = { seq: ++sequence, username, reward, id:crypto.randomBytes(6).toString('hex') };
    events.push(event);
    if (events.length > MAX_EVENTS) events.shift();
    console.log('[HELI OBS]',username,reward.label,'#'+event.seq);
  }
  async function onChat(username,userId,content) {
    if (String(content).trim().toLowerCase() !== '!heli' || userId == null) return;
    const key = String(userId);
    if (pending.has(key)) return;
    pending.add(key);
    try {
      const now = Date.now();
      const expire = cooldowns.get(key) || 0;
      if (expire > now) {
        const left = Math.ceil((expire-now)/1000);
        if (now-(warns.get(key)||0) > 30000) {
          warns.set(key,now);
          await sendMessage(`@${username} HeliDrop icin ${left} saniye beklemelisin!`);
        }
        console.log('[HELI BEKLEME]',username,left+'s');
        return;
      }
      const reward = rollReward();
      const message = reward.tier === 'knife'
        ? `EFSANEVİ HELIDROP! @${username} sanal bicak sembolunu buldu!`
        : `@${username} HeliDrop kutusundan ${reward.label} cikardi!`;
      await sendMessage(message);
      cooldowns.set(key,Date.now()+COOLDOWN_MS);
      warns.delete(key);
      pushEvent(username,reward);
    } catch(err) {
      console.error('[HELI HATA]',username,err?.message || err);
    } finally { pending.delete(key); }
  }
  app.get('/heli',(req,res)=>{
    if (!sameSecret(req.query.key)) return res.sendStatus(403);
    res.set('Cache-Control','no-store');
    res.type('html').sendFile(path.join(__dirname,'heli-overlay.html'));
  });
  app.get('/heli/event',(req,res)=>{
    if (!sameSecret(req.query.key)) return res.sendStatus(403);
    const after = Number(req.query.after);
    res.set('Cache-Control','no-store');
    res.json({ session:SESSION, latest:sequence, events:Number.isSafeInteger(after) && after>=0 ? events.filter(e=>e.seq>after) : [] });
  });
  console.log('[HELI] !heli hazir, 180 saniye cooldown; sanal bicak 1 / 10^33');
  return {onChat};
};
