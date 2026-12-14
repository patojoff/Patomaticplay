
const express = require('express');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const CLIENT_ID = process.env.KICK_CLIENT_ID;
const CLIENT_SECRET = process.env.KICK_CLIENT_SECRET;
const REDIRECT_URI = process.env.KICK_REDIRECT_URI;

const TOKEN_FILE = path.join(__dirname, 'tokens.json');
const pending = new Map();

const b64url = buffer => buffer.toString('base64url');

app.get('/', (req, res) => {
  res.send('PatoMaticPlay aktif! Kick baglantisi: /login');
});

app.get('/login', (req, res) => {
  if (!CLIENT_ID || !CLIENT_SECRET || !REDIRECT_URI) {
    return res.status(500).send('Kick API ayarlari eksik.');
  }

  const state = b64url(crypto.randomBytes(32));
  const verifier = b64url(crypto.randomBytes(32));
  const challenge = b64url(
    crypto.createHash('sha256').update(verifier).digest()
  );

  pending.set(state, {
    verifier,
    expires: Date.now() + 5 * 60 * 1000
  });

  const url = new URL('https://id.kick.com/oauth/authorize');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', CLIENT_ID);
  url.searchParams.set('redirect_uri', REDIRECT_URI);
  url.searchParams.set(
    'scope',
    'user:read channel:read chat:write events:subscribe'
  );
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');

  res.redirect(url.toString());
});

app.get('/callback', async (req, res) => {
  const { code, state, error } = req.query;
  const saved = pending.get(state);

  if (state) pending.delete(state);

  if (error) {
    return res.status(400).send('Kick izin vermedi.');
  }

  if (
    typeof code !== 'string' ||
    !saved ||
    saved.expires < Date.now()
  ) {
    return res.status(400).send(
      'Gecersiz veya suresi dolmus giris. /login ile tekrar dene.'
    );
  }

  try {
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      code_verifier: saved.verifier,
      code
    });

    const response = await fetch(
      'https://id.kick.com/oauth/token',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params
      }
    );

    if (!response.ok) {
      console.error('Kick token HTTP durumu:', response.status);
      return res.status(502).send(
        'Kick yetkilendirmesi basarisiz. Sunucu logunu kontrol et.'
      );
    }

    const tokens = await response.json();

    if (!tokens.access_token || !tokens.refresh_token) {
      return res.status(502).send('Kick token yaniti eksik.');
    }

    fs.writeFileSync(
      TOKEN_FILE,
      JSON.stringify(tokens, null, 2),
      { mode: 0o600 }
    );

    console.log('Kick OAuth baglantisi basarili.');
    res.send(
      'PatoMaticPlay Kick hesabina baglandi! Bu pencereyi kapatabilirsin.'
    );
  } catch (err) {
    console.error('OAuth hata turu:', err.name);
    res.status(500).send('Kick baglantisinda hata olustu.');
  }
});

app.listen(PORT, '127.0.0.1', () => {
  console.log('PatoMaticPlay calisiyor: http://localhost:' + PORT);
});
