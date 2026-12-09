import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/clinic/sign-out-button";
import { EmptyState } from "@/components/empty-state";
import { FormAlert } from "@/components/forms/form-alert";
import { PawIcon } from "@/components/icons/paw";
import { PostRow, SectionHeader, ServiceRow } from "@/components/account/post-rows";
import { getMyAccount } from "@/lib/data/clinic";
import { getMyLostPosts } from "@/lib/data/lost-pets";
import { getMyServicePosts } from "@/lib/data/service-posts";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Hesabım", robots: { index: false } };

const NOTICES: Record<string, string> = {
  "ilan-gonderildi": "İlanın incelemeye alındı.",
  "degisiklik-yok": "Değişiklik yapılmadı; ilan olduğu gibi duruyor.",
  "sifre-guncellendi": "Şifren güncellendi.",
};

async function AccountContent({ searchParams }: { searchParams: PageProps<"/hesabim">["searchParams"] }) {
  const [{ userId, clinic }, sp] = await Promise.all([getMyAccount(), searchParams]);
  if (!userId) redirect("/giris/bireysel?next=/hesabim");
  // Klinik hesabının ilanları klinik panelindedir (CLAUDE.md 5C).
  if (clinic) redirect("/klinik/panel");
  const [posts, servicePosts] = await Promise.all([getMyLostPosts(userId), getMyServicePosts(userId)]);
  const mesaj = Array.isArray(sp.mesaj) ? sp.mesaj[0] : sp.mesaj;
  const notice = mesaj ? NOTICES[mesaj] : undefined;

  return (
    <div className="flex flex-col gap-6">
      {notice && (
        <FormAlert tone="success">
          <span className="inline-flex items-center gap-2">
            {notice}
            <PawIcon className="size-5 text-forest motion-safe:animate-[heart-pop_0.8s_ease-out]" />
          </span>
        </FormAlert>
      )}
      <section aria-labelledby="kayip-ilanlarim" className="flex flex-col gap-4">
        <SectionHeader id="kayip-ilanlarim" title="Kayıp ve bulundu ilanlarım" newHref="/hesabim/ilan/yeni" />
        {posts.length === 0 ? (
          <EmptyState message="Henüz kayıp veya bulundu ilanın yok. Kaybettiğin ya da bulduğun bir hayvan için ilan oluşturabilirsin." />
        ) : (
          <ul className="flex flex-col gap-4">
            {posts.map((p) => (
              <PostRow key={p.id} post={p} />
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="is-ilanlarim" className="flex flex-col gap-4 border-t-2 border-mint pt-6">
        <SectionHeader id="is-ilanlarim" title="İş ilanlarım" newHref="/hesabim/is-ilani/yeni" />
        {servicePosts.length === 0 ? (
          <EmptyState message="Henüz iş ilanın yok. Bakıcı arıyorsan ya da gezdirme/bakım hizmeti veriyorsan ilan oluşturabilirsin." />
        ) : (
          <ul className="flex flex-col gap-4">
            {servicePosts.map((p) => (
              <ServiceRow key={p.id} post={p} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AccountPage({ searchParams }: PageProps<"/hesabim">) {
  return (
    <>
    <PageHeader title="Hesabım" width="4xl" compact actions={<SignOutButton />}>
      <p>İlanların yönetici onayından sonra yayına girer.</p>
    </PageHeader>
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-10">
      <Suspense
        fallback={
          <div className="flex flex-col gap-4 motion-safe:animate-pulse" aria-hidden="true">
            <div className="h-12 w-64 rounded-full bg-card" />
            <div className="h-40 rounded-3xl bg-card" />
            <div className="h-40 rounded-3xl bg-card" />
          </div>
        }
      >
        <AccountContent searchParams={searchParams} />
      </Suspense>
    </main>
    </>
  );
}
