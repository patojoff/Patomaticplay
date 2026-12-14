PATOMATICPLAY HELIDROP (OBS transparan + Kick !heli)

DOSYALAR:
  heli-game.js      = /heli ve /heli/event + 3 dk cooldown + sunucu odul cekilisi
  heli-overlay.html = transparan OBS animasyonu; helikopter, hediye, kutular ve Noel Baba
  KUR-HELI.ps1      = mevcut webhook.js kaynak kodunu yedekleyip yalnizca iki entegrasyon ekler

KURULUM:
1) Bu paketteki 3 dosyayi C:\PatoMaticPlay klasorune cikarin.
2) PowerShell'de:
   cd C:\PatoMaticPlay
   powershell -ExecutionPolicy Bypass -File .\KUR-HELI.ps1
3) Basarili ise bot PowerShell penceresinde Ctrl+C, sonra:
   node webhook.js
4) Caddy'yi yeniden baslatmayin; ayni domain /heli rotasini otomatik yonlendirir.
5) OBS -> Kaynaklar -> + -> Tarayici -> Yeni -> "Pato HeliDrop".
   URL: https://patomaticplay.duckdns.org/heli?key=MEVCUT_OVERLAY_KEY
   Genislik 1920, yukseklik 1080. Eskiden kalmis bir URL kullanmayin.
6) Kick kanalda !heli komutunu deneyin.

TEST:
  https://patomaticplay.duckdns.org/heli?key=ANAHTAR&demo=1
  Bu adreste DEMO OYNAT dugmesi cikacak; oyuncularin odulleri bu butondan etkilenmez.
  OBS kaynaginin URL'sinde demo=1 olmamali.

KURALLAR:
 - Her izleyici 180 saniyede bir oynar. Bekleme suresi bota restart atilinca sifirlanir.
 - Odul sadece eglenme amacli SANAL semboldur. Gercek esya/para/CS2 bicagi verilmez.
 - BICAK olasiligi tam 1 / 10^33 (bir desilyon).
 - x1.5, x2, x10, x50, x100 diger odullerdir.
 - /heli/event mevcut /overlay/event akisini etkilemez; Zeus ve XP kaynak kodu silinmez.
 - Bot cevap gonderemezse (401 vb.) sonuc ve animasyon tetiklenmez.
 - OBS transparent; koyu arka plan yoktur.

GUVENLIK:
 OVERLAY_KEY daha once loglarda ifsa olmus olabilir. Firsat bulunca .env icinde yenileyip
 Zeus ve Heli OBS kaynaklarinin URL'lerini birlikte guncelleyin. Anahtari paylasmayin.

NOT:
 KUR-HELI.ps1 mevcut webhook.js iceriginde iki tam eslesme arar.
 Eslestirme yoksa degisiklik yapmaz ve guvenli bir sekilde durur.
