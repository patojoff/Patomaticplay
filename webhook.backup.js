
const express = require('express');

const app = express();
const PORT = 3001;

app.get('/health', (req, res) => {
  res.json({
    application: 'PatoMaticPlay',
    status: 'online'
  });
});

// Kick webhook adresi.
// Henüz olayları işlemiyoruz.
// Sonraki aşamada imza doğrulaması ekleyeceğiz.
app.post(
  '/kick/webhook',
  express.raw({ type: '*/*', limit: '256kb' }),
  (req, res) => {
    res.status(503).send('Webhook handler not configured');
  }
);

app.listen(PORT, '127.0.0.1', () => {
  console.log('PatoMaticPlay Webhook sunucusu aktif!');
  console.log('Port:', PORT);
});
