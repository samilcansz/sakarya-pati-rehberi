// Blog yazıları. Genel bilgilendirme amaçlıdır: tıbbi doz veya ilaç önerisi yazılmaz, veterinere yönlendirilir.
// Metinlerde site içi bağlantı: [bağlantı metni](/yol) — yazı sayfasında yeşil alt çizgili bağlantı olur.
// Yeni yazı eklerken slug benzersiz ve URL'ye uygun (küçük harf, Türkçe karaktersiz, tireli) olmalı.

export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "note"; text: string };

export type BlogPost = {
  slug: string;
  title: string;
  /** Liste kartında ve meta açıklamada görünen kısa özet. */
  excerpt: string;
  /** Yayın tarihi, YYYY-AA-GG. */
  date: string;
  body: BlogBlock[];
};

const VET_NOTE =
  "Bu yazı genel bilgilendirme amaçlıdır. Hayvanın sağlığıyla ilgili her konuda bir veteriner hekime danış; ilaç veya tedaviye kendi başına karar verme.";

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "sokakta-yarali-hayvan-gorursen",
    title: "Sokakta yaralı bir hayvan görürsen ne yapmalısın?",
    excerpt: "Önce kendi güvenliğini sağla, sonra en yakın veteriner kliniğini veya belediyenin bakımevini ara. Adım adım neler yapabileceğini anlattık.",
    date: "2026-12-08",
    body: [
      {
        type: "p",
        text: "Yaralı bir hayvanla karşılaşmak insanı telaşlandırır. Sakin kalıp birkaç basit adımı sırayla izlemek, hem senin hem de hayvanın güvenliği için en iyisidir.",
      },
      { type: "h2", text: "1. Önce kendi güvenliğini sağla" },
      {
        type: "p",
        text: "Acı çeken ve korkan bir hayvan, normalde çok uysal olsa bile ısırabilir veya tırmalayabilir. Trafiğin aktığı bir yoldaysan önce kendini güvene al. Hayvana yavaşça, yandan yaklaş; ani hareketlerden ve yüksek sesten kaçın.",
      },
      { type: "h2", text: "2. Yardım çağır" },
      {
        type: "p",
        text: "En hızlı yol, bulunduğun ilçedeki bir veteriner kliniğini veya belediyenin sokak hayvanları bakımevini aramaktır. Telefonda hayvanın türünü, nerede olduğunu ve gördüğün durumu kısaca anlat; sana ne yapman gerektiğini söyleyecekler.",
      },
      {
        type: "ul",
        items: [
          "[Veterinerler sayfasından](/rehber) ilçeni seçerek kliniklerin ve bakımevlerinin telefonlarına ulaşabilirsin.",
          "Gitmeden önce kurumu arayıp hayvanı kabul edip edemeyeceklerini sor.",
          "Bulunduğun yerin adresini veya yakındaki belirgin bir noktayı not et.",
        ],
      },
      { type: "h2", text: "3. Yardım gelene kadar" },
      {
        type: "ul",
        items: [
          "Hayvanı mümkünse tehlikeden uzak, sessiz bir yerde tut.",
          "Yemek, su veya ilaç verme; bazı durumlarda zarar verebilir. Ne yapacağını veterinere sor.",
          "Taşıman gerekiyorsa kalın bir havlu veya battaniye kullan, hayvanın vücudunu olabildiğince düz tut.",
          "Kendini tehlikeye atacak bir müdahaleden kaçın; gerekirse uzaktan gözle ve yardım bekle.",
        ],
      },
      { type: "note", text: VET_NOTE },
    ],
  },
  {
    slug: "sahiplenmeden-once-dusunmen-gereken-5-sey",
    title: "Sahiplenmeden önce düşünmen gereken 5 şey",
    excerpt: "Bir hayvanı sahiplenmek yıllar süren bir sorumluluk. Karar vermeden önce kendine sorman gereken beş soru.",
    date: "2026-12-08",
    body: [
      {
        type: "p",
        text: "Bir kedi ya da köpeğe yuva olmak çok güzel bir karar. Ama bu karar hayvanın bütün hayatını etkiler. Sahiplenmeden önce aşağıdaki soruları dürüstçe cevaplamak, hem senin hem de yeni dostunun mutlu olması için önemli.",
      },
      { type: "h2", text: "1. Zamanın var mı?" },
      {
        type: "p",
        text: "Köpekler her gün yürüyüşe, oyuna ve ilgiye ihtiyaç duyar. Kediler daha bağımsız görünse de yalnız kalmaktan hoşlanmayabilir. Günlük düzenine yeni bir canı sığdırabilecek misin, düşün.",
      },
      { type: "h2", text: "2. Masraflarını karşılayabilir misin?" },
      {
        type: "p",
        text: "Mama ve kum gibi düzenli giderlerin yanında aşılar, kontroller ve beklenmedik hastalıklar için veteriner masrafları olur. Bu giderleri önceden hesaba kat.",
      },
      { type: "h2", text: "3. Evin ve yaşam koşulların uygun mu?" },
      {
        type: "p",
        text: "Kiradaysan ev sahibinin izni olup olmadığını öğren. Evde başka hayvanlar, küçük çocuklar veya alerjisi olan biri varsa bunu da göz önünde bulundur.",
      },
      { type: "h2", text: "4. Uzun vadeli plan yapabilir misin?" },
      {
        type: "p",
        text: "Kediler ve köpekler uzun yıllar yaşayabilir. Taşınma, iş değişikliği veya tatil gibi durumlarda hayvana kimin bakacağını şimdiden düşün. Sahiplenilen hayvanın geri verilmesi onun için çok zor bir deneyimdir.",
      },
      { type: "h2", text: "5. Hayvanın ihtiyaçlarını öğrendin mi?" },
      {
        type: "p",
        text: "Her hayvanın yaşı, karakteri ve sağlık durumu farklıdır. İlanı veren klinikle konuş; hayvanın alışkanlıklarını, aşı ve kısırlaştırma durumunu, varsa özel bakım ihtiyaçlarını sor.",
      },
      {
        type: "p",
        text: "Bu soruların cevabı içine sindiyse [Sahiplendirme sayfasındaki](/sahiplendirme) ilanlara göz atabilirsin. Sahiplendirme görüşmesi ve koşulları ilanı veren klinikle konuşulur.",
      },
      { type: "note", text: VET_NOTE },
    ],
  },
  {
    slug: "kisin-sokak-hayvanlarina-destek",
    title: "Kışın sokak hayvanlarına nasıl destek olabilirsin?",
    excerpt: "Soğuk havalarda sokak hayvanları için su, mama ve korunaklı bir köşe büyük fark yaratır. Küçük ama işe yarayan öneriler.",
    date: "2026-12-08",
    body: [
      {
        type: "p",
        text: "Soğuk, yağmur ve kar, sokakta yaşayan hayvanlar için zor günler demek. Küçük adımlarla bu dönemi biraz daha kolay geçirmelerine yardım edebilirsin.",
      },
      { type: "h2", text: "Su ve mama" },
      {
        type: "ul",
        items: [
          "Su kaplarını sık kontrol et; soğukta su donabilir. Kabı gün içinde tazele.",
          "Mamayı temiz kaplarda, yağmurdan korunan bir yere bırak.",
          "Artık yemek, baharatlı veya tuzlu yiyecekler vermekten kaçın.",
          "Kapları düzenli topla ve temizle; çevreyi kirli bırakma.",
        ],
      },
      { type: "h2", text: "Korunaklı bir köşe" },
      {
        type: "p",
        text: "Rüzgâr almayan, yerden biraz yükseltilmiş bir kulübe veya kutu hayvanların ısınmasına yardım eder. İçine koyduğun örtüleri ıslandığında değiştir; ıslak örtü hayvanı ısıtmak yerine daha çok üşütür. Kulübe koyacaksan bina yönetiminin ve komşuların görüşünü al.",
      },
      { type: "h2", text: "Arabanı çalıştırmadan önce" },
      {
        type: "p",
        text: "Kediler soğukta sıcak kalmak için park etmiş araçların motor bölmesine girebilir. Arabanı çalıştırmadan önce kaputa birkaç kez hafifçe vurmak, içeride bir hayvan varsa kaçmasına fırsat verir.",
      },
      { type: "h2", text: "Hasta veya zayıf görünen bir hayvan görürsen" },
      {
        type: "p",
        text: "Titreyen, hareket etmekte zorlanan veya yaralı görünen bir hayvan için bulunduğun ilçedeki veteriner kliniğini ya da belediyenin bakımevini ara. Telefon numaralarına Veterinerler sayfasından ulaşabilirsin.",
      },
      { type: "note", text: VET_NOTE },
    ],
  },
];

const WORDS_PER_MINUTE = 200;

/** Okuma süresi (dakika), yazının kelime sayısından hesaplanır. */
export function readingMinutes(post: BlogPost): number {
  const text = post.body
    .map((b) => ("text" in b ? b.text : b.items.join(" ")))
    .join(" ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

/** En yeni yazı önce. */
export function getBlogPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort((a, b) => b.date.localeCompare(a.date));
}
