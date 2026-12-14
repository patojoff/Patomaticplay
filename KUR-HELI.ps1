# Mevcut webhook.js dosyasini DEGISTIRMEDEN once yedekler, iki kucuk entegre satiri ekler.
$ErrorActionPreference = 'Stop'
Set-Location 'C:\PatoMaticPlay'
if (-not (Test-Path '.\webhook.js')) { throw 'C:\PatoMaticPlay\webhook.js bulunamadi.' }
foreach($f in @('heli-game.js','heli-overlay.html')) { if (-not (Test-Path ".\$f")) {throw "$f dosyasi eksik. Paketin 3 dosyasini C:\PatoMaticPlay icine kopyalayin."} }
$source = [System.IO.File]::ReadAllText('C:\PatoMaticPlay\webhook.js')
if($source.Contains('/* HELIDROP INSTALL */')) {Write-Host 'HeliDrop zaten kurulu. Tekrar degisiklik yapilmadi.'; exit 0}
$needle1 = "app.disable('x-powered-by');"
$needle2 = "if(userId!=null && content.trim().toLowerCase()==='!x') void handleX(username,userId);"
if(-not $source.Contains($needle1) -or -not $source.Contains($needle2)) {
 Write-Host 'Mevcut webhook.js beklenen kalipta degil; dosya degistirilmedi.' -ForegroundColor Yellow
 Write-Host 'webhook.js dosyanizi paylasin; mevcut XP ve token yenileme kodunu koruyan uyumlu kurulum hazirlayalim.'
 exit 1
}
$backup = 'C:\PatoMaticPlay\webhook.HELI-YEDEK-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.js'
Copy-Item '.\webhook.js' $backup -ErrorAction Stop
$source=$source.Replace($needle1,"/* HELIDROP INSTALL */`r`nconst heli = require('./heli-game')(app, { sameSecret, sendMessage });`r`n"+$needle1)
$source=$source.Replace($needle2,$needle2+"`r`n    if(userId!=null && content.trim().toLowerCase()==='!heli') void heli.onChat(username,userId,content);")
[System.IO.File]::WriteAllText('C:\PatoMaticPlay\webhook.js',$source,[System.Text.UTF8Encoding]::new($false))
node --check 'C:\PatoMaticPlay\webhook.js'
if($LASTEXITCODE -ne 0){Copy-Item $backup '.\webhook.js' -Force;throw 'Sozdizimi hatasi; yedekten geri yuklendi.'}
Write-Host "HeliDrop kuruldu! Yedek: $backup" -ForegroundColor Green
Write-Host 'Sonraki adim: node webhook.js yeniden baslatin; OBS icin /heli?key=... URL ekleyin.'
