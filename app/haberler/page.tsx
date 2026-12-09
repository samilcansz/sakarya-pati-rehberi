import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { NewsList } from "@/components/news/news-list";
import { PostEmpty } from "@/components/posts/post-empty";
import { getNews } from "@/content/haberler";

export const metadata: Metadata = {
  title: "Haberler",
  description: "Sakarya'daki sokak hayvanlarıyla ilgili haberler, asıl kaynaklarının bağlantılarıyla.",
};

export default function NewsPage() {
  const news = getNews();
  return (
    <main className="flex-1">
      <PageHeader title="Sakarya'dan patili haberler" width="4xl">
        <p>Sokak hayvanlarıyla ilgili haberleri kısa özetleriyle derliyoruz. Ayrıntılar için her haberin kaynağına git.</p>
      </PageHeader>
      <section aria-label="Haber listesi" className="mx-auto w-full max-w-4xl px-4 pb-20 pt-4 sm:pb-28">
        {news.length === 0 ? <PostEmpty icon={Newspaper} message="Henüz haber eklenmedi." /> : <NewsList news={news} />}
      </section>
    </main>
  );
}
