'use strict';
// PatoMaticPlay XP module. Does not modify or start Kick/OBS servers.
const fs = require('fs');
const path = require('path');
const DATA_FILE = path.join(__dirname, 'xp-data.json');
const CHAT_COOLDOWN = 60_000;
const DAILY_COOLDOWN = 24 * 60 * 60_000;
const XP_CHAT = 5;
const XP_DAILY = 100;
const XP_X_WIN = 20;
const MAX_SEEN = 2000;
let data;
function load() {
  if (data) return data;
  try {
    const obj = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!obj || typeof obj !== 'object' || typeof obj.users !== 'object' || !Array.isArray(obj.seen)) throw Error('Invalid structure');
    data = obj;
  } catch (err) {
    if (err.code !== 'ENOENT') throw Error('XP database cannot be read safely: ' + err.message);
    data = { version: 1, users: {}, seen: [] };
  }
  return data;
}
function persist() {
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(load(), null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, DATA_FILE);
}
function cleanName(name) {
  const s = String(name || 'Izleyici').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 25);
  return s || 'Izleyici';
}
function getUser(userId, username) {
  const id = String(userId ?? '').trim();
  if (!/^\d{1,25}$/.test(id)) throw Error('Kick sender.user_id must be numeric');
  const db = load();
  if (!db.users[id]) db.users[id] = { username: cleanName(username), xp: 0, lastChat: 0, lastDaily: 0, xWins: 0 };
  db.users[id].username = cleanName(username);
  return db.users[id];
}
function level(xp) { return Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1; }
function rank(lvl) {
  if (lvl >= 20) return 'ZEUSUN SECILMISI';
  if (lvl >= 12) return 'EFSANE';
  if (lvl >= 7) return 'SAMPIYON';
  if (lvl >= 4) return 'SAVASCI';
  return 'ACEMI';
}
function markSeen(messageId) {
  if (!messageId) return false;
  const id = String(messageId).slice(0, 128);
  if (load().seen.includes(id)) return true;
  load().seen.push(id);
  if (load().seen.length > MAX_SEEN) load().seen.splice(0, load().seen.length - MAX_SEEN);
  return false;
}
function board() {
  return Object.entries(load().users).sort((a,b) => b[1].xp-a[1].xp || a[0].localeCompare(b[0]));
}
// Handle all chat messages after existing Kick signature verification and bot-self filter.
// Returns true when the message is an XP command and the existing handler should stop.
async function handleChat({ userId, username, content, messageId, send }) {
  if (typeof send !== 'function') throw Error('send(text) callback is required');
  const input = String(content || '').trim();
  const cmd = input.toLocaleLowerCase('tr-TR').split(/\s+/)[0];
  const isXpCommand = ['!profil', '!top', '!gunluk', '!günlük'].includes(cmd);
  const isOtherCommand = input.startsWith('!');
  const user = getUser(userId, username);
  if (markSeen(messageId)) return isXpCommand;
  const now = Date.now();
  if (!isOtherCommand && input.length >= 2 && now - user.lastChat >= CHAT_COOLDOWN) {
    user.xp += XP_CHAT;
    user.lastChat = now;
  }
  let reply = null;
  if (cmd === '!profil') {
    const l = level(user.xp);
    const pos = board().findIndex(([id]) => id === String(userId)) + 1;
    const next = 50 * l * l;
    reply = `@${user.username} | LVL ${l} (${rank(l)}) | XP: ${user.xp}/${next} | Sira: #${pos} | !x kazanma: ${user.xWins}`;
  } else if (cmd === '!top') {
    const top = board().slice(0, 5);
    reply = top.length ? 'XP TOP 5 | ' + top.map(([id,u],i) => `${i+1}. ${u.username}: ${u.xp}XP`).join(' | ') : 'Henuz puan yok.';
  } else if (cmd === '!gunluk' || cmd === '!günlük') {
    if (now - user.lastDaily >= DAILY_COOLDOWN) {
      user.xp += XP_DAILY;
      user.lastDaily = now;
      reply = `@${user.username} gunluk odul: +${XP_DAILY} XP! Toplam ${user.xp} XP.`;
    } else {
      const mins = Math.ceil((DAILY_COOLDOWN - (now - user.lastDaily))/60000);
      reply = `@${user.username} gunluk odul icin ${Math.floor(mins/60)} sa ${mins%60} dk bekle.`;
    }
  }
  persist();
  if (reply) await send(reply.slice(0, 480));
  return isXpCommand;
}
// Call only AFTER the original !x send succeeds. Never call on 401/API error.
function awardX({ userId, username, messageId, multiplier = 0 }) {
  const user = getUser(userId, username);
  // Separate dedup namespace: regular chat XP is not affected.
  if (markSeen(messageId ? `x:${messageId}` : null)) return false;
  // Only approved server-side multipliers can award points.
  const approved = [2,4,6,10,12,15,50,100,250,500,1000,1500,2500];
  const bonus = approved.includes(multiplier) ? multiplier : 0;
  user.xp += XP_X_WIN + bonus;
  user.xWins += 1;
  persist();
  return true;
}
module.exports = { handleChat, awardX, level, rank };
