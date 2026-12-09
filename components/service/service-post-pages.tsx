import { Blocked, requirePostAccess } from "@/components/account/post-access";
import { ServicePostForm } from "@/components/service/service-post-form";
import { createServicePostAction, updateServicePostAction } from "@/lib/actions/service-posts";
import { getMyServicePost } from "@/lib/data/service-posts";
import { formatPhone } from "@/lib/phone";
import { PORTAL_HOME, type Portal } from "@/lib/portal";
import { servicePhotoUrl } from "@/lib/storage";

/** Yeni iş ilanı: bireysel (/hesabim/is-ilani/yeni) ve klinik (/klinik/is-ilani/yeni). */
export async function NewServicePostContent({ portal }: { portal: Portal }) {
  const access = await requirePostAccess("service", portal);
  if (!access.ok) return access.blocked;
  return (
    <ServicePostForm
      mode="create"
      action={createServicePostAction}
      existingPhotos={[]}
      clinic={access.clinic}
      cancelHref={PORTAL_HOME[portal]}
      defaults={{
        kind: access.clinic ? "veren" : "",
        service_type: "",
        species: "",
        district: "",
        title: "",
        description: "",
        schedule: "",
        start_date: "",
        end_date: "",
        price_text: "",
        contact_phone: "",
      }}
    />
  );
}

/** İş ilanı düzenleme (bireysel ve klinik). */
export async function EditServicePostContent({ id, portal }: { id: string; portal: Portal }) {
  const access = await requirePostAccess("service", portal, id);
  if (!access.ok) return access.blocked;
  const post = await getMyServicePost(access.userId, id);
  if (!post) return <Blocked portal={portal} message="İlan bulunamadı." />;
  if (post.status === "closed" || post.status === "removed") {
    return <Blocked portal={portal} message="Kapatılan veya yayından kaldırılan ilan düzenlenemez." />;
  }
  return (
    <ServicePostForm
      mode="edit"
      action={updateServicePostAction.bind(null, post.id)}
      existingPhotos={post.photos.map((p) => ({ id: p.id, url: servicePhotoUrl(p.storage_path) }))}
      isPublished={post.status === "published"}
      reviewNote={post.status === "needs_changes" ? post.review_note : null}
      clinic={access.clinic}
      cancelHref={PORTAL_HOME[portal]}
      defaults={{
        kind: post.kind,
        service_type: post.service_type,
        species: post.species,
        district: post.district,
        title: post.title,
        description: post.description,
        schedule: post.is_flexible ? "esnek" : "tarih",
        start_date: post.start_date ?? "",
        end_date: post.end_date ?? "",
        price_text: post.price_text ?? "",
        contact_phone: post.contact_phone ? formatPhone(post.contact_phone) : "",
      }}
    />
  );
}
