import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Info } from "lucide-react";
import { BlogRow } from "@/components/blog/blog-row";
import { InlineText } from "@/components/blog/inline-text";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { PageHeader } from "@/components/layout/page-header";
import { ShareActions } from "@/components/listings/share-actions";
import { BLOG_POSTS, getBlogPost, getBlogPosts, readingMinutes, type BlogBlock } from "@/content/blog";
import { SITE_NAME } from "@/lib/constants";
import { formatLongDate } from "@/lib/format";
import { whatsappShareHref } from "@/lib/lost";
import { siteUrl } from "@/lib/site";

// Yazılar dosyada durduğu için tüm sayfalar derleme sırasında üretilir; listede olmayan slug 404 olur.
export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

/** Sitenin varsayılan paylaşım görseli (app/opengraph-image.png). Yazılarda kapak görseli yok. */
const DEFAULT_OG = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Sakarya Pati Rehberi: Sakarya’daki veteriner klinikleri, barınaklar ve sahiplendirme ilanları",
};

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = getBlogPost((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: "tr_TR",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.date,
      images: [DEFAULT_OG],
    },
    twitter: { card: "summary_large_image" },
  };
}

function Block({ block, lead }: { block: BlogBlock; lead: boolean }) {
  switch (block.type) {
    case "h2":
      return <h2 className="mt-6 text-2xl leading-snug tracking-tight sm:text-[28px]">{block.text}</h2>;
    case "p":
      return (
        <p className={lead ? "text-xl leading-[1.7] text-ink" : undefined}>
          <InlineText text={block.text} />
        </p>
      );
    case "ul":
    case "ol": {
      const List = block.type;
      return (
        <List className={`flex flex-col gap-2 pl-6 ${block.type === "ul" ? "list-disc marker:text-green" : "list-decimal marker:font-semibold marker:text-forest"}`}>
          {block.items.map((item) => (
            <li key={item} className="pl-1.5">
              <InlineText text={item} />
            </li>
          ))}
        </List>
      );
    }
    case "note":
      return (
        <aside className="mt-4 flex gap-3 rounded-r-xl border-l-[3px] border-green bg-mint-soft px-5 py-4 text-base leading-relaxed text-ink">
          <Info className="mt-0.5 size-5 shrink-0 text-green-hover" strokeWidth={2} aria-hidden="true" />
          <p>
            <InlineText text={block.text} />
          </p>
        </aside>
      );
  }
}

// params URL'ye bağlı olduğu için okuyan kısım Suspense içinde: sayfa iskeleti (geri linki) anında görünür.
export default function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  return (
    <>
      <ReadingProgress />
      <PageHeader back={{ href: "/blog", label: "Blog" }} width="2xl" />
      <main className="mx-auto w-full max-w-[680px] flex-1 px-4 pb-20 sm:pb-28">
        <Suspense fallback={<div className="h-96 rounded-2xl bg-cream motion-safe:animate-pulse" aria-hidden="true" />}>
          <BlogPostContent params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function BlogPostContent({ params }: { params: PageProps<"/blog/[slug]">["params"] }) {
  const post = getBlogPost((await params).slug);
  if (!post) notFound();

  const url = `${siteUrl()}/blog/${post.slug}`;
  const others = getBlogPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 2);
  const firstParagraph = post.body.findIndex((b) => b.type === "p");

  return (
    <>
      <article>
        <header className="flex flex-col gap-4 border-b border-forest/10 pb-8">
          <h1 className="font-display text-[clamp(36px,6vw,56px)] font-semibold leading-[1.08] tracking-[-0.02em]">{post.title}</h1>
          <p className="text-sm text-ink-muted">
            <time dateTime={post.date}>{formatLongDate(post.date)}</time> · {readingMinutes(post)} dk okuma
          </p>
        </header>
        <div className="mt-8 flex flex-col gap-5 text-lg leading-[1.75] text-ink">
          {post.body.map((b, i) => (
            <Block key={i} block={b} lead={i === firstParagraph} />
          ))}
        </div>
      </article>

      <section aria-labelledby="paylas" className="mt-14 flex flex-col gap-3 border-t border-forest/10 pt-8">
        <h2 id="paylas" className="text-lg tracking-tight">
          Bu yazıyı paylaş
        </h2>
        <div className="max-w-md">
          <ShareActions whatsappHref={whatsappShareHref(post.title, url)} url={url} />
        </div>
      </section>

      {others.length > 0 && (
        <section aria-labelledby="diger-yazilar" className="mt-14">
          <h2 id="diger-yazilar" className="text-2xl tracking-tight">
            Diğer yazılar
          </h2>
          <ul className="mt-4 border-t border-forest/10">
            {others.map((p, i) => (
              <BlogRow key={p.slug} post={p} number={i + 1} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
