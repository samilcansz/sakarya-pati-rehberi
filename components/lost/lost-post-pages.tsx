import { Blocked, requirePostAccess } from "@/components/account/post-access";
import { LostPostForm } from "@/components/lost/lost-post-form";
import { createLostPostAction, updateLostPostAction } from "@/lib/actions/lost-pets";
import { getMyLostPost } from "@/lib/data/lost-pets";
import { formatPhone } from "@/lib/phone";
import { PORTAL_HOME, type Portal } from "@/lib/portal";
import { lostPhotoUrl } from "@/lib/storage";
import { todayInIstanbul } from "@/lib/validation";

/** Yeni kayıp/bulundu ilanı: bireysel (/hesabim/ilan/yeni) ve klinik (/klinik/kayip-ilani/yeni). */
export async function NewLostPostContent({ portal }: { portal: Portal }) {
  const access = await requirePostAccess("lost", portal);
  if (!access.ok) return access.blocked;
  return (
    <LostPostForm
      mode="create"
      action={createLostPostAction}
      existingPhotos={[]}
      clinic={access.clinic}
      cancelHref={PORTAL_HOME[portal]}
      defaults={{
        kind: access.clinic ? "bulundu" : "",
        species: "",
        pet_name: "",
        district: "",
        neighborhood: "",
        event_date: todayInIstanbul(),
        distinguishing_marks: "",
        description: "",
        contact_phone: "",
      }}
    />
  );
}

/** Kayıp/bulundu ilanı düzenleme (bireysel ve klinik). */
export async function EditLostPostContent({ id, portal }: { id: string; portal: Portal }) {
  const access = await requirePostAccess("lost", portal, id);
  if (!access.ok) return access.blocked;
  const post = await getMyLostPost(access.userId, id);
  if (!post) return <Blocked portal={portal} message="İlan bulunamadı." />;
  if (post.status === "resolved" || post.status === "removed") {
    return <Blocked portal={portal} message="Kapatılan veya yayından kaldırılan ilan düzenlenemez." />;
  }
  return (
    <LostPostForm
      mode="edit"
      action={updateLostPostAction.bind(null, post.id)}
      existingPhotos={post.photos.map((p) => ({ id: p.id, url: lostPhotoUrl(p.storage_path) }))}
      isPublished={post.status === "published"}
      reviewNote={post.status === "needs_changes" ? post.review_note : null}
      clinic={access.clinic}
      cancelHref={PORTAL_HOME[portal]}
      defaults={{
        kind: post.kind,
        species: post.species,
        pet_name: post.pet_name ?? "",
        district: post.district,
        neighborhood: post.neighborhood ?? "",
        event_date: post.event_date,
        distinguishing_marks: post.distinguishing_marks,
        description: post.description,
        contact_phone: post.contact_phone ? formatPhone(post.contact_phone) : "",
      }}
    />
  );
}
