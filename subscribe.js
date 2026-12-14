
const fs = require('node:fs');

async function main() {
  const tokens = JSON.parse(
    fs.readFileSync('C:/PatoMaticPlay/tokens.json', 'utf8')
  );

  const response = await fetch(
    'https://api.kick.com/public/v1/events/subscriptions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        broadcaster_user_id: 2081390,
        method: 'webhook',
        events: [
          {
            name: 'chat.message.sent',
            version: 1
          }
        ]
      })
    }
  );

  const result = await response.json().catch(() => ({}));

  console.log('HTTP:', response.status);
  console.log('Sonuc:', JSON.stringify(result, null, 2));
}

main().catch(error => {
  console.error('Hata:', error.message);
});
