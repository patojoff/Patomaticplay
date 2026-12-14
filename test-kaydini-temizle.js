'use strict';
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'xp-data.json');
if (!fs.existsSync(file)) { console.log('XP verisi henuz yok, temizlik gerekmiyor.'); process.exit(0); }
const db = JSON.parse(fs.readFileSync(file, 'utf8'));
const id = '999999999999';
if (db.users && Object.prototype.hasOwnProperty.call(db.users,id) && db.users[id].username === 'TestIzleyici') {
  const backup = file + '.before-test-cleanup.bak';
  fs.copyFileSync(file,backup);
  delete db.users[id];
  fs.writeFileSync(file + '.tmp', JSON.stringify(db,null,2));
  fs.renameSync(file + '.tmp',file);
  console.log('TestIzleyici silindi. Yedek:',backup);
} else { console.log('TestIzleyici kaydi bulunamadi veya farkli: degisiklik yapilmadi.'); }
