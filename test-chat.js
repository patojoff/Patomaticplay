const fs = require('node:fs');

async function test() {
  const tokens = JSON.parse(
    fs.readFileSync('./tokens.json', 'utf8')
  );

  const response = await fetch(
    'https://api.kick.com/public/v1/chat',
    {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + tokens.access_token,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        type: 'user',
        broadcaster_user_id: 2081390,
        content: '⚡ PatoMaticPlay bot hesabi baglandi ve hazir!'
      })
    }
  );

  const data = await response.json().catch(() => ({}));

  console.log('HTTP:', response.status);
  console.log('Mesaj gonderildi:', data.data?.is_sent === true);

  if (!response.ok) {
    console.log('Hata:', JSON.stringify(data));
  }
}

test().catch(err => console.error('Hata:', err.message));