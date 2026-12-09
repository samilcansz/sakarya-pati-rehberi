// Haberler. Yönetim panelinden ekleme sonraki aşama; şimdilik buraya elle eklenir.
// KURAL: Haber uydurulmaz. Her haberin asıl kaynağı (sourceUrl) zorunludur. Başlık ve özet kaynaktaki bilgiden
// yazılır; bilgi eklenmez, rakamlar değiştirilmez. Yayın tarihi bilinmiyorsa `date` boş bırakılır (listede görünmez).

/** Kaynak türü: belediye veya basın (gazete, televizyon, haber sitesi). Haberler sayfasındaki sekmeler buna göre. */
export type NewsSourceType = "belediye" | "basin";

export const NEWS_SOURCE_TYPE_LABELS: Record<NewsSourceType, string> = { belediye: "Belediye", basin: "Basın" };

export type NewsItem = {
  title: string;
  /** 1–2 cümlelik özet. */
  summary: string;
  sourceUrl: string;
  /** Yayın adı, ör. "Sakarya Büyükşehir Belediyesi", "Posta". */
  sourceName: string;
  sourceType: NewsSourceType;
  /** Kaynaktaki yayın tarihi, YYYY-AA-GG. Bilinmiyorsa boş. */
  date?: string;
};

/** Liste sırası: dosyadaki sıra (çoğu haberin yayın tarihi bilinmediği için tarihe göre sıralanmaz). */
export const NEWS: NewsItem[] = [
  {
    title: "Pati İzi projesiyle sokak hayvanları yeni yuvalarını buluyor",
    summary:
      "Sakarya Büyükşehir Belediyesi'nin \"Pati İzi\" sahiplendirme projesinde yuva bekleyen hayvanlar @sbbbakimevi Instagram hesabında paylaşılıyor; sahiplenmek isteyenler bakımevini her gün 14.00–16.00 arasında ziyaret edebiliyor. Hayvanlar aşıları ve bakımları yapılarak teslim ediliyor, projeye destek veren yerel işletmeler de sahiplenenlere özel indirim sunuyor.",
    sourceUrl:
      "https://sakarya.bel.tr/a/Haber/sokaktaki-can-dostlari-buyuksehirin-%E2%80%98pati-izi-projesiyle-sicak-yuvaya-kavusuyor/23096",
    sourceName: "Sakarya Büyükşehir Belediyesi",
    sourceType: "belediye",
  },
  {
    title: "Doğal Yaşam Kampüsü ilk hayvanlarını kabul etti",
    summary:
      "Sokak Hayvanları Doğal Yaşam Kampüsü ve Rehabilitasyon Merkezi'nde ilk hayvan kabulü yapıldı ve hayvanlar Doğal Yaşam Alanı'na alınmaya başlandı. Belediye, İçişleri Bakanlığı'nın sokak hayvanları sürecine en hızlı uyum sağlayan şehrin Sakarya olduğunu açıkladı.",
    sourceUrl: "https://sakarya.bel.tr/a/Haber/sokak-hayvanlari-dogal-yasam-kampusu-ile-sakaryamiz-yine-bir-ilke-imza-atti/25585",
    sourceName: "Sakarya Büyükşehir Belediyesi",
    sourceType: "belediye",
  },
  {
    title: "Can dostlar için 14 bin 500 metrekarelik kampüs",
    summary:
      "14 bin 500 metrekarelik kampüste sahiplendirme bölümleri, pati kafe, pati shop, köpek parkı, yaşam alanları, açık hava amfi sahnesi, çocuk oyun alanları ve hayvan temalı bir kütüphane bulunuyor. Kafesler yerden ısıtmalı; engelli hayvanlar için de özel alanlar yapıldı.",
    sourceUrl: "https://www.posta.com.tr/yazarlar/mustafa-bakacak/can-dostlarin-yeni-dunyasi-2917071",
    sourceName: "Posta",
    sourceType: "basin",
  },
  {
    title: "Hayvanları Koruma Günü'nde hayvanseverler can dostlarla buluştu",
    summary:
      "Sakarya'da 4 Ekim Hayvanları Koruma Günü dolayısıyla \"Pati İzi Can Dostlar\" etkinliği düzenlendi ve hayvanseverler can dostlarla bir araya geldi.",
    sourceUrl: "https://www.gazetebirlik.com/sakaryada-hayvanseverler-can-dostlariyla-bulustu",
    sourceName: "Yeni Birlik Gazetesi",
    sourceType: "basin",
  },
  {
    title: "Bakım ve Rehabilitasyon Merkezi 2023'te on binden fazla hayvana hizmet verdi",
    summary:
      "Sokak Hayvanları Bakım ve Rehabilitasyon Merkezi'nin 2023 verilerine göre on binden fazla hayvana hizmet verildi. Bu dönemde 6 bin 72 sokak hayvanı kısırlaştırıldı, çipleme ve küpeleme yapıldı; 2 bin 190 kedi tedavi edildi.",
    sourceUrl: "https://sakarya.bel.tr/a/Haber/can-dostlarina-en-iyi-hizmet-on-bini-askin-sokak-hayvanina-buyuksehir-eli/22154",
    sourceName: "Sakarya Büyükşehir Belediyesi",
    sourceType: "belediye",
  },
  {
    title: "Selde mahsur kalan iki köpeği kurtardı, birini sahiplendi",
    summary:
      "Sakarya'da Fedai Şentürk, sel sırasında mahsur kalan iki köpeği hayatını tehlikeye atarak kurtardı ve köpeklerden birini sahiplendi.",
    sourceUrl: "https://www.ntv.com.tr/gundem/canini-hice-saydi-sele-kapilan-iki-kopegi-kurtardi-1744190",
    sourceName: "NTV",
    sourceType: "basin",
  },
];

export function getNews(): NewsItem[] {
  return NEWS;
}
