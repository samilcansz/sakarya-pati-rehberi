import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { DesktopToc, MobileToc, type TocItem } from "@/components/legal/toc";

export const metadata: Metadata = {
  title: "KVKK Aydınlatma Metni",
  description: "Sakarya Pati Rehberi'nde hangi kişisel verilerin, hangi amaçla işlendiğine dair aydınlatma metni.",
};

// TODO (yayından önce): geçici adres. ".example" alan adı ayrılmıştır (RFC 2606); hiçbir yere e-posta gitmez.
// Proje için gerçek bir adres açılınca burayı değiştir.
const CONTACT_EMAIL = "iletisim@sakaryapatirehberi.example";
const UPDATED = "9 Aralık 2026";

const SECTIONS: TocItem[] = [
  { id: "veri-sorumlusu", title: "Veri sorumlusu" },
  { id: "islenen-veriler", title: "Hangi verileri işliyoruz" },
  { id: "amaclar", title: "Amaçlar" },
  { id: "hukuki-sebep", title: "Hukuki sebep" },
  { id: "paylasim-ve-saklama", title: "Kimlerle paylaşılır, nerede saklanır" },
  { id: "saklama-suresi", title: "Saklama süresi" },
  { id: "haklarin", title: "Hakların" },
  { id: "cerezler", title: "Çerezler" },
];

function Section({ index, children }: { index: number; children: React.ReactNode }) {
  const s = SECTIONS[index];
  return (
    <section aria-labelledby={s.id} className="border-t border-forest/10 pt-8 first:border-t-0 first:pt-0">
      <h2 id={s.id} className="text-2xl tracking-tight">
        <span className="mr-2 tabular-nums text-forest/40">{index + 1}.</span>
        {s.title}
      </h2>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </section>
  );
}

const Contact = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export default function KvkkPage() {
  return (
    <main className="flex-1">
      <PageHeader title="KVKK Aydınlatma Metni" width="6xl" compact>
        <p>
          6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında kişisel verilerinin nasıl işlendiğini açıklıyoruz.
        </p>
        <p className="mt-2 text-sm">Son güncelleme: {UPDATED}</p>
      </PageHeader>

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 pt-4 sm:pb-28 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <DesktopToc items={SECTIONS} />
        <div className="flex min-w-0 flex-col gap-8">
          <MobileToc items={SECTIONS} />

          <article className="flex max-w-[720px] flex-col gap-8 text-[17px] leading-[1.75] text-ink [&_a]:font-medium [&_a]:text-forest [&_a]:underline [&_a]:decoration-green [&_a]:underline-offset-4 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-6 [&_ul]:marker:text-green">
            <Section index={0}>
              <p>Sakarya Pati Rehberi, bir öğrenci sosyal sorumluluk projesidir.</p>
              <p>
                İletişim: <Contact />
              </p>
            </Section>

            <Section index={1}>
              <ul>
                <li>
                  <strong>Klinik başvurusu:</strong> klinik adı, ilçe, kurumsal telefon ve e-posta adresi.
                </li>
                <li>
                  <strong>Bireysel hesap:</strong> e-posta adresi (şifren şifrelenmiş olarak saklanır, kimse göremez).
                </li>
                <li>
                  <strong>İlanlar:</strong> ilanda yayımlanmasını ayrıca onayladığın telefon numarası ve ilan bilgileri; iş
                  ilanında “18 yaşından büyüğüm” beyanını işaretlediğin zaman (kimlik veya doğum tarihi istenmez).
                </li>
                <li>
                  <strong>İlan fotoğrafları:</strong> yüklemeden önce küçültülür ve içindeki konum (GPS) bilgisi silinir.
                </li>
                <li>
                  <strong>Teknik çerezler:</strong> yalnızca giriş yaptığında oturumu açık tutmak için gerekenler.
                </li>
              </ul>
              <p>Hesap açmadan siteyi gezen ziyaretçilerden kişisel veri toplanmaz.</p>
            </Section>

            <Section index={2}>
              <ul>
                <li>Hesabını ve klinik başvurularını doğrulamak,</li>
                <li>İlanları yayımlamak ve yönetmek (yönetici onayı, düzeltme, yayından kaldırma),</li>
                <li>Sahte ilan, dolandırıcılık ve spam gibi kötüye kullanımı önlemek.</li>
              </ul>
            </Section>

            <Section index={3}>
              <p>
                İlandaki telefon numaran için <strong>açık rızan</strong>: formdaki ayrı onay kutusunu işaretlemeden numaran
                yayımlanmaz. Diğer veriler, hesabının ve ilanlarının sunulabilmesi için <strong>hizmetin gerekli kıldığı</strong>{" "}
                ölçüde işlenir.
              </p>
            </Section>

            <Section index={4}>
              <p>
                Veriler bulut altyapı sağlayıcılarında saklanır: <strong>Supabase</strong> (veritabanı ve dosya depolama, AB
                bölgesi) ve <strong>Vercel</strong> (barındırma). Bu nedenle verilerin yurt dışına aktarımı söz konusudur.
                Veriler satılmaz ve reklam amacıyla paylaşılmaz.
              </p>
              <p>
                E-posta adresin hiçbir sayfada kamuya gösterilmez; yalnızca yönetici görebilir. İlanlarda yalnızca yayımlanmasını
                onayladığın telefon numarası görünür. Klinik ilanlarında kliniğin kamuya açık kurumsal adı ve telefonu
                gösterilir.
              </p>
              <p>
                Veterinerler sayfasının harita görünümünde harita görüntüleri OpenStreetMap sunucularından yüklenir.
              </p>
            </Section>

            <Section index={5}>
              <p>
                Verilerin, hesabın silinene veya ilanın kaldırılana kadar saklanır. Hesabın silindiğinde başvuru bilgilerin,
                ilanların ve ilan fotoğraflarının kayıtları da silinir.
              </p>
              <p>
                Bir ilan kapatıldığında (“Kavuştu”, “Tamamlandı” vb.) veya yayından kaldırıldığında ilandaki telefon numaran
                hemen silinir. Kapanan ilanın geri kalanının da silinmesini istersen <Contact /> adresine yazabilirsin.
              </p>
            </Section>

            <Section index={6}>
              <p>KVKK’nın 11. maddesi uyarınca şu haklara sahipsin:</p>
              <ul>
                <li>Kişisel verilerinin işlenip işlenmediğini öğrenme ve bilgi talep etme,</li>
                <li>Eksik veya yanlış işlenmişse düzeltilmesini isteme,</li>
                <li>Silinmesini isteme,</li>
                <li>İşlenmesine itiraz etme.</li>
              </ul>
              <p>
                Başvuru için: <Contact />
              </p>
            </Section>

            <Section index={7}>
              <p>
                Yalnızca giriş yaptığında oturumunu açık tutan <strong>zorunlu çerezler</strong> kullanılır. Reklam, analiz
                veya izleme çerezi kullanılmaz.
              </p>
            </Section>

            <p className="border-t border-forest/10 pt-6 text-sm text-ink-muted">Bu metin bir öğrenci projesi için hazırlanmıştır.</p>
          </article>
        </div>
      </div>
    </main>
  );
}
