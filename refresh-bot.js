require('dotenv').config({ quiet: true });
const fs = require('fs');

async function main() {
  const path = 'tokens-bot.json';
  const tokens = JSON.parse(fs.readFileSync(path, 'utf8'));

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: process.env.KICK_CLIENT_ID,
    client_secret: process.env.KICK_CLIENT_SECRET,
    refresh_token: tokens.refresh_token
  });

  const response = await fetch('https://id.kick.com/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body
  });

  if (!response.ok) {
    console.error('TOKEN YENILEME BASARISIZ!');
    console.error('HTTP:', response.status);
    return;
  }

  const updated = await response.json();

  if (!updated.access_token || !updated.refresh_token) {
    console.error('Gecersiz token yaniti.');
    return;
  }

  fs.copyFileSync(path, 'tokens-bot.backup.json');

  fs.writeFileSync(path, JSON.stringify({
    ...tokens,
    ...updated
  }, null, 2));

  console.log('TOKEN BASARIYLA YENILENDI!');
  console.log('PatoMaticPlay tekrar yetkilendirildi.');
}

main().catch(err => console.error('HATA:', err.message));
