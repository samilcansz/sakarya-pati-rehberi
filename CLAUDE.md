# Sakarya Pati Rehberi — Proje Talimatı (Claude Code için)

Bu dosya projenin tek kaynak spesifikasyonudur. Kod yazarken buradaki kararlara uy; belirsiz bir nokta olursa varsayım yapmadan önce kullanıcıya sor. Arayüz dili **Türkçe**, kod (değişken, dosya adı) **İngilizce**.

---

## 1. Amaç

Sakarya'daki sokak hayvanları için öğrenci sosyal sorumluluk projesi. Üç işlev:

1. **Rehber:** Ziyaretçi ilçesindeki veteriner kliniğini, barınağı veya belediye bakımevini bulur.
2. **Sahiplendirme:** Onaylı veteriner klinikleri fotoğraflı ilan verir, yönetici onaylar, ziyaretçiler akışta görür ve klinikle telefonla iletişime geçer.
3. **Kayıp ilanları:** Hayvanını kaybeden ("Kayıp") veya sahipli olduğunu düşündüğü bir hayvan bulan ("Bulundu") kişi, basit bir kullanıcı hesabıyla fotoğraflı ilan verir; yönetici onaylar; ziyaretçiler ilan sahibini telefonla arar. Ayrıntılar bölüm 5A.
4. **İş ilanları (bakıcı / gezdirici):** Hayvan sahipleri ile hayvan gezdirme ve bakım hizmeti verenleri buluşturur. Aynı kullanıcı hesabıyla "Hizmet arıyorum" veya "Hizmet veriyorum" ilanı verilir; yönetici onaylar; ziyaretçi ilan sahibini telefonla arar. Ayrıntılar bölüm 5B.

İlanlara bakmak için hesap gerekmez. Üç hesap türü vardır: **bireysel** (kayıp/bulundu ve iş ilanı verir), **klinik** (yönetici onaylı; sahiplendirme ilanı, "Bulundu" ilanı ve "Hizmet veriyorum" iş ilanı verir) ve **yönetici**. Giriş iki portala ayrılır (bölüm 5C); bir e-posta tek hesap türüne sahiptir. Mobil öncelikli (mobile-first) tasarım.

**Kapsam dışı:** Sahiplendirme için ziyaretçi ilanı (sahiplendirme ilanını sadece klinikler verir), bağış/ödeme (iş ilanlarında da site üzerinden ödeme yok), mesajlaşma, yorum, bakıcı kimlik doğrulama/puanlama.

---

## 2. Teknoloji

- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase: Postgres, Auth (e-posta + şifre, e-posta doğrulama açık), Storage
- `@supabase/ssr` ile sunucu/istemci client'ları
- Form doğrulama: `zod`
- Deploy: Vercel

### Ortam değişkenleri (`.env.local`)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=   # sadece sunucuda, asla istemciye gönderme
NEXT_PUBLIC_SITE_URL=
```

### Klasör yapısı
```
app/
  page.tsx                      # Ana sayfa
  rehber/page.tsx               # Kurum rehberi
  sahiplendirme/page.tsx        # İlan akışı
  ilan/[id]/page.tsx            # İlan detay
  kvkk/page.tsx                 # Aydınlatma metni
  hakkimizda/page.tsx           # Proje hakkında + kaynaklar (#kaynaklar)
  kayip-ilanlari/page.tsx       # Kayıp/bulundu ilan akışı (bölüm 5A)
  kayip-ilanlari/[id]/page.tsx  # Kayıp/bulundu ilan detay
  giris/bireysel/page.tsx       # Bireysel giriş (bölüm 5C); /giris → buraya yönlendirilir
  giris/klinik/page.tsx         # Klinik girişi; /klinik/giris → buraya yönlendirilir
  kayit/bireysel/page.tsx       # Bireysel kayıt; /kayit → buraya yönlendirilir
  kayit/klinik/page.tsx         # Klinik hesabı + başvuru; /klinik/kayit → buraya yönlendirilir
  hesabim/
    page.tsx                    # Kullanıcının kendi kayıp/bulundu ilanları
    ilan/yeni/page.tsx
    ilan/[id]/duzenle/page.tsx
    is-ilani/yeni/page.tsx       # İş ilanı formu
    is-ilani/[id]/duzenle/page.tsx
  og/kayip/[id]/route.ts        # Kayıp ilanı paylaşım görseli (JPEG)
  og/is/[id]/route.ts           # İş ilanı paylaşım görseli (JPEG, sadece fotoğraflı ilanda)
  is-ilanlari/page.tsx          # İş ilanı akışı (bölüm 5B)
  is-ilanlari/[id]/page.tsx     # İş ilanı detay
  is-ilani-yayinda-degil/page.tsx # Görünmeyen iş ilanı (proxy 404 ile buraya yönlendirir)
  blog/page.tsx, blog/[slug]/page.tsx
  haberler/page.tsx
  klinik/
    kayip-ilani/yeni, kayip-ilani/[id]/duzenle  # Kliniğin "Bulundu" ilanı (bölüm 5C)
    is-ilani/yeni, is-ilani/[id]/duzenle        # Kliniğin "Hizmet veriyorum" ilanı
    panel/page.tsx              # Klinik ilanları + durumları
    ilan/yeni/page.tsx
    ilan/[id]/duzenle/page.tsx
  yonetim/
    page.tsx                    # Bekleyen iş sayaçları
    basvurular/page.tsx
    ilanlar/page.tsx
    kayip-ilanlari/page.tsx     # Kayıp/bulundu ilan onayı
    is-ilanlari/page.tsx        # İş ilanı onayı
    kurumlar/page.tsx           # Kurum ekle/düzenle
lib/
  supabase/{server.ts,client.ts,admin.ts}
  constants.ts                  # İlçeler, türler, etiketler
  phone.ts                      # tel: formatlama
  maps.ts                       # Yol tarifi linki
  image.ts                      # Sıkıştırma + EXIF temizleme
  validation.ts                 # zod şemaları
  utils.ts                      # cn() (clsx + tailwind-merge)
  excerpt.ts                    # Metin özeti (tam cümleler + "…")
components/
  layout/page-header.tsx        # Her sayfanın üst bölümü (PageHeader; bkz. bölüm 5 "Ortak üst menü")
  filters/filter-bar.tsx        # Ortak filtre çubuğu (Veterinerler, Sahiplendirme, Kayıp ve İş ilanları)
  posts/                        # İlan detaylarının ortak parçaları (galeri, iletişim kutusu, mobil Ara çubuğu, boş durum, iskelet)
  guide/guide-map.tsx           # Rehber harita görünümü (Leaflet, yalnızca istemcide; guide-map-inner.tsx)
  home/district-explorer.tsx    # Ana sayfa ilçe haritası
  home/adoption-carousel.tsx    # Ana sayfa sahiplendirme carousel'i
content/
  blog.ts                       # Blog yazıları
  haberler.ts                   # Haberler (kaynak linki zorunlu)
supabase/
  migrations/0001_init.sql
  migrations/0002_lost_pets.sql # Kayıp/bulundu ilanları (bölüm 5A)
  migrations/0003_service_posts.sql # İş ilanları (bölüm 5B)
  migrations/0004_institution_website.sql # Kurum web sitesi, isteğe bağlı kaynak, 444'lü hatlar
  migrations/0005_institution_show_in_directory.sql # Kurumu rehberde gizleme (ör. DEMO kaydı)
  migrations/0006_account_roles.sql # Hesap türüne göre ilan yetkileri (bölüm 5C)
  seed.sql
  seed_demo.sql                 # Eski fotoğrafsız örnekler; yerine `npm run demo:ekle` (scripts/demo-data.ts) kullanılır
  tests/0001_guards_test.sql
  tests/0002_lost_pets_test.sql
  tests/0003_service_posts_test.sql
  tests/0006_account_roles_test.sql
data/
  kurumlar.csv                  # Boş şablon (aynı başlık)
  sakarya_kurumlar_eklenecek.csv # Kullanıcının temizlediği 110 kurum (içe aktarıldı / aktarılacak)
  kaynak/sakarya-ilceler-osm.json # Ham OSM Overpass çıktısı (16 ilçe sınırı, ODbL)
  geo/sakarya-ilceler.json      # Sadeleştirilmiş ilçe haritası (slug + SVG path + etiket noktası)
scripts/
  import-institutions.ts        # CSV → institutions
  build-district-map.ts         # data/kaynak OSM → data/geo/sakarya-ilceler.json (mapshaper ile sadeleştirme)
```

---

## 3. Sabitler

**İlçeler (16, bu sırayla):** Adapazarı, Akyazı, Arifiye, Erenler, Ferizli, Geyve, Hendek, Karapürçek, Karasu, Kaynarca, Kocaali, Pamukova, Sapanca, Serdivan, Söğütlü, Taraklı.
Slug'lar: `adapazari, akyazi, arifiye, erenler, ferizli, geyve, hendek, karapurcek, karasu, kaynarca, kocaali, pamukova, sapanca, serdivan, sogutlu, tarakli`.
Filtrede en başta "Tüm ilçeler" seçeneği bulunur.

**Kurum türleri:** `veteriner_klinigi` → "Veteriner kliniği", `barinak` → "Barınak", `bakimevi` → "Bakımevi".
Rehberdeki tür filtresi: "Tümü" / "Veteriner klinikleri" (`veteriner_klinigi`) / "Barınaklar ve bakımevleri" (`barinak` + `bakimevi`).

**Hayvan türleri:** `kedi` → "Kedi", `kopek` → "Köpek", `diger` → "Diğer".
**Üç durumlu alanlar (aşı, kısırlaştırma):** `evet`, `hayir`, `bilinmiyor`.
**Cinsiyet:** `disi`, `erkek`, `bilinmiyor`.

---

## 4. Veritabanı (`supabase/migrations/0001_init.sql`)

Aşağıdaki şemayı uygula. Davranışı değiştirme; eksik kalan ayrıntıyı tamamlayabilirsin.

```sql
-- ENUM'lar
create type institution_type as enum ('veteriner_klinigi','barinak','bakimevi');
create type phone_label as enum ('kurum','belediye_hatti');
create type clinic_status as enum ('pending','approved','rejected','suspended');
create type listing_status as enum ('pending','needs_changes','published','adopted','removed');
create type species as enum ('kedi','kopek','diger');
create type tri_state as enum ('evet','hayir','bilinmiyor');
create type animal_sex as enum ('disi','erkek','bilinmiyor');

-- İlçeler
create table districts (
  slug text primary key,
  name text not null unique,
  sort_order int not null
);

-- Rehber kayıtları
create table institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type institution_type not null,
  district text not null references districts(slug),
  address text,
  lat double precision,
  lng double precision,
  phone text,                       -- E.164 biçiminde: +902641234567 (444'lü hat: 4449054, bkz. 0004)
  phone_label phone_label default 'kurum',
  hours text,                       -- sadece kurum yayımlamışsa
  acceptance_notes text,            -- sokak hayvanı kabul koşulları, sadece yayımlanmışsa
  website text,                     -- 0004: kurumun kendi sitesi (isteğe bağlı)
  source_url text,                  -- 0004'ten beri isteğe bağlı; doluysa http(s)
  last_checked_at date not null,
  is_active boolean not null default true,
  show_in_directory boolean not null default true, -- 0005: false → aktif ama /rehber'de ve rehber sayılarında yok
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Yöneticiler
create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Klinik hesapları
create table clinic_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  institution_id uuid references institutions(id),   -- onayda bağlanır
  applied_name text not null,
  applied_district text not null references districts(slug),
  applied_phone text not null,
  contact_email text not null,                        -- asla herkese açık gösterilmez
  status clinic_status not null default 'pending',
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  constraint approved_needs_institution
    check (status <> 'approved' or institution_id is not null)
);

-- İlanlar
create table listings (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinic_accounts(id),
  institution_id uuid not null references institutions(id), -- trigger doldurur
  title text not null check (char_length(title) between 2 and 80),
  species species not null,
  district text not null references districts(slug),
  age_text text,                   -- "Yaklaşık 2 yaş" gibi; boşsa "Bilinmiyor"
  sex animal_sex not null default 'bilinmiyor',
  vaccinated tri_state not null default 'bilinmiyor',
  neutered tri_state not null default 'bilinmiyor',
  health_notes text,
  description text not null check (char_length(description) between 20 and 2000),
  status listing_status not null default 'pending',
  review_note text,
  is_sample boolean not null default false,
  published_at timestamptz,
  adopted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  storage_path text not null,
  sort_order int not null default 0,   -- 0 = kapak fotoğrafı
  alt_text text
);

create index on institutions (district, type) where is_active;
create index on listings (status, published_at desc);
create index on listings (district, species) where status = 'published';
```

### Yardımcı fonksiyonlar

```sql
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

create function my_clinic_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from clinic_accounts where user_id = auth.uid() and status = 'approved';
$$;
```

### İlan durum makinesi (trigger ile zorunlu)

Geçişler:

| Kim | Geçiş | Not |
|---|---|---|
| Klinik | (yeni) → `pending` | Insert her zaman `pending` |
| Klinik | `published` / `needs_changes` → `pending` | İçerik (metin veya fotoğraf) değişince otomatik |
| Klinik | `published` → `adopted` | `adopted_at = now()`, onay gerekmez |
| Yönetici | `pending` → `published` | `published_at` ilk yayında `now()`, sonraki onaylarda korunur |
| Yönetici | `pending` → `needs_changes` | `review_note` zorunlu |
| Yönetici | herhangi → `removed` | `review_note` zorunlu |

Klinik `adopted` veya `removed` durumundaki ilanı düzenleyemez. Klinik `status`, `review_note`, `published_at`, `is_sample`, `clinic_id`, `institution_id` alanlarını doğrudan değiştiremez.

```sql
create function listings_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  content_changed boolean;
begin
  if tg_op = 'INSERT' then
    if not is_admin() then
      new.clinic_id := my_clinic_id();
      if new.clinic_id is null then raise exception 'Onaylı klinik hesabı gerekli'; end if;
      new.status := 'pending';
      new.published_at := null;
      new.review_note := null;
      new.is_sample := false;
    end if;
    select institution_id into new.institution_id from clinic_accounts where id = new.clinic_id;
    return new;
  end if;

  -- UPDATE
  new.updated_at := now();
  if is_admin() then
    if new.status = 'published' and old.status <> 'published' and new.published_at is null then
      new.published_at := now();
    end if;
    if new.status in ('needs_changes','removed') and coalesce(new.review_note,'') = '' then
      raise exception 'Gerekçe zorunlu';
    end if;
    return new;
  end if;

  -- Klinik
  if old.clinic_id <> my_clinic_id() then raise exception 'Yetkisiz'; end if;
  if old.status in ('adopted','removed') then raise exception 'Bu ilan değiştirilemez'; end if;

  new.clinic_id := old.clinic_id;
  new.institution_id := old.institution_id;
  new.published_at := old.published_at;
  new.is_sample := old.is_sample;
  new.review_note := old.review_note;

  content_changed := (new.title, new.species, new.district, new.age_text, new.sex,
                      new.vaccinated, new.neutered, new.health_notes, new.description)
                 is distinct from
                     (old.title, old.species, old.district, old.age_text, old.sex,
                      old.vaccinated, old.neutered, old.health_notes, old.description);

  if new.status = 'adopted' and old.status = 'published' and not content_changed then
    new.adopted_at := now();
  elsif content_changed or new.status = 'pending' then
    new.status := 'pending';
    new.review_note := null;
  elsif new.status <> old.status then
    raise exception 'Geçersiz durum değişikliği';
  end if;
  return new;
end $$;

create trigger listings_guard before insert or update on listings
for each row execute function listings_guard();
```

Fotoğraf eklenince/silinince ilanı `pending` durumuna çeken ayrı bir trigger yaz (`listing_photos` üzerinde; yönetici değilse ve ilan `published`/`needs_changes` ise). Silmeden sonra ilanda en az 1 fotoğraf kalmalı.

Klinik hesabı için de benzer bir koruma yaz: klinik kendi kaydında `status`, `institution_id`, `review_note` alanlarını değiştiremez. Onay, ret ve askıya alma sadece yönetici işidir. Klinik askıya alınırsa (`suspended`) o kliniğin `published` ilanları yayından düşer (görünürlük RLS'de `clinic_accounts.status = 'approved'` şartıyla sağlanır).

### RLS

Tüm tablolarda RLS açık.

- `districts`: herkes okur.
- `institutions`: herkes `is_active = true` olanları okur; yazma sadece `is_admin()`.
- `admins`: sadece `is_admin()` okur.
- `clinic_accounts`: kullanıcı kendi satırını okur ve bir kez `insert` eder (`user_id = auth.uid()`, `status = 'pending'`); yönetici hepsini okur/günceller. **Herkese açık okuma yok** (e-posta burada).
- `listings`:
  - Herkes: `status in ('published','adopted')` ve ilanın kliniği `approved` ise okur.
  - Klinik: `clinic_id = my_clinic_id()` olanların hepsini okur, insert/update eder. Delete yok.
  - Yönetici: hepsi.
- `listing_photos`: ilan görünürse fotoğraf da görünür; klinik kendi ilanının fotoğraflarını yönetir; yönetici hepsi.

İlan detayında gösterilen klinik adı ve telefon **`institutions` tablosundan** gelir (`listings.institution_id` üzerinden). `clinic_accounts` hiçbir herkese açık sorguya katılmaz.

### Storage

- Bucket: `listing-photos`, public read.
- Yol: `{clinic_id}/{listing_id}/{uuid}.webp`
- Policy: insert/delete sadece `(storage.foldername(name))[1] = my_clinic_id()::text` veya `is_admin()`.

---

## 5. Sayfalar ve davranış

### Ortak üst menü (`components/layout/site-header.tsx`)
Sayfanın üstünde yüzen kart: `position: fixed`, üstten 16 px, kenarlardan 16 px (`lg`'de 24 px) boşlukla neredeyse tam genişlik; `rounded-3xl`, ince kenarlık. Sayfanın en üstündeyken yarı saydam beyaz + blur (`bg-white/85 backdrop-blur-md`), kaydırılınca (veya menü açıkken) tam beyaz ve daha belirgin gölge. Arkasında beyaz şerit yoktur. Animasyon `motion/react` ile; `prefers-reduced-motion` açıksa animasyon yok.

Sayfa içi bağlantı hedefleri (`[id]`) `scroll-margin-top: var(--nav-anchor)` (menü 16 + 66 px + 24 px) ile menünün altında durur; kaydırma yumuşak, azaltılmış harekette anlık. Menü sabit konumlu ve yüzen bir kart olduğu için sayfalar en üstten başlar (`app/layout.tsx`'te üst boşluk yok); menünün arkasında beyaz şerit kalmaz. Her sayfanın üst bölümü ortak `components/layout/page-header.tsx` (`PageHeader`) ile yapılır: sayfanın en üstüne oturur, menü onun üstünde yüzer; içerik menünün altında kalsın diye üst boşluğu `--nav-offset` (6rem) + ek boşluktur. Türleri: varsayılan (açık yeşil → beyaz → açık turuncu geçişli zemin, isteğe bağlı eyebrow, büyük başlık, giriş), `compact` (form, giriş/kayıt, panel ve yönetim sayfaları), `image` (tam genişlik fotoğraflı, Hakkımızda), yalnızca geri bağlantılı (ilan ve blog detayları), `overlap` (Veterinerler: filtre kartı bölümün üstüne biner). Ana sayfa hero'su kendi üst boşluğunu aynı şekilde verir. Başlıksız mesaj sayfaları (ilan yayında değil, hata) yalnızca `--nav-offset` kadar üst boşlukla başlar.

Soldan sağa:
1. Logo (`components/layout/logo.tsx`, ana sayfaya link): kutusuz, ince çizgili pati ikonu (stroke 1.75, `#14532D`, ~28 px) + iki satır yazı, sola hizalı ve ikonla dikeyde ortalı: üstte "SAKARYA" (11 px, `tracking-[0.2em]`, medium, `#16A34A`), altta "Pati Rehberi" (20 px, Outfit 700, `#14532D`, `leading-none`). Mobilde aynı düzen biraz küçük. Alt bilgide aynı logo koyu zeminde açık tonlarla (ikon ve "SAKARYA" açık yeşil, "Pati Rehberi" beyaz).
2. "Hakkımızda" → `/hakkimizda` (ikon `Info`)
3. "Veterinerler" → `/rehber` (ikon `Stethoscope`). Arayüzde "Rehber" adı yerine her yerde "Veterinerler" kullanılır; URL `/rehber` kalır.
4. "Sahiplendirme" → `/sahiplendirme` (ikon `Heart`)
5. "Kayıp İlanları" → `/kayip-ilanlari` (ikon `Search`)
6. "İş İlanları" → `/is-ilanlari` (ikon `Briefcase`; bakıcı/gezdirici ilanları, bölüm 5B)
7. "Diğer ▾" → açılır mega menü

Masaüstünde (xl, 1280 px ve üstü) tüm öğeler tek satıra sığmalı; 1280 px altında hamburger menü kullanılır. Menü öğeleri hap şeklinde, hover'da açık zemin. İkonlar `lucide-react`, 18 px, yazının solunda, gri; aktif sayfada yeşil ikon ve açık yeşil zemin.

Sağda tek ana düğme: "Giriş" (dolu yeşil `#16A34A`, beyaz kalın yazı, hap, aşağı ok). Tıklayınca sade açılır menü (açıkken ok yukarı döner): ~300 px genişlik, `rounded-[14px]`, ince `#E5E7EB` kenarlık, yumuşak gölge, 8 px iç boşluk; açılış 150 ms opaklık + 4 px aşağıdan (azaltılmış harekette yok). Üstte küçük gri "Giriş yap" başlığı; iki satır: "Bireysel giriş" (ikon `User`, altında "Kayıp ve iş ilanı vermek için" → `/giris/bireysel`) ve "Klinik girişi" (ikon `Stethoscope`, altında "Sahiplendirme ilanı vermek için" → `/giris/klinik`). İkonlar kutusuz, 18 px, stroke 1.75, koyu yeşil; başlık 15 px medium koyu yeşil, açıklama 13 px gri; satır `rounded-[10px]`, hover/odakta `#F0FDF4` zemin ve sağda küçük `ChevronRight`. Altında ince çizgi ve iki küçük bağlantı: "Hesabın yok mu? Kayıt ol" (`/kayit/bireysel`), "Klinik başvurusu" (`/kayit/klinik`). ↑/↓ (Home/End) bağlantılar arasında gezdirir, Giriş düğmesinde ↓ menüyü açar; dışarı tıklayınca, odak çıkınca ve Esc ile kapanır. Giriş yapılmışsa açılır menü yerine tek düğme: bireysel hesapta "Hesabım" (`/hesabim`), klinik hesabında (her durumda) "Panelim" (`/klinik/panel`), yöneticide "Yönetim" (`/yonetim`, bekleyen iş rozetiyle). Turuncu "Sahiplendir" düğmesi yok.

**"Diğer" mega menü:** kart aşağı doğru genişler.
- Sütun 1, eyebrow "Keşfet": Blog (`/blog`), Haberler (`/haberler`, "Yeni" rozeti)
- Sütun 2, eyebrow "Proje": Kaynaklarımız (`/hakkimizda#kaynaklar`), KVKK Aydınlatma Metni (`/kvkk`)
- Sağda görsel kartı (tıklanınca `/blog`): `public/images/menu.webp` (yapay zekâ ile üretilmiş, en uzun kenar 1200 px; alt metin "Pencere kenarında defter ve çay fincanının yanında uyuyan tekir kedi"), altta gradient üstünde "Blog ve haberler" + küçük ikinci satır "Sakarya'daki patili dostlar hakkında yazılar".
- Dışarı tıklayınca, odak menüden çıkınca ve Esc'ye basınca kapanır (Esc odağı "Diğer" düğmesine geri verir). `aria-expanded` / `aria-controls`; klavyeyle açılınca odak ilk linke geçer.

**Mobil (xl altı):** hamburger; açılınca aynı kart aşağı genişler. Sıra: Hakkımızda, Veterinerler, Sahiplendirme, Kayıp İlanları, İş İlanları, "Diğer" başlığı altında Blog, Haberler, KVKK. En altta aynı sade giriş bölümü (masaüstü açılır menüyle aynı satırlar ve bağlantılar, tam genişlik; dokunmatikte ok hep görünür) (giriş yapılmışsa tek düğme: "Hesabım" / "Panelim" / "Yönetim"). Link seçilince veya sayfa değişince menü kapanır.

### Alt bilgi (her sayfada)
`components/layout/site-footer.tsx` + `footer-wordmark.tsx`; 21st.dev "Wordmark Reveal Footer" (dhxwhy) düzeninden elle uyarlandı (shadcn kurulmaz; bülten formu, durum göstergesi, şehir saatleri ve sosyal medya ikonları yok).
- Zemin koyu yeşil `#14532D`; beyaz zeminin üstüne oturan blok gibi, üst köşeler yuvarlak (`rounded-t-[28px]`, masaüstünde `rounded-t-[40px]`); renk geçiş bandı yok. Ayırıcı çizgiler beyaz %10; bağlantılar beyaz %75, hover'da %100; sütun başlıkları küçük, büyük harf, geniş harf aralığı, `#86EFAC`.
- Sol üst: logo (açık tonlu) + "Sakarya'daki sokak hayvanları için veteriner, barınak ve sahiplendirme rehberi. Bir öğrenci sosyal sorumluluk projesi."
- Sütunlar: **Rehber** (Veterinerler, Sahiplendirme, Kayıp ilanları, İş ilanları) · **Keşfet** (Blog, Haberler, Hakkımızda) · **Hesap** (Bireysel giriş, Klinik girişi, Klinik başvurusu) · **Proje** (Kaynaklarımız, KVKK Aydınlatma Metni).
- Alt satır: solda "© 2026 Sakarya Pati Rehberi"; sağda "Harita verisi © OpenStreetMap katkıcıları" (bağlantılı) · "Görseller yapay zekâ ile üretilmiştir" · "KVKK".
- Footer yüksekliği en az `calc(100svh - 140px)` (mobilde `calc(100svh - 96px)`): sayfanın sonuna inilince menünün altında ~140 px beyaz alan (SSS'nin sonu) görünür, footer ekranın geri kalanını doldurur. İçerik üst kenardan 72 px aşağıda başlar; fazla yükseklik bağlantılar ile telif satırı arasındaki boşluğa gider. İçerik sığmazsa bu boşluk küçülür (en az 48 px), footer uzar; yazı hep en altta ve aynı oranda kesilir.
- En altta tek satır dev "pati rehberi" yazısı (küçük harf, Outfit 800, harf aralığı -0.04em, beyaz; yansıma ve zemin çizgisi yok): içerik container'ıyla sınırlı değil, footer'ın neredeyse tam genişliğine yayılır (kenarlardan ~24 px; boyut genişliğe göre ölçülür, JS yokken `calc((100vw - 48px) / 5.04)`), asla alt satıra kaymaz, yatay taşma yok. Yazının üst ~%70'i görünür; alt ~%30'u (p kuyruğu, yuvarlakların altı) footer'ın alt kenarında kesilir, harflerin üstü ve i noktaları kesilmez. Footer yazının kesildiği yerde biter. Telif satırı ile i noktaları arası ~40 px. Kaydırınca hafifçe aşağıdan yukarı + opaklıkla belirir (azaltılmış harekette yok).
- Mobilde logo bloğu tam genişlik, sütunlar 2×2, yazı en altta.

### Ana sayfa `/`
Tanıtım sitesi (landing page) düzeni; her bölüm tam genişlikte ve bol boşluklu, sırasıyla:
1. **Hero** (sade): fotoğraf `public/images/hero.webp` (yapay zekâ ile üretilmiş; köpek ve kedi sağda, sol boş; alt metin "Parkta çimenlerin üzerinde yan yana oturan, kulağında sarı küpe olan bir sokak köpeği ve tekir kedi"). Yükseklik mobilde `100svh`, masaüstünde `92svh` (alt kenarın yuvarlaklığı ilk ekranda görünür). Hero sayfa kenarlarına kadar uzanır, alt köşeleri yuvarlak (`rounded-b-[28px]`, masaüstünde `rounded-b-[40px]`); köşelerin arkasında ve hemen altında harita bölümünün açık yeşil zemini başlar. Alt sis/gradient katmanı ve "aşağı kaydır" oku yok. Yeşil katman yok; okunurluk için geniş ekranda solda `from-black/55` koyu geçiş, mobilde alttan yukarı koyu geçiş.
   - Başlık "Sakarya'da patili dostlara yardım et": tamamen beyaz (vurgu rengi yok), Outfit 600, `clamp(44px, 6vw, 84px)`, `leading-[1.02]`, `tracking-[-0.03em]`, en fazla 2 satır, çok hafif text-shadow.
   - Alt metin (başlıktan 20 px aşağıda, beyaz %85, 18–20 px, en fazla ~52 karakter): "Bulunduğun ilçedeki veteriner kliniklerini, barınakları ve bakımevlerini bul; yuva arayan hayvanların ilanlarını incele."
   - Düğmeler (ortak `components/ui/button.tsx`; yan yana, mobilde alt alta tam genişlik; 48 px, 15 px medium, 18 px ikon): "Veteriner bul" + ArrowRight (`solid-light`: beyaz zemin, koyu yeşil yazı; hover `#F0FDF4`, ok 2 px kayar) → `/rehber`; "Sahiplendirme ilanları" (`glass`: `bg-white/10` + blur, beyaz %35 çerçeve; hover `bg-white/20`) → `/sahiplendirme`.
   - Düğmelerin 24 px altında küçük satır (14 px, beyaz %70): "{kurum sayısı} kurum · 16 ilçe · Tamamen ücretsiz" (kurum sayısı veritabanından canlı).
2. **İlçe haritası** (`components/home/district-explorer.tsx`, `id="ilce-secimi"`): tam genişlik, açık yeşil zemin (`#F0FDF4`), kart yok, üst-alt boşluk en az 96 px; bölüm hep görünür, kaydırınca yalnızca içerik belirir. Editoryal düzen (dashboard değil): solda üstte başlık "Sakarya'nın 16 ilçesinde yardım yakınında", tek satır açıklama.
   - **Harita** (masaüstünde ~%60 sol sütun): `data/geo/sakarya-ilceler.json` (OSM sınırları, `scripts/build-district-map.ts` ile sadeleştirilmiş, < 60 KB). İlçe rengi rehberdeki aktif + `show_in_directory` kurum sayısına göre düşük doygunlukta 4 yeşil ton (1–3 `#D6EDDD`, 4–7 `#AED8BC`, 8–15 `#7DBB93`, 16+ `#4D9B6A`); 0 kurum açık gri `#E7E5E4`. Sınırlar ince beyaz (1.5 px). Hover'da sadece hafif koyulaşma + tooltip "Serdivan · 21 klinik · 0 barınak". Seçili ilçe koyu yeşil, ince turuncu (`#F97316`) kenarlık. İlçe adları küçük etiket; sığmayan küçük ilçelerde sadece hover/seçimde. Altta renk açıklaması ve "Harita verisi © OpenStreetMap katkıcıları". Gölge, kalın kenarlık, parlak renk yok.
   - **Panel** (~%40 sağ sütun, kart kutusu yok, düz liste): ilçe adı büyük başlık; sayılar düz metin ("25 veteriner kliniği · 2 barınak ve bakımevi"); o ilçeden 3 kurum (telefonu olanlar önce) ince çizgilerle ayrılmış satırlar: ad + tür ve kısa adres, sağda küçük telefon ikonu (`tel:`); en altta metin bağlantısı "Tüm kurumları gör →" (`/rehber?ilce={slug}`). 0 kurumlu ilçede "Bu ilçe için henüz doğrulanmış kayıt yok." + "Tüm ilçeleri gör →" (`/rehber`). Varsayılan seçili ilçe Adapazarı. Panel değişimi yumuşak geçişle (azaltılmış harekette yok).
   - **Mobil (< 768 px):** harita üstte tam genişlik (dokunarak seçilir), altında "İlçe seç" açılır listesi, sonra panel.
   - **Erişilebilirlik:** her ilçe klavyeyle seçilir (`tabindex`, Enter/Space, `aria-pressed`), `aria-label` "Serdivan, 21 kurum"; ekran okuyucuya haritanın metin karşılığı olarak ilçe listesi (sayılarıyla) sunulur; panel `aria-live`.
   - **Veri:** sayılar ve mini kartlar sunucuda tek sorguyla (`getDistrictOverview`, sayfa açılışında); seçim değişince yeni istek atılmaz.
3. **Yuva arayan dostlarımız** (`components/home/adoption-carousel.tsx`; 21st.dev "CalendlyCarousel" bileşeninden uyarlandı, `motion/react` ile): düz krem zemin (`#FFF8EE`), üstte harita bölümünün açık yeşilinden yumuşak renk geçişi; ekstra görsel yok. Sola hizalı başlık "Yuva arayan dostlarımız" + bir satır açıklama, sağda aynı hizada "Tüm ilanları gör →" (`/sahiplendirme`); altta düğme yok.
   - Veri: yayındaki en yeni 6 sahiplendirme ilanı, sunucuda tek sorgu (`getCarouselListings`). Aktif kart: büyük başlık hayvanın adı; italik alıntı açıklamanın ilk ~160 karakteri (tam cümlelerle, devamı varsa "…"); üst etiket "Köpek · Yaklaşık 3 yaş · Adapazarı" (bilinmeyen alan atlanır); alt etiket klinik adı; kapak fotoğrafı `next/image` (alt metni ilanın alt metni); `is_sample` ise fotoğrafın sol üstünde küçük "Örnek ilan"; metnin sonunda "İlanı gör →" (`/ilan/[id]`); aktif karta tıklamak da detaya gider. Mobilde kart dikey (fotoğraf üstte).
   - Yan kartlar ilan sayısına göre: 1 → sadece aktif kart, otomatik oynatma yok; 2 → yalnızca bir yan kart; 3–4 → ±1; 5+ → masaüstünde ±2. Aynı ilan ekranda iki kez görünmez. 6 sn'de bir otomatik geçer (ilerleme çubuğu `#16A34A`); fare üstündeyken veya klavye odağı içerideyken durur; ←/→ tuşlarıyla gezilir; `prefers-reduced-motion` açıksa otomatik oynatma ve yay animasyonu yok.
   - Erişilebilirlik: region "Sahiplendirme ilanları", tablist "İlanlar", sekmeler "İlan 1: Karabaş"; yan kartlar ekran okuyucudan gizli; otomatik oynarken `aria-live` kapalı.
   - İlan yoksa: sade kart "Yakında yuva arayan dostlarımız burada olacak" + "Klinik misin? İlan ver" (`/kayit/klinik`).
4. **Rakamlar şeridi** (koyu yeşil): 16 ilçe, rehberdeki aktif kurum sayısı, yayındaki ilan sayısı (veritabanından canlı).
5. **Klinikler için:** açık yeşil zemin, masaüstünde iki sütun: solda fotoğraf (`public/images/veteriner.webp`, 5:4, `rounded-3xl`, alt metin "Veteriner hekimin elleri muayene masasında sakin bir tekir kediyi tutuyor"), sağda başlık "Veteriner kliniği misin?" + alt metin "Yuva arayan dostların ilanlarını Sakarya'daki hayvanseverlere ulaştır." + 3 madde (Ücretsiz / Onaylı hesap / İlanını kolayca yönet): kart kutusu yok, solda kutusuz 22 px yeşil ikon, kalın başlık + tek satır açıklama, satırlar arasında ince `#DCFCE7` çizgi. Altta "Klinik başvurusu yap →" (`/kayit/klinik`) + "Hesabın var mı? Giriş yap" (`/giris/klinik`). Mobilde fotoğraf üstte. Etiket (hap) yok.
   - Hemen altında ince, tam genişlik krem şerit (`#FFF8EE`, ortalı, tek satır): "Hayvanını mı kaybettin ya da bakıcı mı arıyorsun? Ücretsiz bireysel hesap aç, ilan ver." + "Hesap aç →" (`/kayit/bireysel`). Klinik bölümünden şeride ve şeritten SSS'ye yumuşak renk geçişi.
6. **SSS** (`components/home/faq-accordion.tsx`): beyaz zemin, üstteki krem şeritten yumuşak geçiş; etiket (hap) yok. Masaüstünde iki sütun: solda (~%35, `sticky top-28`) başlık "Sık sorulan sorular", tek satır "Rehber, ilanlar ve hesaplar hakkında kısa cevaplar." ve "Cevabını bulamadın mı? Hakkımızda sayfasına göz at →" (`/hakkimizda`); sağda (~%65) akordeon. Mobilde tek sütun, başlık üstte.
   - Akordeon: kutu/dolgu yok, satırlar arasında ve üstte/altta ince `#DCFCE7` çizgi; soru Outfit 600, 18–20 px, koyu yeşil; sağda ince 20 px artı, açılınca eksiye döner; cevap Plus Jakarta Sans, gri-yeşil, en fazla ~65 karakter satır. Yumuşak açılma (azaltılmış harekette yok); aynı anda tek soru açık. Cevaplardaki sayfa adları ilgili sayfalara bağlantıdır.
   - 7 soru, bu sırayla: Sakarya Pati Rehberi ne işe yarar? / Bir hayvanı nasıl sahiplenebilirim? / Rehberdeki bilgiler nereden geliyor? / Hayvanımı kaybettim, ne yapmalıyım? / Bakıcı veya gezdirici ilanlarında nelere dikkat etmeliyim? / Veteriner kliniği olarak nasıl ilan veririm? / Sokakta yaralı bir hayvan bulursam ne yapmalıyım? Cevaplar kısa ve sitenin gerçek işleyişine göre; uydurma bilgi veya telefon numarası yok.

### Rehber `/rehber`
- Üst bölüm (`PageHeader`, etiket yok): başlık "Yakınındaki veterineri bul", alt metin "İlçeni seç; veteriner kliniklerini, barınakları ve bakımevlerini gör, tek dokunuşla ara ya da yol tarifi al."
- Filtreler URL query'de: `ilce`, `tur` (`tumu|veteriner|barinak`), `q`, `gorunum` (`harita`; yoksa liste). Filtre değişince URL güncellenir (`router.replace`), sayfa yenilense de korunur.
- **Arama çubuğu** (`components/guide/guide-shell.tsx`): tek parça, beyaz, `rounded-full`, ince kenarlık, yumuşak gölge, ~64 px: solda ilçe seçici (MapPin + "Tüm ilçeler", özel açılır liste, 16 ilçe; klavyeyle ↑/↓, Enter, Esc), ince dikey ayırıcı, arama girişi (Search + "Kurum adıyla ara"; büyük/küçük harf ve Türkçe karakter duyarsız), en sağda temizle (X; yalnızca filtre varken, `/rehber` görünümüne döner). Altında sekmeler "Tümü 109 · Veteriner klinikleri 102 · Barınak ve bakımevleri 7" (sayılar ilçe + aramaya göre canlı; seçili koyu yeşil + 2 px alt çizgi, diğerleri gri; hap/kutu yok). Kaydırınca arama çubuğu + sekmeler menünün altında yapışkan (beyaz/blur). Mobilde ilçe ve arama alt alta, sekmeler yatay kaydırılır.
- Sadece `is_active` ve `show_in_directory` olan kurumlar listelenir ve sayılır (ana sayfadaki kurum sayısı da). `show_in_directory = false` kurum aktif kalır: ona bağlı ilanlarda klinik adı/telefonu ve klinik paneli çalışır.
- **Bilgi satırı:** solda "{n} kurum" (ilçe seçiliyse "Hendek'te 8 kurum"), sağda küçük gri "Bilgiler {Ay Yıl}'da derlendi · Gitmeden önce arayarak teyit edin" (tarih kurumların en yeni `last_checked_at` değerinden) ve "Liste | Harita" anahtarı.
- Sıralama: klinikler alfabetik, sonra barınak/bakımevi. "Tüm ilçeler" seçiliyken liste ilçe sırasına göre gruplanır (grup başlığı "Adapazarı · 26"); ilçe seçiliyken gruplama yok.
- **Harita görünümü** (`?gorunum=harita`, `components/guide/guide-map*.tsx`): Leaflet + OpenStreetMap karoları (`react-leaflet`, yalnızca istemcide), filtreye uyan kurumlar işaretçi olarak (klinik yeşil, barınak/bakımevi turuncu); tıklanınca küçük kutu (ad, tür, telefon, Ara, Yol tarifi). Koordinatı olmayanlar haritada yok, altta "{n} kurumun konumu yok" notu. ~70vh, köşeler yuvarlak, OSM atfı harita köşesinde.
- **Boş sonuç mesajları** (kedi çizimiyle):
  - İlçe + barınak filtresi boşsa: "{İlçe} için rehberimizde doğrulanmış barınak veya bakımevi kaydı bulunamadı." + düğme "Tüm ilçelerdeki barınakları göster" → `/rehber?tur=barinak`
  - İlçe + veteriner boşsa: aynı kalıp, "veteriner kliniği".
  - Arama boşsa: "\"{q}\" ile eşleşen kurum bulunamadı."
- **Kompakt kurum kartı** (`components/guide/institution-card.tsx`; masaüstü 3, tablet 2, mobil 1 sütun): beyaz, ince kenarlık, köşe 20 px, çok hafif gölge; hover'da kenarlık koyulaşır ve hafif kalkar.
  - Üst satır 13 px gri: "Veteriner kliniği · Hendek" (barınak/bakımevinde tür adı turuncu tonlu); `phone_label = 'belediye_hatti'` ise yanında küçük "Belediye hattı".
  - Ad: Outfit 600, 18 px, koyu yeşil, en fazla 2 satır.
  - Adres (varsa): tek satır, taşan kısım "…", MapPin ikonlu, gri; yol tarifi linki (yeni sekme), `title` tam adres. Yol tarifi: koordinat varsa `https://www.google.com/maps/dir/?api=1&destination={lat},{lng}`, yoksa `...&destination={encodeURIComponent(name + ', ' + address)}`.
  - Alt satır (ince ayırıcı üstünde): solda telefon (tabular-nums, `tel:`), sağda yuvarlak ikon düğmeler: Ara (dolu `#16A34A`, Phone), Yol tarifi (çerçeveli, Navigation), Web sitesi (çerçeveli, Globe; yalnızca varsa). Her düğmede `aria-label` ("Ara: {ad}") ve hover/odakta küçük ipucu. Masaüstünde 40 px, mobilde ≥ 44 px (Ara daha büyük). Telefon yoksa solda gri "Telefon bilgisi yok", Ara düğmesi yok.
  - Kartta son kontrol tarihi, "Gitmeden önce…" notu, kaynak linki, çalışma saatleri ve kabul koşulları gösterilmez (tarih ve uyarı bilgi satırında).

### Sahiplendirme akışı `/sahiplendirme`
- Üst bölüm (`PageHeader`, etiket yok): "Yuva arayan dostlarımız" + "Bir patiye yuva ol. İlanları onaylı veteriner klinikleri verir; sahiplendirme görüşmesi klinikle yapılır."
- Sadece `published` ilanlar, `published_at desc`. Filtreler (URL query): `ilce`, `tur` (`kedi|kopek|diger`), `q` (ilan başlığında, büyük/küçük harf ve Türkçe karakter duyarsız). Sayfalama: 12'şer, "Daha fazla göster" (`sayfa`).
- **Filtre çubuğu:** /rehber ile aynı ortak bileşen (`components/filters/filter-bar.tsx`): ilçe seçici | ayırıcı | "İsimle ara" | temizle; altında alt çizgili sayılı sekmeler "Tümü 6 · Kedi 4 · Köpek 2 · Diğer 0" (ilçe + aramaya göre canlı; 0 olan da tıklanabilir). Yapışkan davranış aynı.
- **"Sahiplenme nasıl olur?" şeridi** (filtrelerin altında, kutusuz, tek satır; mobilde alt alta): yeşil daire içinde numaralı 3 adım "İlanı incele → Klinikle görüş → Yeni dostunu evine götür" + küçük gri not "Sahiplendirme ücretsizdir; görüşme ve teslim klinikte yapılır."
- **Kart** (`components/listings/listing-card.tsx`; masaüstü 3, tablet 2, mobil 1 sütun; tüm kart `/ilan/[id]`): fotoğraf 4:5, köşe 24 px, kartın ana gövdesi; altta koyu geçiş üstünde hayvanın adı (Outfit 700, 24 px, beyaz). Sol üstte `is_sample` ise sade "Örnek ilan" (12 px, yarı saydam beyaz). Sağ üstte yalnızca değeri "evet" olanlar için "Aşılı" (ShieldCheck) / "Kısır" etiketleri. Fotoğrafın altında arka plansız tek satır "Köpek · Erkek · Yaklaşık 3 yaş · Adapazarı" (bilinmeyen alanlar atlanır) ve küçük gri klinik adı; hap yok. Hover: fotoğraf 1.03 büyür, adın yanında ok belirir. `next/image`, ilk 3 kart `priority`.
- **"Yuvasını bulanlar"** (liste sonrası, yalnızca `adopted` ilan varsa): "Bu dostlarımız yeni ailelerine kavuştu."; yatay kaydırılan küçük kartlar (kare, hafif soluk fotoğraf, kalp + "Sahiplendirildi", altında ad ve ilçe); en fazla 8, en yeni sahiplendirilen önce.
- Boş durumlar (sade ikon + metin, çizim yok):
  - Hiç yayındaki ilan yoksa: "Şu anda yayımlanmış ilan bulunmuyor."
  - Filtreye uyan yoksa: "Seçtiğiniz filtrelere uygun ilan bulunamadı." + "Filtreleri temizle".

### İlan detay `/ilan/[id]`
- Masaüstünde iki sütun: solda galeri (ana fotoğraf 4:5 + küçük önizlemeler, tıklayınca değişir; `is_sample` ise fotoğrafta "Örnek ilan"), sağda yapışkan bilgi sütunu: ad (büyük), tek satır özet, "Yayın tarihi: {gg.aa.yyyy}" küçük gri; ince çizgi; 2 sütunlu bilgi tablosu (Tür, Cinsiyet, Yaş, İlçe, Aşı, Kısırlaştırma — "Evet" / "Hayır" / "Bilinmiyor"); ince çizgi; "Hikâyesi" + varsa "Sağlık notu"; ince çizgi; klinik kutusu (klinik adı, ilçe, telefon — `institutions`'tan) + büyük "Klinikle iletişime geç" (`tel:`) + ikincil "WhatsApp'ta paylaş" ve "Bağlantıyı kopyala". Altında not: "Sahiplendirme görüşmesi ve teslim süreci klinikle yürütülür. Sahiplendirme ücretsizdir."
- Mobilde fotoğraf üstte tam genişlik, bilgiler altta; "Klinikle iletişime geç" ekranın altında sabit çubukta (güvenli alan dahil).
- `adopted` ise fotoğrafın üstünde "Bu dost yuvasını buldu" bandı; iletişim ve paylaşım düğmeleri gizli.
- Sayfanın altında "Diğer yuva arayanlar": aynı türden 3 ilan (yetmezse en yenilerle tamamlanır), liste kartıyla aynı.
- Görünmeyen ilan (yok, `pending`, `removed` vb.): "Bu ilan şu anda yayında değil." + "Diğer ilanlara göz at" linki (404 yerine bu sayfa, HTTP 404 status ile).
- `generateMetadata`: başlık + açıklama + kapak fotoğrafı OG görseli (WhatsApp paylaşımı için).

### Klinik kayıt ve giriş
Giriş/kayıt adresleri ve yönlendirme kuralları bölüm 5C'de.
- `/kayit/klinik`: e-posta + şifre ile Supabase hesabı + başvuru alanları: klinik adı, ilçe, kurumsal telefon, e-posta. KVKK onay kutusu (zorunlu, `/kvkk` linkli). Gönderince: "Başvurun alındı. E-posta adresini doğruladıktan sonra yönetici bilgilerini kurumsal kaynaklardan kontrol edip hesabını onaylayacak."
- `/giris/klinik`: e-posta + şifre, "Şifremi unuttum" (Supabase reset).
- Giriş sonrası `/klinik/panel`:
  - `pending`: "Başvurun inceleniyor."
  - `rejected`: "Başvurun onaylanmadı." + `review_note`
  - `suspended`: "Hesabın askıya alındı." + `review_note`
  - `approved`: sekmeli panel (aşağıda).

### Klinik paneli `/klinik/panel`
- Sekmeler (URL: `?sekme=sahiplendirme|bulunan|hizmet`, varsayılan sahiplendirme): "Sahiplendirme ilanlarım", "Bulunan hayvan ilanlarım", "Hizmet ilanlarım". Her sekmede "Yeni ilan" düğmesi (`/klinik/ilan/yeni`, `/klinik/kayip-ilani/yeni`, `/klinik/is-ilani/yeni`). Bulunan ve hizmet ilanlarında durum rozetleri, gerekçe ve işlemler `/hesabim`'dakiyle aynıdır.
- Sahiplendirme sekmesinde kliniğin tüm ilanları, durum rozetleriyle: "İncelemede", "Düzeltme gerekli", "Yayında", "Sahiplendirildi", "Yayından kaldırıldı".
- `needs_changes` ve `removed` ilanlarda yönetici gerekçesi görünür.
- İşlemler: "Düzenle" (`pending`, `needs_changes`, `published`), "Sahiplendirildi olarak işaretle" (sadece `published`, onay diyaloğu ile).
- Yayındaki ilan düzenlenirken uyarı: "Değişiklik kaydedilince ilan tekrar incelemeye alınır ve onaylanana kadar akışta görünmez."

### İlan formu (`yeni` / `duzenle`)
- Zorunlu: ad veya kısa başlık, tür, ilçe (varsayılan: kliniğin ilçesi), açıklama, en az 1 fotoğraf.
- İsteğe bağlı: yaklaşık yaş (serbest metin), cinsiyet, aşı, kısırlaştırma (varsayılan "Bilinmiyor"), sağlık notları.
- Açıklama yardım metni: "Hayvanın davranışları, bakım ihtiyacı ve varsa sahiplendirme koşulları."
- Fotoğraf yanında sabit uyarı: "Yalnızca yayımlanmasına izin verilen fotoğrafları yükleyin. Fotoğrafta kişisel bilgi (yüz, plaka, adres, telefon vb.) görünmemelidir."
- Fotoğraf: en fazla 6 adet, her biri ≤ 10 MB (sıkıştırmadan önce), JPEG/PNG/WebP/HEIC. Sıralama ve kapak seçimi (ilk fotoğraf kapak).
- **Yüklemeden önce istemcide** (`lib/image.ts`): canvas ile yeniden kodla → en uzun kenar 1600 px, WebP kalite 0.8. Bu işlem EXIF/GPS bilgisini siler. HEIC desteklenmiyorsa kullanıcıya JPEG yüklemesini söyle.
- İletişim bölümü düzenlenemez; kliniğin onaylı kurumsal numarası salt okunur gösterilir.
- Gönderince: "İlanın incelemeye alındı."

### Yönetim paneli `/yonetim`
Sadece `is_admin()`. Değilse `/` adresine yönlendir. Tüm yazma işlemleri server action ile yapılır ve sunucuda tekrar `is_admin()` kontrolü yapılır.

- **Özet:** bekleyen başvuru sayısı, bekleyen ilan sayısı (menüde rozet olarak da).
- **Başvurular:** başvuru bilgileri (e-posta dahil — sadece burada görünür). İşlemler:
  - "Onayla": mevcut bir `institution` seç (aynı ilçedeki kliniklerden arama) veya "Yeni kurum kaydı oluştur" (kurum formu açılır, kaynak URL zorunlu). Onaylanınca `institution_id` bağlanır.
  - "Reddet" (gerekçe zorunlu), "Askıya al" (gerekçe zorunlu).
  - Ekranda hatırlatma: "Klinik adı, adresi ve telefonunu kamuya açık kurumsal kaynaktan doğrulayın."
- **İlanlar:** sekmeler "Bekleyen" / "Yayında" / "Tümü". İlan önizlemesi (ziyaretçinin göreceği haliyle). İşlemler: "Onayla", "Düzeltme iste" (gerekçe), "Yayından kaldır" (gerekçe), "Örnek ilan" işaretini aç/kapat.
- **Kurumlar:** liste + filtre; ekle/düzenle/pasifleştir. Alanlar: ad, tür, ilçe, adres, lat/lng (isteğe bağlı), telefon, telefon etiketi, çalışma saatleri, kabul koşulları, web sitesi (isteğe bağlı), kaynak URL (isteğe bağlı), "Rehberde göster" anahtarı (varsayılan açık), son kontrol tarihi (zorunlu, varsayılan bugün). Listede rehberde gizli kurum "Rehberde gizli" rozetiyle görünür.

### Önbellek
İlan ve rehber sayfaları güncel veri göstermeli. `/`, `/sahiplendirme`, `/ilan/[id]`, `/rehber` için `export const dynamic = 'force-dynamic'` kullan **veya** her yazma işleminden sonra ilgili yollar için `revalidatePath` çağır. Demo gereksinimi: yönetici onayladıktan sonra başka bir cihazda sayfa yenilenince ilan görünmeli.

### KVKK `/kvkk`
Hukuki belge düzeni: `PageHeader` (compact, etiket yok) + "Son güncelleme: 9 Aralık 2026"; masaüstünde solda yapışkan numaralı içindekiler (aktif bölüm vurgulu, `components/legal/toc.tsx`), sağda ~720 px okuma genişliğinde metin; mobilde içindekiler üstte açılır liste. Kısa, sade Türkçe; uydurma şirket/unvan yok. Bölümler:
1. Veri sorumlusu: "Sakarya Pati Rehberi, bir öğrenci sosyal sorumluluk projesidir." + iletişim (geçici `iletisim@sakaryapatirehberi.example`; yayından önce gerçek adresle değiştirilir).
2. Hangi verileri işliyoruz: klinik başvurusu (klinik adı, ilçe, kurumsal telefon, e-posta), bireysel hesap (e-posta), ilanlarda yayımlanması ayrıca onaylanan telefon ve ilan bilgileri, iş ilanında 18 yaş beyanının zamanı, ilan fotoğrafları (konum bilgisi silinerek), oturum için zorunlu teknik çerezler. Hesap açmayan ziyaretçiden kişisel veri toplanmaz.
3. Amaçlar: hesap doğrulama, ilanların yayımlanması ve yönetimi, kötüye kullanımın önlenmesi.
4. Hukuki sebep: ilan telefonu için açık rıza (ayrı onay kutusu), diğerleri hizmetin sunulması için gerekli olması.
5. Kimlerle paylaşılır / nerede saklanır: Supabase (veritabanı ve dosya depolama, AB bölgesi) ve Vercel (barındırma) → yurt dışına aktarım; e-posta kamuya gösterilmez, ilanlarda yalnızca onaylanan telefon görünür; harita görünümünde karolar OpenStreetMap sunucularından yüklenir.
6. Saklama süresi: hesap silinene veya ilan kaldırılana kadar; ilan kapanınca/kaldırılınca telefon hemen silinir; kapanan ilanın geri kalanının silinmesi e-postayla istenebilir (otomatik silme yok).
7. Hakların (KVKK 11. madde): bilgi talep etme, düzeltme, silme, itiraz; başvuru `iletisim@sakaryapatirehberi.example`.
8. Çerezler: yalnızca oturum için zorunlu çerezler; reklam/analiz/izleme çerezi yok.
Altta küçük gri not: "Bu metin bir öğrenci projesi için hazırlanmıştır." Kayıt formlarındaki KVKK onay kutusu bu sayfaya bağlıdır.

### Hakkımızda `/hakkimizda`
Editoryal düzen (dashboard/uygulama görünümü değil), sırasıyla:
1. **Üst bölüm** (`PageHeader` fotoğraflı türü): `public/images/hakkimizda.webp` (yapay zekâ ile üretilmiş; alt metin "Gönüllünün elleri parkta sokak kedisine mama koyuyor"), tam genişlik, ~60vh, solda hafif koyu geçiş (mobilde alttan), beyaz başlık "Sakarya'daki patili dostlar için bir öğrenci projesi" + 2 satırlık açıklama. Etiket (hap) yok.
2. **Rakam şeridi:** beyaz zemin, 3 sütun, büyük sayı + küçük etiket, kutusuz, aralarında ince dikey çizgi: rehberdeki kurum sayısı (aktif + `show_in_directory`), 16 ilçe, yayındaki sahiplendirme ilanı sayısı (veritabanından canlı).
3. **Amacımız:** solda başlık, sağda metin + iki madde (bölüm 1'deki amaç).
4. **Nasıl çalışır?:** kart/ikon kutusu yok; numaralı 4 satır (büyük soluk 01–04 + başlık + kısa açıklama + "→" bağlantı), aralarında ince çizgi: Veterinerler, Sahiplendirme, Kayıp ilanları, İş ilanları.
5. **Kaynaklarımız** (`id="kaynaklar"`): giriş metni "Veterinerler sayfasındaki bilgiler belediyelerin ve Tarım ve Orman Bakanlığının kamuya açık sayfalarından, kurumların kendi web sitelerinden ve çevrimiçi harita servislerinden derlenmiştir. Bilgiler değişmiş olabilir; gitmeden önce kurumu arayarak teyit etmenizi öneririz." Başlık `id="kaynaklar"`; footer ve menüdeki "Kaynaklarımız" buraya iner (ayrı sayfa yok). Altında iki sütun, kutusuz, ince çizgili düz listeler: "Rehberin kaynakları" (Sakarya Büyükşehir Belediyesi, Serdivan Belediyesi Can Dostlar platformu, Tarım ve Orman Bakanlığı Serbest Veterinerlik sayfası, OpenStreetMap telif sayfası — linkleriyle; bağlantısız satır "Çevrimiçi harita servisleri (kurum adı, adres ve telefon bilgilerinin derlenmesinde)") ve "Haber kaynaklarımız" (`content/haberler.ts`'deki her haberin yayın adı + linki, dosyadan otomatik listelenir).
6. Alt not: "Sitedeki fotoğraflar yapay zekâ ile üretilmiştir. Harita verisi © OpenStreetMap katkıcıları."
7. **Ekip** bölümü şimdilik gizli (kodda TODO; isimler gelince eklenir). Kişi adı, rakam veya iddia uydurulmaz.

### Kayıp ilanları `/kayip-ilanlari`
Gerçek ilan sistemi; ayrıntılar bölüm 5A.

### Blog `/blog`, `/blog/[slug]`
İçerik dosyada: `content/blog.ts` (metinde site içi bağlantı `[metin](/yol)`). Fotoğrafsız, yazı odaklı; kart, kapak, etiket/hap yok. Genel bilgilendirici yazılar; tıbbi doz/ilaç önerisi verilmez, "veterinere danışın" denir.
- **Liste:** `PageHeader` (etiket yok). En yeni yazı üstte "öne çıkan" geniş blok: küçük gri "tarih · okuma süresi", büyük başlık (Outfit 600, `clamp(32px, 4.5vw, 48px)`), 2–3 satır özet, "Yazıyı oku →"; altında ince çizgi. Diğer yazılar tek sütun satırlar (`components/blog/blog-row.tsx`), aralarında ince çizgi: solda büyük soluk numara (01, 02…), ortada başlık (Outfit 600, 22–24 px) + tek satır özet, sağda okuma süresi ve "→". Hover'da başlık yeşile döner, ok sağa kayar.
- **Yazı:** ~680 px okuma genişliği, ortalı. Üstte "← Blog", başlık (Outfit 600, `clamp(36px, 6vw, 56px)`), meta (tarih · okuma süresi), altında ince çizgi; kapak yok. Gövde 18 px, satır yüksekliği 1.75; ilk paragraf 20 px; ara başlıklar Outfit; listeler girintili; bağlantılar yeşil alt çizgili. "Veterinere danış" notu: sol tarafı yeşil ince çizgili, açık yeşil zeminli bilgi kutusu. Sonda "Bu yazıyı paylaş" (WhatsApp, Bağlantıyı kopyala) ve "Diğer yazılar" (aynı satır stilinde 2 yazı). Sayfanın en üstünde ince yeşil okuma ilerleme çubuğu (geçiş animasyonu yok). `generateMetadata`; OG görseli sitenin varsayılan görseli (`app/opengraph-image.png`).
- Okuma süresi kelime sayısından hesaplanır.

### Haberler `/haberler`
İçerik dosyada: `content/haberler.ts` (yönetim panelinden ekleme sonraki aşama). Her haberde kaynak türü (`sourceType`: `belediye` | `basin`). `PageHeader` (etiket yok); üstte alt çizgili sayılı sekmeler "Tümü 6 · Belediye 3 · Basın 3"; altında küçük gri not "Haberler kaynaklarından özetlenmiştir; tam metin için kaynağa gidin." Fotoğrafsız editoryal liste (`components/news/news-list.tsx`): her haber bir satır, aralarında ince çizgi; solda küçük gri kaynak adı ve (biliniyorsa) tarih, ortada başlık (Outfit 600, 20–22 px) + 1–2 satır özet, sağda "Kaynağa git ↗" (yeni sekme; satırın tamamı tıklanır); hover'da satır zemini çok açık yeşil. İkonlu kart ve etiket yok. Haber uydurulmaz; başlık ve özet kaynaktaki bilgiden yazılır, bilgi eklenmez, rakamlar değiştirilmez.

### İş ilanları `/is-ilanlari`
Gerçek ilan sistemi (bakıcı / gezdirici); ayrıntılar bölüm 5B.

---

## 5A. Kayıp ve bulundu ilanları

### Kim ilan verir
- İlan vermek için **kullanıcı hesabı** gerekir: e-posta + şifre, e-posta doğrulama açık. Klinik hesabından ayrıdır: kayıt sırasında klinik metadata'sı (`applied_name` vb.) gönderilmez; `handle_new_clinic_user` trigger'ı metadata'sız kullanıcıyı atlar, `clinic_accounts` satırı oluşmaz.
- İlanlara bakmak için hesap gerekmez.
- Sayfalar: `/giris/bireysel`, `/kayit/bireysel` (KVKK onay kutusu zorunlu), `/hesabim` (bireysel hesabın kendi ilanları), `/hesabim/ilan/yeni`, `/hesabim/ilan/[id]/duzenle`. Klinik portalı ayrıdır (bölüm 5C).
- Giriş yapmamış kullanıcı `/hesabim/...` adreslerine gidince `/giris/bireysel?next=...` sayfasına yönlendirilir. Kayıttaki doğrulama bağlantısı `/auth/confirm?next=/hesabim` adresine döner.
- **Onaylı klinik** yalnızca "Bulundu" ilanı verebilir (`/klinik/kayip-ilani/yeni`); onaylı olmayan klinik hiç ilan veremez. Ayrıntılar bölüm 5C. Yönetici kısıtlanmaz.

### İlan türleri
- `kayip` → "Kayıp" (hayvanımı kaybettim), `bulundu` → "Bulundu" (bir hayvan buldum, sahibini arıyorum).
- Başlık alanı yoktur; kartta ve detayda başlık türden türetilir: "Kayıp kedi · Pamuk", "Bulunan köpek", "Kayıp hayvan" (`diger`).

### Alanlar
- Zorunlu: tür (`kayip`/`bulundu`), hayvan türü (`kedi`/`kopek`/`diger`), ilçe, kaybolma/bulunma tarihi (ileri tarih olamaz), belirgin özellikler (renk, tasma, çip vb.; 3–500 karakter), açıklama (20–2000 karakter), 1–4 fotoğraf, iletişim telefonu (+90 ile 10 hane).
- İsteğe bağlı: hayvanın adı (en fazla 40 karakter), mahalle veya semt (en fazla 80 karakter; **açık ev adresi istenmez**, formda bu söylenir).
- Zorunlu onay kutusu: "Telefon numaramın ilanda yayımlanmasını kabul ediyorum". Onay zamanı `phone_consent_at` olarak saklanır.
- Fotoğraflar sahiplendirme ilanlarıyla aynı işlemden geçer (`lib/image.ts`: istemcide yeniden kodlama, en uzun kenar 1600 px, WebP 0.8, EXIF/GPS silinir; sunucuda sharp ile tekrar WebP). Aynı fotoğraf uyarısı gösterilir.
- Bir kullanıcının aynı anda en fazla 5 açık (`pending`/`needs_changes`/`published`) ilanı olabilir (spam önlemi, trigger'da).

### Durumlar
`pending` → `published` (yönetici onayı) / `needs_changes` (yönetici, gerekçe zorunlu) / `removed` (yönetici, gerekçe zorunlu); ilan sahibi `published` ilanı `resolved` yapabilir ("Kavuştu" / "Sahibi bulundu").

| Kim | Geçiş | Not |
|---|---|---|
| Kullanıcı | (yeni) → `pending` | Insert her zaman `pending`; `user_id = auth.uid()` zorunlu |
| Kullanıcı | `published` / `needs_changes` → `pending` | İçerik (metin, telefon veya fotoğraf) değişince otomatik |
| Kullanıcı | `published` → `resolved` | `resolved_at = now()`, onay gerekmez |
| Yönetici | `pending` → `published` | `published_at` ilk yayında `now()` |
| Yönetici | `pending` → `needs_changes` | `review_note` zorunlu |
| Yönetici | herhangi → `removed` | `review_note` zorunlu |

- Kullanıcı `status`, `review_note`, `published_at`, `resolved_at`, `is_sample`, `user_id` alanlarını doğrudan değiştiremez; `resolved` veya `removed` ilanı düzenleyemez. Trigger + RLS, `listings_guard` ile aynı yapıda (`lost_pet_posts_guard`, `lost_pet_photos_guard`, `lost_pet_photos_after_change`).
- İlan `resolved` veya `removed` olunca `contact_phone` silinir (`null`); telefon artık hiçbir yerden okunamaz.
- **60 gün kuralı:** `published_at` üzerinden 60 günden fazla geçmiş ve `resolved` olmayan ilan akışta ve detayda soluk (pasif) görünür ve "Bu ilan eski olabilir" etiketi taşır. Durum değişmez; hesaplama uygulamada yapılır.
- Silme yok (kullanıcı da yönetici arayüzü de silmez; yönetici `removed` yapar). Hesap silinirse ilanları da silinir (`on delete cascade`).

### Sayfalar
- **`/kayip-ilanlari`:** /sahiplendirme ile aynı tasarım dili. Üst bölüm (`PageHeader`, etiket yok) "Kayıp ve bulunan dostlar"; başlığın sağında "İlan ver" (ortak `Button`, `primary`; `/hesabim/ilan/yeni` — giriş yoksa proxy `/giris/bireysel?next=…` ile girişe, giriş sonrası forma döner; klinikse `/klinik/kayip-ilani/yeni`). Ortak filtre çubuğu (`components/filters/filter-bar.tsx`): ilçe | "İsim veya özellik ara" (`q`; ad, belirgin özellikler, mahalle; Türkçe karakter duyarsız) | temizle; altında sayılı sekmeler "Tümü · Kayıp · Bulundu" (`ilan`; ilçe + arama + türe göre canlı) ve sağda küçük hayvan türü açılır listesi (`tur`). Sayfalama 12'şer "Daha fazla göster". Sadece `published`, `published_at desc`.
  - Liste üstünde ince uyarı şeridi (turuncu sol çizgi, açık zemin): "Hayvanını bulduğunu söyleyip önceden para isteyenlere dikkat et. Ödeme yapmadan önce hayvanı gör." (detayda ve formda da).
  - Kart (`components/lost/lost-card.tsx`; masaüstü 3, tablet 2, mobil 1): fotoğraf 4:5, köşe 24 px; sol üstte durum etiketi KAYIP (dolu `#EA580C`) / BULUNDU (dolu `#16A34A`), küçük, büyük harf, beyaz yazı; sağ üstte `is_sample` ise sade "Örnek ilan"; altta koyu geçiş üstünde ad (yoksa "İsimsiz köpek"); fotoğrafın altında tek satır "Kedi · Serdivan, Kemalpaşa · 3 gün önce kayboldu" (göreli tarih, tr-TR); klinik ilanında küçük "Onaylı klinik · {ad}"; 60 günü geçmişse fotoğraf soluk ve gri "Eski ilan".
  - Boş durumlar (sade ikon + metin): "Şu anda yayımlanmış kayıp veya bulundu ilanı bulunmuyor." / "Seçtiğiniz filtrelere uygun ilan bulunamadı." + "Filtreleri temizle".
  - Listenin altında "Kaybettiysen ne yapmalısın?": numaralı 3 satır (01–03), kutusuz, ince çizgili (yakındaki veteriner kliniklerini ve belediye bakımevini ara; mikroçip kaydı varsa kontrol ettir; çevreye ilan as) + "Veterinerler sayfasından ilçendeki klinikleri bul →" (`/rehber`). Telefon numarası veya kurum adı uydurulmaz.
- **`/kayip-ilanlari/[id]`:** /ilan/[id] düzeni: solda galeri (4:5 + önizlemeler), sağda yapışkan bilgi sütunu: büyük durum etiketi, ad, özet satırı, yayın tarihi (eskiyse "Bu ilan eski olabilir"); ince çizgi; bilgi tablosu (Tür, İlçe / semt, Kaybolma/Bulunma tarihi, Adı, Belirgin özellikler); "Açıklama"; iletişim kutusu (klinikse "Onaylı klinik" + ad; telefon + büyük "Ara" `tel:`, "WhatsApp'ta paylaş" (`https://wa.me/?text=...`, ilanın adresiyle) + "Bağlantıyı kopyala"); dolandırıcılık uyarısı. Mobilde "Ara" ekranın altında sabit çubukta (güvenli alan dahil). `generateMetadata` + OG görseli (`/og/kayip/[id]`, JPEG 1200×630).
  - `resolved` ise fotoğrafın üstünde "Kavuştu 🎉" (kayıp) / "Sahibine kavuştu 🎉" (bulundu) bandı; telefon, "Ara" ve paylaşım gizli.
  - Görünmeyen ilan (yok, `pending`, `removed` vb.): "Bu ilan şu anda yayında değil." + "Diğer ilanlara göz at" (`/kayip-ilanlari`), HTTP 404.
  - `is_sample` ise fotoğrafta "Örnek ilan"; telefon yerine "Örnek ilan — arama kapalı" yazar, "Ara" düğmesi pasiftir.
- **`/hesabim`:** kullanıcının tüm kayıp/bulundu ilanları, durum rozetleriyle ("İncelemede", "Düzeltme gerekli", "Yayında", "Kavuştu"/"Sahibi bulundu", "Yayından kaldırıldı"); `needs_changes`/`removed` ilanlarda yönetici gerekçesi; "Düzenle" (`pending`, `needs_changes`, `published`), "Kavuştu olarak işaretle" / "Sahibi bulundu olarak işaretle" (sadece `published`, onay diyaloğu); "Yeni ilan"; "Çıkış yap". Yayındaki ilan düzenlenirken sahiplendirme formundaki uyarı aynen gösterilir. Gönderince: "İlanın incelemeye alındı."
- **Yönetim:** `/yonetim/kayip-ilanlari` sekmesi ("Kayıp ilanları", bekleyen rozetiyle; özet sayfasında ve menü rozetinde bekleyen kayıp ilanları da sayılır). Alt sekmeler "Bekleyen" / "Yayında" / "Tümü"; ziyaretçinin göreceği önizleme + telefon; işlemler "Onayla", "Düzeltme iste" (gerekçe), "Yayından kaldır" (gerekçe).

### Veritabanı (`supabase/migrations/0002_lost_pets.sql`)
- Enum'lar: `lost_pet_kind ('kayip','bulundu')`, `lost_pet_status ('pending','needs_changes','published','resolved','removed')`; hayvan türü için mevcut `species`.
- Tablolar: `lost_pet_posts` (`user_id` → `auth.users`, `on delete cascade`; örnek ilanlarda `null`), `lost_pet_photos` (`sort_order` 0 = kapak; en az 1, en fazla 4).
- Örnek ilan (`is_sample = true`) telefonsuz ve kullanıcısız olabilir; gerçek ilanda telefon + onay zamanı zorunlu (check constraint).
- RLS: herkes `published`/`resolved` ilanları ve fotoğraflarını okur; kullanıcı kendi ilanlarının hepsini okur, ekler, günceller (silme yok); yönetici hepsi.
- Storage: ayrı bucket `lost-pet-photos` (public read, WebP, 5 MB). Yol `{user_id}/{post_id}/{uuid}.webp`; insert sadece kendi klasörüne ve kendi açık ilanına, delete kendi klasörü veya yönetici.
- Testler: `supabase/tests/0002_lost_pets_test.sql` (0001 testleriyle aynı yapı; sonunda ROLLBACK).
- Demo: `npm run demo:ekle` (`scripts/demo-data.ts`) — demo bireysel hesap (`demo-bireysel@ornek.test`, klinik satırı yok) ve ona bağlı 2 örnek ilan: Serdivan'da kayıp kedi "Bulut" (Kemalpaşa civarı, 3 gün önce), Adapazarı'nda bulunmuş adsız köpek (Tığcılar civarı, dün); `is_sample = true`, telefonsuz, fotoğraflar `data/demo-fotolar/` (kayip-tekir, bulundu-kopek) → WebP (EXIF yok) → `lost-pet-photos`. Tekrar çalıştırılınca bütün örnek kayıp/iş ilanları silinip yeniden oluşturulur; `npm run demo:sil` hepsini, fotoğraflarını ve demo hesabı siler. (`supabase/seed_demo.sql` eski, fotoğrafsız alternatiftir.)

---

## 5B. İş ilanları (bakıcı / gezdirici)

### Amaç ve kim ilan verir
- Hayvan sahipleri ile hayvan gezdirme / bakım hizmeti verenleri buluşturmak. Site aracılık etmez, ödeme almaz, kimlik doğrulamaz.
- Kayıp ilanlarındaki **bireysel hesap** sistemi kullanılır (`/giris/bireysel`, `/kayit/bireysel`, `/hesabim`); bireysel hesap iki tipi de verebilir. **Onaylı klinik** yalnızca "Hizmet veriyorum" ilanı verebilir (`/klinik/is-ilani/yeni`); onaylı olmayan klinik hiç ilan veremez (bölüm 5C). Yönetici kısıtlanmaz.
- İlanlara bakmak için hesap gerekmez.

### İlan tipi (iki yönlü)
- `arayan` → "Hizmet arıyorum" (hayvan sahibi verir; ör. "Tatildeyken kedime 5 gün bakacak biri").
- `veren` → "Hizmet veriyorum" (bakıcı/gezdirici verir; ör. "Serdivan'da hafta içi köpek gezdirebilirim").

### Hizmet türü
`gezdirme` → "Köpek gezdirme", `evde_bakim` → "Evde ziyaret/bakım" (sahibin evinde), `konaklama` → "Konaklama" (bakıcının evinde), `diger` → "Diğer".

### Alanlar
- Zorunlu: ilan tipi, hizmet türü, hayvan türü (`kedi`/`kopek`/`diger`/`farketmez` → "Fark etmez"), ilçe, zaman (tarih aralığı **veya** "Düzenli / esnek"), başlık (5–80 karakter), açıklama (20–2000 karakter), iletişim telefonu (+90 ile 10 hane).
- Tarih aralığı: başlangıç ve bitiş birlikte; bitiş başlangıçtan önce olamaz, bitiş geçmişte olamaz (tarih girilirken/değiştirilirken), aralık en fazla 180 gün. "Düzenli / esnek" seçilince tarih tutulmaz.
- İsteğe bağlı: ücret (serbest metin, en fazla 60 karakter: "Görüşülür", "Günlük 300 TL" gibi), 0–2 fotoğraf (`lib/image.ts` + sunucuda sharp; kayıp ilanlarıyla aynı fotoğraf uyarısı).
- Zorunlu onay kutuları: "Telefon numaramın ilanda yayımlanmasını kabul ediyorum" (`phone_consent_at`) ve "18 yaşından büyüğüm. 18 yaşından küçüklerin ilan vermemesi gerektiğini biliyorum." (`adult_confirmed_at`).
- Başlıkta ve açıklamada kişi adı/açık adres istenmez; formda söylenir.
- Bir kullanıcının aynı anda en fazla 5 açık (`pending`/`needs_changes`/`published`) iş ilanı olabilir (kayıp ilanlarından ayrı sayılır).

### Durumlar
Kayıp ilanlarıyla aynı akış: `pending` → `published` / `needs_changes` (gerekçe) / `removed` (gerekçe). İlan sahibi `published` ilanı `closed` yapabilir: "Tamamlandı" (`arayan`, bakıcı bulundu) / "Kapandı" (`veren`, artık hizmet verilmiyor). İçerik (metin, tarih, telefon veya fotoğraf) değişince yayındaki ilan tekrar `pending` olur. Kullanıcı `status`, `review_note`, `published_at`, `closed_at`, `is_sample`, `user_id`, `adult_confirmed_at` alanlarını doğrudan değiştiremez; `closed`/`removed` ilanı düzenleyemez. `closed`/`removed` olunca `contact_phone` silinir. Silme yok.

**45 gün kuralı:** `published_at` üzerinden 45 günden fazla geçmiş **veya** tarih aralığının bitişi geçmiş yayındaki ilan, akışta ve detayda soluk görünür ve "Bu ilan eski olabilir" etiketi taşır (uygulamada hesaplanır, durum değişmez).

### Sayfalar
- **`/is-ilanlari`:** /sahiplendirme ile aynı tasarım dili. Üst bölüm (`PageHeader`, etiket yok) "Bakıcı ve gezdirici ilanları"; başlığın sağında "İlan ver" (`Button` `primary`; `/hesabim/is-ilani/yeni`; giriş yoksa `/giris/bireysel?next=…`, giriş sonrası forma döner; klinikse `/klinik/is-ilani/yeni`). Ortak filtre çubuğu: ilçe | "İlan başlığında ara" (`q`) | temizle; altında sayılı sekmeler "Hizmet verenler" (`veren`, varsayılan) / "Bakıcı arayanlar" (`ilan=arayan`) ve sağda ince segment seçici "Tümü / Gezdirme / Evde bakım / Konaklama / Diğer" (`hizmet`) + küçük hayvan türü listesi (`tur`; "Fark etmez" ilanları her hayvan filtresinde görünür). Sayfalama 12'şer "Daha fazla göster". Sadece `published`, `published_at desc`.
  - Liste üstünde ince güvenlik şeridi: "Sakarya Pati Rehberi ilan verenlerin kimliğini doğrulamaz. Önce tanışın, referans isteyin, ödemeyi hizmetten sonra yapın."
  - Kart (`components/service/service-card.tsx`; yatay, masaüstünde 2 sütun): solda kare fotoğraf (yoksa hizmet türüne göre ikonlu sade açık yeşil alan: Footprints, Home, BedDouble, Sparkles; `is_sample` ise köşede "Örnek ilan"); sağda küçük gri "Köpek gezdirme · Serdivan", başlık (Outfit 600, en fazla 2 satır), tek satır "zaman · ücret", en altta ilan tipi ("Hizmet veriyor" yeşil metin / "Bakıcı arıyor" turuncu metin), klinikse "Onaylı klinik", eskiyse "Eski ilan".
  - Boş durumlar (sade ikon + metin): "Şu anda yayımlanmış iş ilanı bulunmuyor." / "Seçtiğiniz filtrelere uygun ilan bulunamadı." + "Filtreleri temizle".
- **`/is-ilanlari/[id]`:** /ilan/[id] düzeni: solda galeri (fotoğraf yoksa ikonlu açık yeşil alan), sağda yapışkan bilgi sütunu: "hizmet türü · ilçe", başlık, "zaman · ücret", ilan tipi + yayın tarihi; bilgi tablosu (İlan tipi, Hizmet türü, Hayvan türü, İlçe, Tarih / süre, Ücret); "Açıklama"; iletişim kutusu (telefon + "Ara" `tel:`, "WhatsApp'ta paylaş", "Bağlantıyı kopyala"); madde madde "Güvenlik notları". Mobilde sabit alt "Ara" çubuğu. `closed` ise fotoğrafta "Bu ilan kapandı" bandı; telefon, "Ara" ve paylaşım gizli. Görünmeyen ilan: "Bu ilan şu anda yayında değil." + "Diğer ilanlara göz at" (`/is-ilanlari`), HTTP 404. `is_sample` → "Örnek ilan — arama kapalı", "Ara" pasif. `generateMetadata` (fotoğraf varsa `/og/is/[id]` JPEG).
- **İlan formundaki kalıcı güvenlik notu:** "Sakarya Pati Rehberi ilan verenlerin kimliğini doğrulamaz. Görüşmeden önce tanışın, referans isteyin, ödemeyi hizmetten sonra yapın, evinizin anahtarını tanımadığınız kişiye vermeyin."
- **`/hesabim`:** kullanıcının kayıp/bulundu ilanları ve iş ilanları birlikte (iki bölüm, her birinde "Yeni ilan"). İş ilanı için `/hesabim/is-ilani/yeni` ve `/hesabim/is-ilani/[id]/duzenle`; "Tamamlandı/Kapandı olarak işaretle" (sadece `published`, onay diyaloğu). Yayındaki ilan düzenlenirken aynı uyarı. Gönderince: "İlanın incelemeye alındı."
- **Yönetim:** `/yonetim/is-ilanlari` sekmesi ("İş ilanları", bekleyen rozetiyle; özet ve menü rozetinde bekleyen iş ilanları da sayılır). Alt sekmeler "Bekleyen" / "Yayında" / "Tümü"; önizleme + telefon; "Onayla", "Düzeltme iste", "Yayından kaldır".

### Veritabanı (`supabase/migrations/0003_service_posts.sql`)
- Enum'lar: `service_post_kind ('arayan','veren')`, `service_type ('gezdirme','evde_bakim','konaklama','diger')`, `service_species ('kedi','kopek','diger','farketmez')`, `service_post_status ('pending','needs_changes','published','closed','removed')`.
- Tablolar: `service_posts` (`user_id` → `auth.users`, `on delete cascade`; örnek ilanda `null`), `service_photos` (0–2; `sort_order` 0 = kapak).
- Trigger'lar `lost_pet_*` ile aynı yapıda: `service_posts_guard`, `service_photos_guard`, `service_photos_after_change` (fotoğraf eklenip silinince yayındaki ilan `pending`; en az 1 fotoğraf kuralı **yok**).
- Gerçek ilanda telefon + telefon onayı + 18 yaş onayı zorunlu (check constraint; örnek ilan hariç, kapanan/kaldırılan ilanda telefon `null`).
- RLS: herkes `published`/`closed` ilanları ve fotoğraflarını okur; kullanıcı kendi ilanlarını okur, ekler, günceller; yönetici hepsi. Silme yok.
- Storage: bucket `service-photos` (public read, WebP, 5 MB). Yol `{user_id}/{post_id}/{uuid}.webp`; insert sadece kendi klasörüne ve kendi açık ilanına, delete kendi klasörü veya yönetici.
- Testler: `supabase/tests/0003_service_posts_test.sql` (aynı yapı; sonunda ROLLBACK).
- Demo (`npm run demo:ekle`, demo bireysel hesaba bağlı): 3 örnek ilan — Serdivan'da hafta içi köpek gezdirme (veren, esnek, "Görüşülür"), Sapanca'da tatilde kediye 5 gün bakacak biri (arayan, evde bakım, 20–25 Aralık, "Günlük 300 TL"), Adapazarı'nda bahçeli evde köpek konaklatma (veren, esnek, "Görüşülür"); `is_sample = true`, telefonsuz, kişi adı yok, fotoğraflar `data/demo-fotolar/` (is-gezdirme, is-bakim, is-konaklama) → `service-photos`.

---

## 5C. Hesap türleri ve giriş portalları

### Hesap türü
- Kullanıcının `clinic_accounts` satırı varsa (durumu ne olursa olsun) **klinik**, yoksa **bireysel** hesaptır. Yönetici `admins` tablosundadır. Hepsi aynı Supabase Auth'u kullanır.
- Bir e-posta tek hesap türüne sahiptir. Kayıtta e-posta zaten kayıtlıysa (Supabase `identities` boş döner): "Bu e-postayla zaten bir hesap var, giriş yapın."

### Portallar
- `/giris/bireysel`, `/kayit/bireysel`: e-posta + şifre. Kayıt sayfasında "Veteriner kliniği misiniz? Klinik kaydı" linki (`/kayit/klinik`).
- `/giris/klinik`, `/kayit/klinik`: klinik girişi ve başvurusu (bölüm 5 "Klinik kayıt ve giriş").
- Eski adresler yönlendirilir: `/giris` → `/giris/bireysel`, `/kayit` → `/kayit/bireysel`, `/klinik/giris` → `/giris/klinik`, `/klinik/kayit` → `/kayit/klinik` (sorgu parametreleri korunur).
- Giriş sonrası yönlendirme portala değil hesap türüne göre yapılır; yanlış portaldan giren hata almaz: klinik → `/klinik/panel`, bireysel → `/hesabim`, yönetici → `/yonetim`. `next` parametresi hesap türüne uygunsa (klinik için `/hesabim...` değil, bireysel için `/klinik...` değil) ona gidilir.
- Klinik hesabı `/hesabim...` adreslerine gidince klinik paneline (veya klinik formuna) yönlendirilir; bireysel hesap `/klinik/panel`'e gidince `/hesabim`'a.

### Yetkiler (veritabanında da zorunlu: `0006_account_roles.sql`)
| Hesap | Kayıp/bulundu ilanı | İş ilanı | Sahiplendirme |
|---|---|---|---|
| Bireysel | Kayıp + Bulundu | Hizmet arıyorum + Hizmet veriyorum | — |
| Onaylı klinik | Sadece Bulundu | Sadece Hizmet veriyorum | Var |
| Bekleyen / reddedilmiş / askıdaki klinik | — | — | — |

- `lost_pet_posts` ve `service_posts` tablolarında `institution_id` (klinik ilanında trigger doldurur: kliniğin onaylı kurumu). Klinik ilanında kişisel telefon, telefon onayı ve 18 yaş beyanı tutulmaz; kısıtlar: `institution_id` doluysa tip `bulundu` / `veren` ve `contact_phone` boş.
- `post_account_guard` trigger'ı (`*_account_guard`, mevcut `*_guard`'dan önce çalışır): onaysız klinik ekleme/güncelleme yapamaz; onaylı klinik yalnızca izinli tipi verir; bireysel hesap `institution_id` yazamaz; güncellemede `institution_id` değişmez.
- Herkese açık okuma: klinik ilanı yalnızca kliniği `approved` iken görünür (askıya alınınca akıştan düşer).
- Testler: `supabase/tests/0006_account_roles_test.sql`.

### Klinik rozeti
- Klinik tarafından verilen kayıp/bulundu ve iş ilanlarının kartında ve detayında "Onaylı klinik" rozeti + klinik adı (`institutions`'tan). Detaydaki iletişim telefonu kliniğin kurumsal numarasıdır (`institutions.phone`, etiketiyle); "Ara" `tel:` ile aynı kurallar. İlan kapandığında telefon ve "Ara" gizlenir.
- Klinik formlarında ilan tipi sabittir, telefon alanı ve onay kutuları yoktur; kliniğin kurumsal numarası salt okunur gösterilir.

---

## 6. Telefon ve yardımcılar

- `lib/phone.ts`: girilen numarayı E.164 biçimine çevir (`0264 123 45 67` → `+902641234567`), görüntülerken `0264 123 45 67` biçiminde göster. Geçersizse formda hata ver.
- 444'lü çağrı merkezi hatları alan kodsuz 7 hane saklanır (`4449054`), `444 90 54` gösterilir, `tel:4449054` aranır. Sadece kurum telefonunda geçerlidir; ilan iletişim telefonu ve klinik başvuru telefonu +90 ile 10 hane olmalı.
- Tarih biçimi: `tr-TR` locale.

---

## 7. Tasarım

Hedef: **canlı, sıcak ve gerçek bir tanıtım sitesi (landing page)** havası. Panel/dashboard gibi görünmemeli. İlham: doldurkabi.com'un *yapısı* (tam genişlikte, dönüşümlü renkli bölümler; büyük başlıklar; fotoğraflı hero; rakam şeridi; SSS). Tasarımı kopyalanmaz. Okunaklı ve güvenilir kalmalı: telefon ve adres bilgisi ciddi görünmeli.

### Renkler (Tailwind theme)
- Ana yeşil `#16A34A` (büyük ana düğmeler, vurgular, ikon zeminleri); hover `#15803D`
- Koyu yeşil `#14532D` (başlıklar, koyu bölümler, alt bilgi, küçük ana düğmeler)
- Turuncu vurgu `#F97316` (sahiplendirme düğmeleri, kalpler, rozetler); açık turuncu `#FFEDD5`
- Sarı detay `#FACC15`; açık mavi detay `#E0F2FE`
- Açık yeşil bölüm zemini `#F0FDF4` / `#DCFCE7`
- Zemin beyaz. Ana sayfa bölümleri dönüşümlü olarak tam genişlikte renkli: açık yeşil, açık turuncu, koyu yeşil.
- Metin `#1C1917`, ikincil metin `#57534E`
- Kontrast WCAG AA'yı geçmeli:
  - turuncu ve sarı zemin üstüne beyaz yazı yazılmaz, koyu yazı kullanılır;
  - `#16A34A` üstüne beyaz yazı yalnızca büyük ve kalın metinde (≥ 19 px kalın) kullanılır;
  - küçük düğmelerde koyu yeşil zemin kullanılır.

### Tipografi
- Başlıklar: **Outfit** (600/700), `next/font/google`, `latin-ext` alt kümesi dahil (ğ, ş, ı, İ, ç, ö, ü).
- Metin: **Plus Jakarta Sans** (400/500/600), `latin-ext` dahil.
- Hero başlığı `text-4xl` (mobil) → `text-5xl/6xl` (masaüstü), `leading-tight`, `tracking-tight`.
- Gövde metni ≥ 16 px; başlıklar koyu yeşil.

### Şekil ve doku
- Kartlar büyük, `rounded-3xl`; hover'da hafif kalkar ve gölgesi büyür (mobilde/azaltılmış harekette efekt yok).
- Düğmeler ve filtre çipleri `rounded-full` (hap şeklinde). Ortak düğme `components/ui/button.tsx` (`Button`, 48 px, 15 px medium): `primary` (koyu yeşil zemin, beyaz yazı; açık zeminde ana eylem), `solid-light` (beyaz zemin, koyu yeşil yazı) ve `glass` (yarı saydam cam) fotoğraf/koyu zemin üstünde. Yeni düğmelerde bu bileşen kullanılır.
- Gölgeler yumuşak, yeşil tonlu.
- Üst menü: yüzen beyaz kart, yapışkan; ayrıntılar bölüm 5 "Ortak üst menü".
- Alt bilgi koyu yeşil; ayrıntılar bölüm 5 "Alt bilgi".

### Görseller
- **Fotoğraf yalnızca hero'da, "Diğer" menüsündeki blog kartında, ana sayfanın "Klinikler için" bölümünde ve ilanlarda kullanılır** (kullanım hakkı olan fotoğraflar). Hero fotoğrafı `public/images/hero.webp` (WebP, en uzun kenar 2400 px, kalite ~82). Yapay zekâ ile üretildiği Hakkımızda'daki kaynaklar bölümünde belirtilir.
- Süsleme görselleri (boş durum çizimleri, dekoratif şekiller, ikonlar) kendi çizdiğimiz inline SVG olarak kalır.
- Hazır marka, maskot veya bilinen bir karakter çizilmez.
- Hero: tam ekran fotoğraf, solda/altta hafif siyah geçiş (yeşil yok); yazılar beyaz. `object-position` masaüstünde `70% center`; mobilde köpeğin yüzü ve kedi kesilmez (`79% center`).
- Haber kartlarında fotoğraf yok; kaynak türüne göre renkli ikon/etiket kullanılır.
- Boş durumlarda küçük sevimli çizim (ör. uyuyan kedi) + mesaj. Mevcut mesaj metinleri aynen kalır.
- İkonlar: `lucide-react`, çizgi kalınlığı 2 (logo patisi 1.75).

### Hareket
- Kaydırınca bölümler hafifçe belirir (IntersectionObserver). JavaScript yoksa veya `prefers-reduced-motion` açıksa içerik doğrudan görünür, animasyon yok.
- Düğmelere basınca hafif küçülme (`active:scale-95`).
- Gönderildi/onaylandı mesajlarında 1 sn'den kısa pati/kalp animasyonu.
- Yükleme durumlarında iskelet kartlar.

### Ton (arayüz metinleri)
Samimi "sen" dili, kısa cümleler. Kurum kartlarındaki bilgi metinleri (adres, telefon, kaynak) sade ve ciddi kalır. Rakamlar ve bilgiler uydurulmaz; sayılar veritabanından canlı gelir.

### Yerleşim
- Mobilde her bölüm tek sütun, ana sayfa düğmeleri tam genişlik. Kart ızgaraları: mobil 1, tablet 2, masaüstü 3–4 sütun.
- Dokunma hedefleri ≥ 44 px. "Ara" ve "Klinikle iletişime geç" düğmeleri tam genişlik ve belirgin.
- İlan fotoğrafları `next/image`, `alt` metni ilan başlığından türetilir.
- Erişilebilirlik: form etiketleri, odak halkaları, yeterli kontrast, akordeonda `aria-expanded` / `aria-controls` ile düğme (ana sayfa SSS).

---

## 8. Rehber verisi — KURAL

**Kurum adı, adres, telefon, saat veya kabul koşulu UYDURMA.** Bu bilgiler gerçek kişileri yanlış yere yönlendirebilir.

- `supabase/seed.sql` sadece şunları içerir:
  - 16 ilçe
  - Kullanıcının verdiği iki örnek kaynak, **adres/telefon `null`** olarak (kullanıcı doğrulayıp dolduracak):
    - Sakarya Büyükşehir Belediyesi Sokak Hayvanları Geçici Bakımevi ve Rehabilitasyon Merkezi — tür `bakimevi`, kaynak: https://www.sakarya.bel.tr/tr/Haber/can-dostlarin-sakaryada-devasa-bir-sifa-yuvasi-var/21417 (ilçeyi kaynaktan doğrulat; bilinmiyorsa kullanıcıya sor)
    - Serdivan Belediyesi Sahiplendirme Platformu ile ilişkili Serdivan belediye kaydı — kaynak: https://candostlar.serdivan.bel.tr/ (kaydın türünü ve iletişim bilgisini kullanıcı doğrulasın)
- CSV başlığı: `ad,tur,ilce,telefon,telefon_turu,web_sitesi,adres,lat,lng` (+ içe aktarılmayan bilgi sütunları `orijinal_ad`, `not`). `scripts/import-institutions.ts --file <csv> [--dry-run]` ile içe aktar (service role, sadece yerelde). Ad/telefon/adres değiştirilmez; `web_sitesi` → `website` ve `source_url`; `telefon_turu` boşsa `kurum`; `last_checked_at` = aktarım günü; ilçesi boş satır eklenmez ve raporlanır; aynı ad + ilçe veritabanında varsa atlanır ve raporlanır. Önce `--dry-run` raporu kullanıcıya gösterilir, gerçek aktarım kullanıcı onayıyla yapılır.
- Veri toplama kullanıcıya aittir. İstersen kaynak aramada yardımcı ol ama her kaydı kullanıcı onaylamadan ekleme.

---

## 9. Yönetici hesabı

Kayıt arayüzünden yönetici oluşturulmaz. Kullanıcı normal hesap açar, sonra Supabase SQL editöründe:
```sql
insert into admins (user_id) select id from auth.users where email = 'YONETICI_EPOSTA';
```
Bunu README'ye yaz.

---

## 10. Uygulama sırası

Her adımı bitirince çalıştır, kontrol et, sonra diğerine geç.

1. Proje kurulumu (Next.js, Tailwind, Supabase client'ları, `lib/constants.ts`)
2. Migration + seed + RLS + trigger'lar. Trigger'ları SQL ile test et (klinik `status`'u `published` yapmaya çalışınca hata almalı).
3. Rehber sayfası + kurum kartı + boş durum mesajları
4. Ana sayfa
5. Sahiplendirme akışı + ilan detay
6. Klinik kayıt/giriş/panel
7. İlan formu + fotoğraf işleme + storage
8. Yönetim paneli (başvurular → ilanlar → kurumlar)
9. KVKK sayfası, OG görselleri, README
10. Kabul testleri (bölüm 11)

---

## 11. Kabul testleri (sunum senaryosu)

Hepsi geçmeden iş bitmiş sayılmaz.

1. Ana sayfadaki ilçe haritasında Hendek'e tıkla (mobilde listeden seç) → panelde Hendek'in sayıları ve 3 kurumu; "Tüm kurumları gör" → URL `/rehber?ilce=hendek`, sadece Hendek kayıtları var.
2. "Veteriner klinikleri" ve "Barınaklar ve bakımevleri" sekmeleri ayrı sonuç veriyor; sonuç sayısı doğru; "Filtreleri temizle" başlangıç görünümüne dönüyor.
3. Barınak kaydı olmayan bir ilçede (ör. Taraklı) barınak filtresi → bölüm 5'teki mesaj + "Tüm ilçelerdeki barınakları göster" düğmesi çalışıyor.
4. Telefonu olmayan kurumda "Telefon bilgisi yok" yazıyor ve Ara düğmesi yok; olanda "Ara" `tel:` açıyor.
5. Yeni klinik kaydı → panelde "Başvurun inceleniyor".
6. Yönetici başvuruyu bir kuruma bağlayarak onaylıyor → klinik "Yeni ilan" görüyor.
7. Klinik fotoğraflı ilan gönderiyor → "İlanın incelemeye alındı"; akışta görünmüyor.
8. Yönetici "Düzeltme iste" → klinik panelinde gerekçe görünüyor; düzeltip tekrar gönderiyor.
9. Yönetici onaylıyor (ve "Örnek ilan" olarak işaretliyor) → **başka bir cihazda** `/sahiplendirme` yenilenince ilan "Örnek ilan" rozetiyle en üstte.
10. "Serdivan" + "Kedi" filtresi sadece uygun ilanları gösteriyor.
11. Klinik yayındaki ilanı düzenliyor → ilan akıştan düşüp tekrar "İncelemede" oluyor.
12. Klinik "Sahiplendirildi" işaretliyor → akıştan kalkıyor; eski bağlantı "Bu dost yuvasını buldu" gösteriyor, iletişim düğmesi yok.
13. İkinci bir klinik hesabıyla birinci kliniğin ilanını düzenlemeye çalışma (URL ile ve doğrudan Supabase API ile) → başarısız.
14. Klinik, Supabase API ile kendi ilanının `status` alanını `published` yapmaya çalışınca → hata.
15. Giriş yapmamış kullanıcı API ile `clinic_accounts` okuyamıyor (e-postalar görünmüyor).
16. Yüklenen fotoğrafta EXIF/GPS verisi yok (`exiftool` ile kontrol).
17. 375 px genişlikte tüm sayfalar tek sütun, yatay kaydırma yok.
18. Kayıp ilanları: `/kayip-ilanlari` → "İlan ver" (giriş yok) → `/giris/bireysel`; `/kayit/bireysel` ile kullanıcı hesabı açılıyor, `clinic_accounts` satırı oluşmuyor; e-posta doğrulandıktan sonra ilan veriliyor → "İlanın incelemeye alındı", akışta görünmüyor.
19. Yönetici "Kayıp ilanları" sekmesinde onaylıyor → akışta "KAYIP"/"BULUNDU" rozetiyle görünüyor; "Ara" `tel:` açıyor; "WhatsApp'ta paylaş" ilan adresini içeriyor.
20. Kullanıcı yayındaki ilanı düzenleyince tekrar "İncelemede"; "Kavuştu" işaretleyince akıştan kalkıyor, detayda telefon görünmüyor.
21. Kullanıcı API ile kendi ilanının `status`'unu `published` yapamıyor; başka kullanıcının ilanını düzenleyemiyor.
22. Örnek ilanlarda telefon yerine "Örnek ilan — arama kapalı" yazıyor, "Ara" pasif.
23. İş ilanları: `/is-ilanlari` → "İlan ver" (giriş yok) → `/giris/bireysel`; giriş sonrası formda 18 yaş ve telefon onayı işaretlenmeden gönderilemiyor; fotoğrafsız ilan gönderilebiliyor → "İlanın incelemeye alındı", akışta görünmüyor.
24. Yönetici "İş ilanları" sekmesinde onaylıyor → doğru sekmede ("Bakıcı arayanlar" / "Hizmet verenler") görünüyor; hizmet türü / ilçe / hayvan türü filtreleri çalışıyor; "Ara" `tel:` açıyor; güvenlik notu akışta, detayda ve formda görünüyor.
25. Kullanıcı yayındaki iş ilanını düzenleyince tekrar "İncelemede"; "Tamamlandı/Kapandı" işaretleyince akıştan kalkıyor, detayda "Bu ilan kapandı" ve telefon yok. `/hesabim` kayıp ve iş ilanlarını birlikte listeliyor.
26. Kullanıcı API ile iş ilanının `status`'unu `published` yapamıyor; başka kullanıcının iş ilanını düzenleyemiyor (`0003_service_posts_test.sql`).
27. Menüde "Giriş" → "Bireysel giriş" / "Klinik girişi"; mobilde menünün altında aynı iki satır (tam genişlik). `/klinik/giris` ve `/giris` eski adresleri yeni portallara yönlendiriyor.
28. Klinik hesabı `/giris/bireysel`'den girince klinik paneline, bireysel hesap `/giris/klinik`'ten girince `/hesabim`'a gidiyor. Kayıtlı e-postayla yeniden kayıt → "Bu e-postayla zaten bir hesap var, giriş yapın."
29. Onaylı klinik panelde üç sekme görüyor; "Bulundu" ve "Hizmet veriyorum" ilanı verebiliyor (telefon alanı yok, kurumsal numara gösteriliyor); yayında kartta ve detayda "Onaylı klinik" + klinik adı, "Ara" kurumsal numarayı arıyor.
30. Klinik API ile "Kayıp" veya "Hizmet arıyorum" ilanı veremiyor; bekleyen/reddedilmiş/askıdaki klinik hiç ilan veremiyor; askıya alınan kliniğin ilanları akıştan düşüyor (`0006_account_roles_test.sql`).

---

## 12. Sonraya bırakılanlar (MVP'de yapma)

- 90 günden eski yayındaki ilanlar için kliniğe "hâlâ güncel mi?" hatırlatması
- Yöneticiye e-posta bildirimi
