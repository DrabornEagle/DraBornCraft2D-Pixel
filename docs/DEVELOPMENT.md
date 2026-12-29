# Telefondan geliştirme

## GitHub ile

1. GitHub’ın mobil web arayüzünde `main` üzerinden yeni bir dal aç. `src` veya `web` altında değişiklik yap ve bir pull request aç.
2. **Actions → Build and test the client** üretim, savaş ve çevrimiçi oda testlerini çalıştırır. Başarılı koşunun **DraBornCraft2D-Pixel-Web** arşivinde tarayıcı derlemesi bulunur.
3. Birleştirmeden sonra **Actions → Android build from phone → Run workflow → main** ile APK oluştur. **Android-APK** arşivini indir. Bu işlemler için telefonunda Android SDK gerekmez.

Kalıcı imza ayarlanmadıysa çıktı `Pixel-TEST.apk` adını alır. Her koşuda farklı geçici imza kullanılır. Testi canlı sürümün bulunmadığı bir cihazda veya ayrı bir Android profilinde yap. Uygulamayı kaldırmak çevrimdışı kaydı siler.

## İmzalı sürüm

İlk sürümün özel anahtarı bu depoda tutulmaz. Gelecek dağıtımlar aynı anahtarı ve daha büyük sürüm kodunu gerektirir. İmzalı derleme için yerel yöntem ve isteğe bağlı GitHub yöntemi bulunur.

- **Yerel** · Java 17, Android API 35, Build Tools 35.0.0, Node 24 ve zip kur. `ANDROID_HOME`, `STORE_FILE` ve `STORE_PASSWORD_FILE` için mutlak yolları ayarla. Parola dosyasında yalnızca tek satırlık parola olsun. `npm ci` çalıştır ve ardından `android/build.sh` komutunu kullan.
- **Actions** · Güvenilir ana dal ve iş akışlarına erişimi sınırla. Yalnızca proje sahibi tercih ederse, şifreli Actions secrets alanında `PIXEL_JKS_BASE64` ve `PIXEL_JKS_PASSWORD` tanımlanabilir. Birinci değer JKS dosyasının Base64 karşılığı, ikinci değer mağaza ve anahtarın ortak parolasıdır. Bunları kaynak dosyalarına, issue’lara veya loglara yazma. Bu ayarlar yoksa iş akışı geçici bir anahtar üretir.

`com.draborneagle.craftpixel` · `draborncraft2d` · sertifika SHA-256

`334c8bb4716e101b93c861bee4477da62ea51a7fd07390601fda107d247d86ea`

Her yayın için `android/AndroidManifest.xml` içindeki versionName ve versionCode, `package.json`, `build.mjs`, `web/index.html`, `src/app.js` ve `server/worker.js` içindeki sürüm bilgisini birlikte yükselt. Yeni sürümün etiketi örneğin `v0.2` olmalıdır. Oyun protokolü değişirse hem sunucuyu hem istemciyi uyumlu biçimde güncelle.

İmzalı APK’yı yayımlarken `builds/v0.2` gibi ayrı bir dala `DraBornCraft2D-Pixel.apk`, `SHA256SUMS.txt` ve `notes.md` dosyalarını koy. SHA-256 dosyasını APK’nın dizininde `sha256sum DraBornCraft2D-Pixel.apk > SHA256SUMS.txt` komutuyla oluştur. **Actions → Publish a signed Android release** iş akışında doğruladığın ana dalı ve etiketi seç. İş akışı sağlama toplamını, sertifikayı ve sürümü doğrular. Başlatıcı yeni paketi GitHub Releases üzerinden bulur. Sıradan kaynak kodu değişiklikleri güncelleme paketi olarak dağıtılmaz.

## Yerel geliştirme

Node.js 24 ile depo kökünde `npm ci` çalıştır. İki terminal aç.

```sh
node server/local.mjs
```

```sh
npm run dev
```

`http://127.0.0.1:3000/` istemcisi aynı makinedeki 8790 portuna bağlanır. `npm run build` dist dosyalarını yeniler. Tarayıcıyı yeniden yükle. Yerel Miniflare kayıtları geçicidir.

| Komut | Kapsam |
|---|---|
| `npm test` | Dünyalar, açlık, üretim, boss evreleri ve beş oyunculu oda |
| `npm run check` | Çalışan yerel istemcide Chromium testleri ve ekran görüntüleri |
| `node tools/capture.mjs` | Çalışan istemcide boyut geçişini yakalar. FFmpeg gerekir. |
| `node tools/brand.mjs` | Pikselli başlık, uygulama simgesi ve menü ikonları |
| `node tools/atlas.mjs` | Standart atlas ve yüksek çözünürlüklü atlas |

Tarayıcı betikleri `CHROME` ortam değişkenini kullanır. Varsayılan yol `/usr/bin/chromium`. `test/live.mjs` yalnızca açıkça verilen `TEST_ORIGIN` üzerinde gerçek hesap oluşturur. Beş geçici hesapla kayıt, giriş, katılım ve ortak kaynak toplamayı sınar. Sonunda oluşturduğu hesapları siler.

## Web

`dist/` içeriği `DrabornEagle/DrabornEagle_Web` deposundaki `DraBornCraft2D-Pixel/` klasöründe yayımlanır. Site haritasındaki adres `https://www.draborneagle.com/DraBornCraft2D-Pixel/` olmalıdır. Web deposunun Pages akışı sayfa kimliğini eşitler, herkese açık site haritasını ve bağlantıları denetler. Yayından sonra `build.json` içindeki kimliği ve ana JS dosyasının özetini karşılaştır. Servis çalışanı değişen paketleri sonraki açılışta yeniler. Çevrimdışı paket ilk bağlantıda indirildikten sonra kullanılabilir.

## Sunucu

`server/worker.js` ve `src/world.js` tek bir ES modülü olarak paketlenir. `cloudflare:workers` çalışma zamanına bırakılır. Worker adı `dbcraft-pixel-v1`, bağlama adı `LOBBY` ve sınıf adı `EagleLobby`. İlk dağıtımda `v1` göçü `new_sqlite_classes: ["EagleLobby"]` ile çalıştı. Güncellerken aynı Durable Object sınıfını ve SQLite depolamasını koru. İlk göçü yeniden uygulama.

`https://dbcraft-pixel-v1.draborneagle.workers.dev/health` sağlık kontrolü yapar. Sunucu kayıtları, arkadaşlık onayını ve WebSocket istemcilerini doğrular. Konum, envanter, üretim, can, kaynaklar ve savaş sunucuda hesaplanır. Her oda son oyuncu ayrıldığında uyur. Dünya yirmi saniyede bir ve bağlantı kapanınca saklanır. Tek nesneli lobi küçük gruplar için tasarlandı. Ücretsiz kullanım hizmetin günlük istek, çalışma ve depolama sınırlarına bağlıdır.

## Sanat ve ses

Menü manzarası bu oyun için üretildi. Karakter çizimi `src/hero.js` içinde, doku ve logo üretimi `tools/` altında. Beş özgün enstrümantal parça Sound ile üretildi, seviyeleri dengelendi ve MP3 biçiminde paketlendi. Yazı tipi Barlow Condensed, arayüz simgeleri Lucide, görüntü motoru Three.js. Lisanslar [üçüncü taraf bildirimlerinde](NOTICES.txt) bulunur.
