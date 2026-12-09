# Sakarya Pati Rehberi

Sakarya'daki sokak hayvanları için öğrenci sosyal sorumluluk projesi.

- **Rehber:** Ziyaretçi ilçesindeki veteriner kliniğini, barınağı veya belediye bakımevini bulur (`/rehber`).
- **Sahiplendirme:** Onaylı veteriner klinikleri fotoğraflı ilan verir, yönetici onaylar, ziyaretçiler akışta görür ve klinikle telefonla iletişime geçer (`/sahiplendirme`).

Ziyaretçiler hesap açmaz; hesaplar yalnızca klinikler ve yönetici içindir.

**Teknoloji:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · zod · sharp

---

## 1. Kurulum

```bash
npm install
cp .env.example .env.local   # anahtarları doldur
npm run dev                  # http://localhost:3000
```

### Ortam değişkenleri (`.env.local`)

| Değişken | Açıklama |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL. Sonunda `/rest/v1/` **olmamalı**. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable anahtar |
| `SUPABASE_SERVICE_ROLE_KEY` | service role anahtarı. **Sadece sunucuda** kullanılır, asla istemciye gönderilmez, repoya eklenmez. |
| `NEXT_PUBLIC_SITE_URL` | Sitenin adresi (yerelde `http://localhost:3000`, canlıda Vercel adresi). E-posta bağlantıları ve paylaşım görselleri için. |

---

## 2. Veritabanı (Supabase SQL Editor)

Sırayla çalıştır:

1. `supabase/migrations/0001_init.sql`: tablolar, trigger'lar, RLS politikaları, Storage bucket'ı ve politikaları
2. `supabase/seed.sql`: 16 ilçe ve kullanıcının doğruladığı başlangıç kurum kayıtları
3. (İsteğe bağlı) `supabase/tests/0001_guards_test.sql`: güvenlik kurallarını test eder (44 kontrol). Sonunda her şeyi geri alır, veritabanında iz bırakmaz.
4. `supabase/migrations/0002_lost_pets.sql`: kayıp/bulundu ilanları (tablolar, trigger'lar, RLS, `lost-pet-photos` bucket'ı)
5. (İsteğe bağlı) `supabase/tests/0002_lost_pets_test.sql`: kayıp ilanı kurallarını test eder (35 kontrol), sonunda geri alır.
6. `supabase/migrations/0003_service_posts.sql`: iş ilanları — bakıcı / gezdirici (tablolar, trigger'lar, RLS, `service-photos` bucket'ı)
7. (İsteğe bağlı) `supabase/tests/0003_service_posts_test.sql`: iş ilanı kurallarını test eder (36 kontrol), sonunda geri alır.
7b. `supabase/migrations/0004_institution_website.sql`: kurumlara web sitesi sütunu, isteğe bağlı kaynak bağlantısı, 444'lü hatlar.
7c. `supabase/migrations/0005_institution_show_in_directory.sql`: "Rehberde göster" alanı; DEMO kurum kaydını rehberden gizler (ilanlar etkilenmez).
7d. `supabase/migrations/0006_account_roles.sql`: hesap türüne göre ilan yetkileri (bireysel / klinik). Ardından isteğe bağlı `supabase/tests/0006_account_roles_test.sql` (20 kontrol, sonunda geri alır).
8. (İsteğe bağlı, demo) `supabase/seed_demo.sql`: 2 örnek kayıp/bulundu ilanı + 3 örnek iş ilanı. Silmek için:
   `delete from lost_pet_posts where is_sample; delete from service_posts where is_sample;`

### Yönetici hesabı

Kayıt arayüzünden yönetici oluşturulmaz. Önce normal bir hesap aç (Supabase → Authentication → Users → **Add user**, ya da sitenin kayıt formu). Sonra SQL Editor'de çalıştır:

```sql
insert into admins (user_id) select id from auth.users where email = 'YONETICI_EPOSTA';
```

Büyük/küçük harf farkı yüzünden satır eklenmezse:

```sql
insert into admins (user_id)
select id from auth.users where lower(email) = lower('YONETICI_EPOSTA')
returning user_id;
```

Yönetici, menüde **Yönetim** bağlantısını görür (`/yonetim`). Yönetici olmayan biri bu adrese girerse ana sayfaya yönlendirilir.

---

## 3. Supabase Auth ayarları

**Authentication → Sign In / Providers → Email:** "Confirm email" açık olmalı.

**Authentication → URL Configuration:**
- Site URL: `NEXT_PUBLIC_SITE_URL` ile aynı (ör. `http://localhost:3000`)
- Redirect URLs: `http://localhost:3000/**` ve canlı adres için `https://ALAN_ADI/**`

**Authentication → Email Templates.** Önerilen ayar budur; bu şablonlarla bağlantı başka bir cihazda açılsa da çalışır.
- *Confirm signup* bağlantısı:
  `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email`
  (Klinik kaydı `/auth/confirm?next=/klinik/panel`, kullanıcı kaydı `/auth/confirm?next=/hesabim` adresini gönderir; şablon ikisine de doğru yönlendirir.)
- *Reset Password* bağlantısı:
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/klinik/yeni-sifre`

Varsayılan şablonlar da çalışır, ama o durumda bağlantı formun doldurulduğu tarayıcıda açılmalıdır.

> Supabase'in yerleşik e-posta servisi saatte birkaç e-postayla sınırlıdır. Canlı kullanım için Authentication → SMTP Settings'ten kendi SMTP sunucunu tanımla.

---

## 4. Kurum verisi (rehber)

**Kurum adı, adres, telefon, saat veya kabul koşulu UYDURULMAZ.** Kurumun web sitesi veya bilginin kaynağı varsa kartta bağlantı olarak gösterilir.

Önce `supabase/migrations/0004_institution_website.sql` çalıştırılmış olmalı (web sitesi sütunu, isteğe bağlı kaynak, 444'lü hatlar).

İki yol var:
- **Yönetim → Kurumlar:** tek tek ekle, düzenle veya pasifleştir. Son kontrol tarihi zorunlu; web sitesi ve kaynak isteğe bağlı.
- **CSV ile toplu ekleme.** Başlık satırı (`data/kurumlar.csv` boş şablondur):
  `ad,tur,ilce,telefon,telefon_turu,web_sitesi,adres,lat,lng` (+ içe aktarılmayan `orijinal_ad`, `not`)

  ```bash
  npm run import:institutions -- --file data/sakarya_kurumlar_eklenecek.csv --dry-run   # rapor (hiçbir şey yazmaz)
  npm run import:institutions -- --file data/sakarya_kurumlar_eklenecek.csv             # içe aktar
  ```

  - `tur`: `veteriner_klinigi`, `barinak`, `bakimevi`. `telefon_turu`: `kurum` (boşsa) veya `belediye_hatti`.
  - `telefon`: E.164 (`+902641234567`) veya 7 haneli 444'lü hat (`4449054`).
  - `web_sitesi` hem web sitesi hem kaynak olarak kaydedilir. `last_checked_at` aktarım günüdür.
  - Aynı ad + ilçe veritabanında zaten varsa satır **atlanır** (güncellenmez) ve raporda listelenir.
  - Bir satır bile hatalıysa hiçbir şey yazılmaz; ekleme tek istekte yapılır.
  - Kaynağı veya tarihi olmayan satır reddedilir. Herhangi bir satırda hata varsa hiçbir satır yazılmaz.

---

## 5. Klinik ve ilan akışı

1. Klinik `/kayit/klinik` sayfasından (menü: **Giriş → Klinik girişi** → "Başvuru yap") başvurur ve e-postasını doğrular. Panelinde "Başvurun inceleniyor." yazar.
2. Yönetici **Yönetim → Başvurular**'da başvuruyu açar ve bilgileri kurumsal kaynaktan doğrular. Sonra başvuruyu ya mevcut bir kuruma bağlar ya da "Yeni kurum kaydı oluştur" ile kurum ekleyerek onaylar. Gerekirse reddeder veya askıya alır; bu ikisinde gerekçe zorunlu.
3. Onaylı klinik **Yeni ilan** ile fotoğraflı ilan gönderir. Fotoğraflar:
   - tarayıcıda en uzun kenarı 1600 px olacak şekilde küçültülür ve WebP'ye çevrilir;
   - sunucuda `sharp` ile bir kez daha WebP'ye çevrilir. Bu iki adım EXIF ve GPS bilgisini siler.
4. Yönetici **Yönetim → İlanlar**'da ilanı ziyaretçinin göreceği haliyle inceler. Seçenekleri: Onayla, Düzeltme iste, Yayından kaldır, "Örnek ilan" işaretini aç/kapat.
5. Yayındaki ilan düzenlenirse tekrar incelemeye düşer. Klinik, hayvan yuva bulunca ilanı "Sahiplendirildi" olarak işaretler.

Tüm kurallar (kim hangi durumu değiştirebilir, en fazla 6 / en az 1 fotoğraf, klinik kendi `status` alanını değiştiremez vb.) veritabanında trigger ve RLS ile zorunlu tutulur. Supabase API'si doğrudan kullanılsa bile aşılamaz.

### Kayıp ve bulundu ilanları

1. Kişi `/kayip-ilanlari` → **İlan ver** ile `/giris/bireysel` sayfasına gelir, `/kayit/bireysel` ile bireysel hesap açar (klinik başvurusu oluşmaz) ve e-postasını doğrular.
2. `/hesabim/ilan/yeni` formunda tür (Kayıp/Bulundu), hayvan türü, ilçe, tarih, belirgin özellikler, açıklama, 1–4 fotoğraf ve telefon girer; telefonun yayımlanmasına onay verir.
3. Yönetici **Yönetim → Kayıp ilanları**'nda Onayla / Düzeltme iste / Yayından kaldır seçeneklerini kullanır.
4. İlan sahibi yayındaki ilanı **Hesabım**'dan "Kavuştu" (veya "Sahibi bulundu") olarak kapatır; telefon numarası silinir. 60 günü geçen ilanlar "Bu ilan eski olabilir" etiketiyle soluk gösterilir.

### İş ilanları (bakıcı / gezdirici)

1. Kişi `/is-ilanlari` → **İlan ver** ile (giriş yoksa `/giris/bireysel` üzerinden) `/hesabim/is-ilani/yeni` formuna gelir. Kayıp ilanlarıyla aynı kullanıcı hesabı kullanılır.
2. İlan tipi (Hizmet arıyorum / Hizmet veriyorum), hizmet türü (Köpek gezdirme, Evde ziyaret/bakım, Konaklama, Diğer), hayvan türü (Fark etmez dahil), ilçe, tarih aralığı veya "Düzenli / esnek", isteğe bağlı ücret, başlık, açıklama, 0–2 fotoğraf ve telefon girer; telefon yayın onayını ve **18 yaş** beyanını işaretler.
3. Yönetici **Yönetim → İş ilanları**'nda Onayla / Düzeltme iste / Yayından kaldır seçeneklerini kullanır.
4. Ziyaretçi akışta "Bakıcı arayanlar" / "Hizmet verenler" sekmeleri ve hizmet türü / ilçe / hayvan türü filtreleriyle arar; ilan sahibini telefonla arar. Akışta, detayda ve formda kalıcı güvenlik notu bulunur.
5. İlan sahibi yayındaki ilanı **Hesabım**'dan "Tamamlandı" (arayan) / "Kapandı" (veren) olarak kapatır; telefon silinir. 45 günü geçen veya tarihi geçmiş ilanlar "Bu ilan eski olabilir" etiketiyle soluk gösterilir.

### Hesap türleri (bireysel / klinik)

- Menüdeki **Giriş** düğmesi iki portal açar: **Bireysel giriş** (`/giris/bireysel`) ve **Klinik girişi** (`/giris/klinik`). Eski `/giris`, `/kayit`, `/klinik/giris`, `/klinik/kayit` adresleri yeni sayfalara yönlendirilir.
- Girişten sonra hesap türüne göre yönlendirilir: klinik → **Panelim**, bireysel → **Hesabım**, yönetici → **Yönetim**. Bir e-posta tek hesap türüne sahiptir.
- **Bireysel hesap:** kayıp + bulundu ilanı, hizmet arıyorum + hizmet veriyorum ilanı.
- **Onaylı klinik:** sahiplendirme ilanı, sadece **Bulundu** ilanı ve sadece **Hizmet veriyorum** ilanı (paneldeki sekmeler: Sahiplendirme ilanlarım / Bulunan hayvan ilanlarım / Hizmet ilanlarım). Bu ilanlarda "Onaylı klinik" rozeti, klinik adı ve kliniğin kurumsal numarası görünür.
- **Onay bekleyen / reddedilmiş / askıdaki klinik:** hiç ilan veremez; askıya alınan kliniğin ilanları akıştan düşer. Kurallar veritabanında da zorunludur (`0006_account_roles.sql`).

---

## İlçe haritası verisi

Ana sayfadaki Sakarya haritası `data/geo/sakarya-ilceler.json` dosyasından çizilir. Sınırları yenilemek için Overpass sorgusunu (`scripts/build-district-map.ts` başında) çalıştırıp çıktıyı `data/kaynak/sakarya-ilceler-osm.json` olarak kaydet, sonra:

```bash
npx tsx scripts/build-district-map.ts            # varsayılan sadeleştirme %15 (~26 KB)
npx tsx scripts/build-district-map.ts --keep 10% # daha küçük dosya
```

Harita verisi © OpenStreetMap katkıcıları (ODbL).

---

## 6. Demo verisi (sadece geliştirme)

```bash
npm run demo:ekle   # "DEMO" klinik hesabı + DEMO kurum + 6 örnek sahiplendirme ilanı (data/demo-fotolar/; tekrar çalıştırınca yeniler)
npm run demo:sil    # hepsini Storage dosyalarıyla birlikte siler
```

> **Sunumdan / canlıya çıkmadan önce `npm run demo:sil` çalıştır.**

---

## 7. Canlıya alma (Vercel)

1. Repoyu Vercel'e bağla.
2. Dört ortam değişkenini Vercel → Settings → Environment Variables'a ekle. `NEXT_PUBLIC_SITE_URL` canlı adres olmalı.
3. Supabase → URL Configuration'a canlı adresi ekle (Site URL + Redirect URLs).
4. `app/kvkk/page.tsx` içindeki geçici `iletisim@sakaryapatirehberi.example` adresini gerçek iletişim adresiyle değiştir.
5. `npm run demo:sil`.

---

## 8. Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` / `npm start` | Üretim derlemesi / çalıştırma |
| `npm run lint` | ESLint |
| `npm run import:institutions` | CSV'den kurum içe aktarma |
| `npm run demo:ekle` / `demo:sil` | Demo verisi |

## Klasör yapısı (özet)

```
app/                 sayfalar (rehber, sahiplendirme, ilan, klinik/*, yonetim/*, kvkk)
  auth/confirm/      e-posta doğrulama ve şifre sıfırlama dönüşü
  og/ilan/[id]/      ilan paylaşım görseli (JPEG)
components/          arayüz bileşenleri
lib/                 supabase client'ları, veri erişimi, server action'lar, zod şemaları, yardımcılar
proxy.ts             oturum yenileme, korumalı sayfalar, yayında olmayan ilana 404
supabase/            migration, seed, SQL testleri
scripts/             CSV içe aktarma, demo verisi
data/kurumlar.csv    kurum CSV şablonu (sakarya_kurumlar_eklenecek.csv: 110 kayıt)
```
