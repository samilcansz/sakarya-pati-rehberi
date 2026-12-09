/**
 * Geliştirme için DEMO verisi (sadece yerelde, service role ile).
 *
 *   npm run demo:ekle   # demo klinik hesabı + DEMO kurum + 6 örnek sahiplendirme ilanı,
 *                       # demo bireysel hesap + 2 örnek kayıp/bulundu + 3 örnek iş ilanı (fotoğraflar data/demo-fotolar/)
 *                       # tekrar çalıştırılırsa eski demo ilanlarını ve fotoğraflarını silip yeniden oluşturur
 *                       # (supabase/seed_demo.sql'in fotoğrafsız/SVG'li örnek kayıp ve iş ilanları da silinir)
 *   npm run demo:sil    # hepsini (Storage dosyaları dahil) geri siler
 *
 * Eklenenler açıkça "DEMO" olarak işaretlidir; gerçek kurum bilgisi içermez
 * (adres/telefon yok, kaynak ornek.test). Tüm ilanlar is_sample = true.
 * Sunumdan / canlıya çıkmadan önce `npm run demo:sil` çalıştır.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const DEMO_EMAIL = "demo-klinik@ornek.test";
const DEMO_SOURCE = "https://ornek.test/demo-kurum";
/** Sitede görünen ad (ilan kartı ve detaydaki klinik kutusu). */
const DEMO_CLINIC_NAME = "Örnek Veteriner Kliniği";
const BUCKET = "listing-photos";
/** Örnek kayıp/bulundu ve iş ilanlarının sahibi (bireysel hesap; klinik metadata'sı yok → clinic_accounts satırı oluşmaz). */
const DEMO_USER_EMAIL = "demo-bireysel@ornek.test";
const LOST_BUCKET = "lost-pet-photos";
const SERVICE_BUCKET = "service-photos";

try { process.loadEnvFile(".env.local"); } catch { /* ortamda tanımlı olabilir */ }
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error(".env.local içinde NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı olmalı.");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const PHOTO_DIR = path.join(process.cwd(), "data/demo-fotolar");
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * data/demo-fotolar/{ad}.* → WebP (en uzun kenar 1600 px, kalite 82). sharp metadata'yı varsayılan olarak
 * kopyalamaz: EXIF/GPS/ICC bilgisi çıktıya yazılmaz. `rotate()` olası EXIF yönünü piksellere uygular.
 */
async function demoPhoto(name: string): Promise<Buffer> {
  // Dosya adlarında Türkçe karakter olabilir (is-bakım.jpg → "is-bakim").
  const fold = (v: string) => v.toLocaleLowerCase("tr-TR").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const file = readdirSync(PHOTO_DIR).find((f) => fold(path.parse(f).name) === fold(name));
  if (!file) throw new Error(`Fotoğraf bulunamadı: data/demo-fotolar/${name}.*`);
  const webp = await sharp(path.join(PHOTO_DIR, file))
    .rotate()
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  const meta = await sharp(webp).metadata();
  if (meta.exif || meta.xmp || meta.iptc) throw new Error(`${name}: çıktıda metadata kaldı`);
  return webp;
}

/**
 * Örnek sahiplendirme ilanları (is_sample = true → "Örnek ilan" rozeti). Sırayla birer gün arayla
 * geriye giden yayın tarihleri: ilk ilan (Karabaş) en yeni. Hayvanlar ve hikâyeler örnektir.
 */
const LISTINGS = [
  {
    title: "Karabaş",
    species: "kopek",
    district: "adapazari",
    age_text: "Yaklaşık 3 yaş",
    sex: "erkek",
    vaccinated: "evet",
    neutered: "evet",
    health_notes: null,
    description:
      "Karabaş parkta gönüllülerin beslediği sakin ve uysal bir köpek. İnsanlara çok çabuk alışıyor, tasmayla yürümeyi öğrendi. Bahçeli bir evde ya da düzenli yürüyüşe çıkarılabileceği bir ailede çok mutlu olur.",
    photo: "karabas",
    alt: "Parkta çimenlerde oturan, göğsünde beyaz leke ve kulağında sarı küpe olan siyah köpek Karabaş",
  },
  {
    title: "Pamuk",
    species: "kedi",
    district: "serdivan",
    age_text: "Yaklaşık 1 yaş",
    sex: "disi",
    vaccinated: "evet",
    neutered: "evet",
    health_notes: null,
    description:
      "Pamuk meraklı ve sevecen bir kedi; pencere kenarında güneşlenmeyi ve oyuncak peşinde koşmayı seviyor. Kum kabını sorunsuz kullanıyor. Apartman hayatına uygun.",
    photo: "pamuk",
    alt: "Pencere kenarındaki ahşap pervazda oturan, yeşil gözlü beyaz kedi Pamuk",
  },
  {
    title: "Minnoş",
    species: "kedi",
    district: "erenler",
    age_text: "Yaklaşık 4 aylık",
    sex: "disi",
    vaccinated: "evet",
    neutered: "bilinmiyor",
    health_notes: null,
    description:
      "Minnoş oyuncu bir yavru; battaniyelere sarılıp uyumayı ve tüy oyuncaklarla oynamayı çok seviyor. Yaşı uygun olduğunda kısırlaştırılması gerekiyor. Sabırlı ve ilgili bir yuva arıyor.",
    photo: "minnos",
    alt: "Örgü battaniyenin üzerinde duran, göğsü beyaz üç renkli yavru kedi Minnoş",
  },
  {
    title: "Duman",
    species: "kedi",
    district: "karasu",
    age_text: "Yaklaşık 5 yaş",
    sex: "erkek",
    vaccinated: "evet",
    neutered: "evet",
    health_notes: null,
    description:
      "Duman sakin ve olgun bir kedi. Gürültüden hoşlanmıyor, sessiz bir evde huzurlu bir hayat istiyor. Kucakta oturmayı ve tüylerinin taranmasını seviyor.",
    photo: "duman",
    alt: "Bahçede taş duvarın üzerinde uzanan gri tekir kedi Duman",
  },
  {
    title: "Paşa",
    species: "kopek",
    district: "hendek",
    age_text: "Yaklaşık 7 yaş",
    sex: "erkek",
    vaccinated: "evet",
    neutered: "evet",
    health_notes: "Yaşına bağlı düzenli veteriner kontrolü önerilir.",
    description:
      "Paşa yaşlı ama enerjisini kaybetmemiş, son derece uysal bir köpek. Kısa yürüyüşleri ve güneşte uzanmayı seviyor. Huzurlu yıllarını geçirebileceği sevgi dolu bir yuva arıyor.",
    photo: "pasa",
    alt: "Kuru sonbahar yapraklarının üzerinde uzanan, burnu koyu renkli açık kahverengi köpek Paşa",
  },
  {
    title: "Fıstık",
    species: "kedi",
    district: "akyazi",
    age_text: "Yaklaşık 2 yaş",
    sex: "erkek",
    vaccinated: "evet",
    neutered: "evet",
    health_notes: null,
    description:
      "Fıstık enerjik ve oyuncu bir tekir. Bahçede vakit geçirmeyi, çiçeklerin arasında dolaşmayı seviyor. Diğer kedilerle iyi anlaşıyor.",
    photo: "fistik",
    alt: "Çiçekli bir bahçede çimenlerin üzerinde oturan, göğsü beyaz turuncu tekir kedi Fıstık",
  },
] as const;

/** Türkiye saatine göre bugünden `days` gün önce/sonra (YYYY-MM-DD). */
function istanbulDate(offsetDays: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date(Date.now() + offsetDays * DAY_MS));
}

/** Bir sonraki (henüz geçmemiş) 20–25 Aralık aralığı. */
function nextDecemberRange(): { start_date: string; end_date: string } {
  const today = istanbulDate(0);
  const year = Number(today.slice(0, 4)) + (today > `${today.slice(0, 4)}-12-20` ? 1 : 0);
  return { start_date: `${year}-12-20`, end_date: `${year}-12-25` };
}

/** Örnek kayıp/bulundu ilanları (is_sample = true, telefonsuz → "Örnek ilan — arama kapalı"). */
function lostPosts() {
  return [
    {
      kind: "kayip",
      species: "kedi",
      pet_name: "Bulut",
      district: "serdivan",
      neighborhood: "Kemalpaşa civarı",
      event_date: istanbulDate(-3),
      distinguishing_marks:
        "Gri-beyaz tekir, burnunda küçük beyaz leke, kırmızı tasma. Çok ürkek, yaklaşınca saklanabilir.",
      description:
        "Bulut akşam saatlerinde açık kalan pencereden çıktı ve o günden beri eve dönmedi. Daha önce hiç dışarıda kalmadı; ürkek olduğu için büyük olasılıkla bir bahçeye, otoparka ya da merdiven altına saklanmıştır. Görürsen lütfen yakalamaya çalışma, bulunduğu yeri not edip ilan sahibine haber ver.",
      photo: "kayip-tekir",
    },
    {
      kind: "bulundu",
      species: "kopek",
      pet_name: null,
      district: "adapazari",
      neighborhood: "Tığcılar civarı",
      event_date: istanbulDate(-1),
      distinguishing_marks:
        "Açık kahverengi, orta boy, mavi tasmalı. Uysal, insanlara alışık; şu an güvende ve bakılıyor.",
      description:
        "Bu köpeği dün çarşı tarafında yalnız başına dolaşırken bulduk. Tasması olduğu ve insanlara çok alışık olduğu için sahipli olduğunu düşünüyoruz. Şu an güvende, yemeğini yiyor. Sahibiysen köpeği tarif ederek ve varsa fotoğraflarıyla ulaşabilirsin.",
      photo: "bulundu-kopek",
    },
  ] as const;
}

/** Örnek iş ilanları (is_sample = true, telefonsuz; kişi adı yok). */
function servicePosts() {
  const flexible = { is_flexible: true, start_date: null, end_date: null };
  return [
    {
      kind: "veren",
      service_type: "gezdirme",
      species: "kopek",
      district: "serdivan",
      title: "Serdivan'da hafta içi köpek gezdirme",
      description:
        "Hafta içi her gün, günlük 1 saat köpek gezdirebilirim. Küçük ve orta boy köpeklerle deneyimim var; yürüyüş saatini birlikte belirleyebiliriz. İlk görüşmede köpeğinle tanışıp kısa bir deneme yürüyüşü yapmayı tercih ederim.",
      price_text: "Görüşülür",
      ...flexible,
      photo: "is-gezdirme",
    },
    {
      kind: "arayan",
      service_type: "evde_bakim",
      species: "kedi",
      district: "sapanca",
      title: "Tatildeyken kedime 5 gün bakacak biri",
      description:
        "20–25 Aralık arasında şehir dışında olacağım. Kedim için günde bir kez evime gelip mamasını ve suyunu tazeleyecek, kum kabını temizleyecek ve biraz vakit geçirecek birini arıyorum. Kedim sakin ve insanlara alışık.",
      price_text: "Günlük 300 TL",
      is_flexible: false,
      ...nextDecemberRange(),
      photo: "is-bakim",
    },
    {
      kind: "veren",
      service_type: "konaklama",
      species: "kopek",
      district: "adapazari",
      title: "Bahçeli evde köpek konaklatma",
      description:
        "Bahçeli müstakil evimde, tatile çıkan ya da birkaç gün evden uzak kalacak sahiplerin köpeklerini konaklatabilirim. Aynı anda tek köpek kabul ediyorum; günde iki kez yürüyüş ve düzenli fotoğraf bilgisi veririm. Tarihler esnek.",
      price_text: "Görüşülür",
      ...flexible,
      photo: "is-konaklama",
    },
  ] as const;
}

async function findUser(email: string) {
  for (let page = 1; page < 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email === email);
    if (user || data.users.length < 200) return user ?? null;
  }
  return null;
}

const findDemoUser = () => findUser(DEMO_EMAIL);

/** Bir bucket'ta `{owner}/{post_id}/*` dosyalarını siler. */
async function removeFolder(bucket: string, owner: string) {
  const { data: folders, error: listError } = await supabase.storage.from(bucket).list(owner, { limit: 1000 });
  if (listError) throw listError;
  for (const folder of folders ?? []) {
    const prefix = `${owner}/${folder.name}`;
    const { data: files } = await supabase.storage.from(bucket).list(prefix, { limit: 1000 });
    const paths = (files ?? []).map((f) => `${prefix}/${f.name}`);
    if (paths.length) {
      const { error } = await supabase.storage.from(bucket).remove(paths);
      if (error) throw error;
    }
  }
}

/**
 * Tüm örnek kayıp/bulundu ve iş ilanlarını (seed_demo.sql'dekiler dahil) ve demo bireysel hesabın
 * Storage'daki fotoğraflarını siler. Fotoğraf satırları cascade ile silinir.
 */
async function removeSamplePosts(demoUserId: string | null) {
  if (demoUserId) {
    await removeFolder(LOST_BUCKET, demoUserId);
    await removeFolder(SERVICE_BUCKET, demoUserId);
  }
  for (const table of ["lost_pet_posts", "service_posts"] as const) {
    const { error } = await supabase.from(table).delete().eq("is_sample", true);
    if (error) throw error;
  }
}

/** Demo bireysel hesap (yoksa oluşturur). Şifre rastgele; giriş için kullanılmaz. */
async function ensureDemoUser(): Promise<string> {
  const existing = await findUser(DEMO_USER_EMAIL);
  if (existing) return existing.id;
  const { data, error } = await supabase.auth.admin.createUser({
    email: DEMO_USER_EMAIL,
    password: randomBytes(24).toString("base64url"),
    email_confirm: true,
  });
  if (error) throw error;
  return data.user.id;
}

/** Yönetici gibi doğrudan yayında ekler (service role → guard'lar yönetici yolu), sonra kapak fotoğrafını yükler. */
async function addSamplePosts(userId: string) {
  const now = Date.now();
  for (const [index, { photo, ...fields }] of lostPosts().entries()) {
    const { data: post, error } = await supabase
      .from("lost_pet_posts")
      .insert({ ...fields, user_id: userId, status: "published", is_sample: true, published_at: new Date(now - (index + 1) * 60 * 60 * 1000).toISOString() })
      .select("id")
      .single();
    if (error) throw error;
    const storagePath = `${userId}/${post.id}/${randomUUID()}.webp`;
    const { error: uploadError } = await supabase.storage
      .from(LOST_BUCKET)
      .upload(storagePath, await demoPhoto(photo), { contentType: "image/webp" });
    if (uploadError) throw uploadError;
    const { error: photoError } = await supabase.from("lost_pet_photos").insert({ post_id: post.id, storage_path: storagePath, sort_order: 0 });
    if (photoError) throw photoError;
    console.log(`  ✓ ${fields.kind === "kayip" ? "Kayıp" : "Bulundu"} ${fields.pet_name ?? ""} → /kayip-ilanlari/${post.id}`);
  }

  for (const [index, { photo, ...fields }] of servicePosts().entries()) {
    const { data: post, error } = await supabase
      .from("service_posts")
      .insert({ ...fields, user_id: userId, status: "published", is_sample: true, published_at: new Date(now - (index + 1) * 60 * 60 * 1000).toISOString() })
      .select("id")
      .single();
    if (error) throw error;
    const storagePath = `${userId}/${post.id}/${randomUUID()}.webp`;
    const { error: uploadError } = await supabase.storage
      .from(SERVICE_BUCKET)
      .upload(storagePath, await demoPhoto(photo), { contentType: "image/webp" });
    if (uploadError) throw uploadError;
    const { error: photoError } = await supabase.from("service_photos").insert({ post_id: post.id, storage_path: storagePath, sort_order: 0 });
    if (photoError) throw photoError;
    console.log(`  ✓ ${fields.title} → /is-ilanlari/${post.id}`);
  }
}

/** Demo kliniğin ilanlarını ve Storage'daki fotoğraflarını siler ({clinic_id}/{listing_id}/*). */
async function removeListings(clinicId: string) {
  const { data: folders, error: listError } = await supabase.storage.from(BUCKET).list(clinicId, { limit: 1000 });
  if (listError) throw listError;
  for (const folder of folders ?? []) {
    const prefix = `${clinicId}/${folder.name}`;
    const { data: files } = await supabase.storage.from(BUCKET).list(prefix, { limit: 1000 });
    const paths = (files ?? []).map((f) => `${prefix}/${f.name}`);
    if (paths.length) {
      const { error } = await supabase.storage.from(BUCKET).remove(paths);
      if (error) throw error;
    }
  }
  const { error } = await supabase.from("listings").delete().eq("clinic_id", clinicId); // fotoğraf satırları cascade
  if (error) throw error;
}

/** Demo klinik hesabı + DEMO kurum (yoksa oluşturur) → onaylı klinik id'si. */
async function ensureDemoClinic(): Promise<string> {
  const existing = await findDemoUser();
  if (existing) {
    const { data, error } = await supabase.from("clinic_accounts").select("id,status").eq("user_id", existing.id).single();
    if (error) throw error;
    if (data.status !== "approved") throw new Error("Demo klinik hesabı onaylı değil; `npm run demo:sil` ile temizleyip tekrar dene.");
    // Önceki sürümlerde eklenen ad ("DEMO … (test kaydı)") güncellenir.
    const renames = await Promise.all([
      supabase.from("institutions").update({ name: DEMO_CLINIC_NAME }).eq("source_url", DEMO_SOURCE),
      supabase.from("clinic_accounts").update({ applied_name: DEMO_CLINIC_NAME }).eq("id", data.id),
    ]);
    for (const r of renames) if (r.error) throw r.error;
    return data.id;
  }

  // 1) Demo klinik hesabı (kayıt trigger'ı pending başvuru oluşturur). Şifre rastgele; giriş için kullanılmaz.
  const { data: created, error: userError } = await supabase.auth.admin.createUser({
    email: DEMO_EMAIL,
    password: randomBytes(24).toString("base64url"),
    email_confirm: true,
    user_metadata: {
      applied_name: DEMO_CLINIC_NAME,
      applied_district: "serdivan",
      applied_phone: "+902640000000",
      contact_email: DEMO_EMAIL,
    },
  });
  if (userError) throw userError;

  // 2) DEMO kurum kaydı: ilan detayındaki klinik kutusu için aktif, ama rehberde listelenmez (0005).
  let { data: institution } = await supabase.from("institutions").select("id").eq("source_url", DEMO_SOURCE).maybeSingle();
  if (!institution) {
    const { data, error } = await supabase
      .from("institutions")
      .insert({
        name: DEMO_CLINIC_NAME,
        type: "veteriner_klinigi",
        district: "serdivan",
        source_url: DEMO_SOURCE,
        show_in_directory: false,
        last_checked_at: new Date().toISOString().slice(0, 10),
      })
      .select("id")
      .single();
    if (error) throw error;
    institution = data;
  }

  // 3) Başvuruyu onayla ve kuruma bağla
  const { data: clinic, error: clinicError } = await supabase
    .from("clinic_accounts")
    .update({ status: "approved", institution_id: institution.id })
    .eq("user_id", created.user.id)
    .select("id")
    .single();
  if (clinicError) throw clinicError;
  return clinic.id;
}

async function add() {
  const clinicId = await ensureDemoClinic();
  await removeListings(clinicId); // eski demo sahiplendirme ilanları yerine yenileri

  const now = Date.now();
  for (const [index, l] of LISTINGS.entries()) {
    const { photo, alt, ...fields } = l;
    const { data: listing, error: listingError } = await supabase
      .from("listings")
      .insert({ ...fields, clinic_id: clinicId, status: "pending" })
      .select("id")
      .single();
    if (listingError) throw listingError;

    const storagePath = `${clinicId}/${listing.id}/${randomUUID()}.webp`;
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, await demoPhoto(photo), { contentType: "image/webp" });
    if (uploadError) throw uploadError;
    const { error: photoError } = await supabase
      .from("listing_photos")
      .insert({ listing_id: listing.id, storage_path: storagePath, sort_order: 0, alt_text: alt });
    if (photoError) throw photoError;

    // Yönetici onayı gibi yayımla; yayın tarihi birer gün arayla geriye (Karabaş en yeni).
    const { error: publishError } = await supabase
      .from("listings")
      .update({ status: "published", is_sample: true, published_at: new Date(now - index * DAY_MS).toISOString() })
      .eq("id", listing.id);
    if (publishError) throw publishError;
    console.log(`  ✓ ${l.title} → /ilan/${listing.id}`);
  }
  console.log(`${LISTINGS.length} örnek sahiplendirme ilanı yayında.`);

  const demoUserId = await ensureDemoUser();
  await removeSamplePosts(demoUserId); // eski örnek kayıp/iş ilanları yerine yenileri
  await addSamplePosts(demoUserId);
  console.log(`${lostPosts().length} örnek kayıp/bulundu ve ${servicePosts().length} örnek iş ilanı yayında.`);
}

async function remove() {
  const user = await findDemoUser();
  const { data: clinic } = user
    ? await supabase.from("clinic_accounts").select("id").eq("user_id", user.id).maybeSingle()
    : { data: null };

  if (clinic) await removeListings(clinic.id);
  if (user) {
    const { error } = await supabase.auth.admin.deleteUser(user.id); // clinic_accounts cascade ile silinir
    if (error) throw error;
  }
  const demoUser = await findUser(DEMO_USER_EMAIL);
  await removeSamplePosts(demoUser?.id ?? null);
  if (demoUser) {
    const { error } = await supabase.auth.admin.deleteUser(demoUser.id);
    if (error) throw error;
  }

  const { error: instError } = await supabase.from("institutions").delete().eq("source_url", DEMO_SOURCE);
  if (instError) throw instError;
  console.log(user || demoUser ? "Demo verisi silindi." : "Silinecek demo verisi bulunamadı (kalan DEMO kurum kaydı varsa silindi).");
}

const command = process.argv[2];
(command === "sil" ? remove() : command === "ekle" ? add() : Promise.reject(new Error("Kullanım: demo-data.ts ekle|sil")))
  .catch((e) => {
    console.error("Hata:", e instanceof Error ? e.message : e);
    process.exit(1);
  });
