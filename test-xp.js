'use strict';
const xp = require('./xp-system');
(async () => {
  const userId = '999999999999'; // synthetic test user; no Kick request is sent
  const username = 'TestIzleyici';
  const send = async text => console.log('[TEST CHAT]', text);
  const stamp = String(Date.now());
  await xp.handleChat({ userId, username, content: 'merhaba yayin', messageId: 'test-chat-'+stamp, send });
  await xp.handleChat({ userId, username, content: '!gunluk', messageId: 'test-daily-'+stamp, send });
  xp.awardX({ userId, username, messageId: 'test-x-'+stamp });
  await xp.handleChat({ userId, username, content: '!profil', messageId: 'test-profile-'+stamp, send });
  await xp.handleChat({ userId, username, content: '!top', messageId: 'test-top-'+stamp, send });
  console.log('Test complete. Synthetic user stored in xp-data.json.');
})().catch(e => { console.error(e); process.exitCode = 1; });
