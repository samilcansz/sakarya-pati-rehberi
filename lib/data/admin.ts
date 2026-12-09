import "server-only";
import type { PostClinic } from "@/lib/types";
import { redirect } from "next/navigation";
import type {
  AnimalSex,
  ClinicStatus,
  InstitutionType,
  ListingStatus,
  LostKind,
  LostStatus,
  PhoneLabel,
  ServiceKind,
  ServiceSpecies,
  ServiceStatus,
  ServiceType,
  Species,
  TriState,
} from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Sayfa ve server action'lar için yönetici kontrolü (proxy'deki kontrole ek olarak).
 * Yönetici değilse ana sayfaya yönlendirir.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect("/");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) redirect("/");
  return supabase;
}

/** Bekleyen başvuru, ilan, kayıp ilanı ve iş ilanı sayıları (yönetici RLS'i ile). */
export async function countPendingWork() {
  const supabase = await createClient();
  const [clinics, listings, lost, service] = await Promise.all([
    supabase.from("clinic_accounts").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("lost_pet_posts").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("service_posts").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const c = clinics.count ?? 0;
  const l = listings.count ?? 0;
  const k = lost.count ?? 0;
  const s = service.count ?? 0;
  return { clinics: c, listings: l, lostPosts: k, servicePosts: s, total: c + l + k + s };
}

// ---------------------------------------------------------------------------
// Başvurular
// ---------------------------------------------------------------------------

export type Application = {
  id: string;
  user_id: string;
  applied_name: string;
  applied_district: string;
  applied_phone: string;
  contact_email: string;
  status: ClinicStatus;
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  institution: { id: string; name: string; district: string } | null;
  email_confirmed: boolean;
  listing_count: number;
};

export async function getApplications(status: ClinicStatus | null): Promise<Application[]> {
  const supabase = await requireAdmin();
  let query = supabase
    .from("clinic_accounts")
    .select(
      "id,user_id,applied_name,applied_district,applied_phone,contact_email,status,review_note,created_at,reviewed_at,institution:institutions(id,name,district),listings(count)",
    )
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data, error } = await query.overrideTypes<
    (Omit<Application, "email_confirmed" | "listing_count"> & { listings: { count: number }[] })[],
    { merge: false }
  >();
  if (error) throw new Error(`Başvurular yüklenemedi: ${error.message}`);

  // E-posta doğrulama durumu auth şemasında; sadece sunucuda service role ile okunur.
  const confirmed = new Set<string>();
  const adminClient = createAdminClient();
  for (let page = 1; page < 20; page++) {
    const { data: users, error: usersError } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
    if (usersError) break;
    users.users.forEach((u) => u.email_confirmed_at && confirmed.add(u.id));
    if (users.users.length < 1000) break;
  }

  return data.map(({ listings, ...a }) => ({
    ...a,
    email_confirmed: confirmed.has(a.user_id),
    listing_count: listings[0]?.count ?? 0,
  }));
}

/** Onayda bağlanabilecek kurumlar (aktif/pasif tümü; arama istemcide). */
export async function getInstitutionOptions() {
  const supabase = await requireAdmin();
  const { data, error } = await supabase
    .from("institutions")
    .select("id,name,district,type,phone,is_active")
    .order("name");
  if (error) throw new Error(`Kurumlar yüklenemedi: ${error.message}`);
  return data as { id: string; name: string; district: string; type: InstitutionType; phone: string | null; is_active: boolean }[];
}

export async function getApplication(id: string) {
  const supabase = await requireAdmin();
  const { data } = await supabase
    .from("clinic_accounts")
    .select("id,applied_name,applied_district,applied_phone,status")
    .eq("id", id)
    .maybeSingle();
  return data as { id: string; applied_name: string; applied_district: string; applied_phone: string; status: ClinicStatus } | null;
}

// ---------------------------------------------------------------------------
// İlanlar
// ---------------------------------------------------------------------------

export type AdminListing = {
  id: string;
  title: string;
  species: Species;
  district: string;
  age_text: string | null;
  sex: AnimalSex;
  vaccinated: TriState;
  neutered: TriState;
  health_notes: string | null;
  description: string;
  status: ListingStatus;
  review_note: string | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  institution: { name: string; phone: string | null } | null;
  clinic: { applied_name: string; status: ClinicStatus } | null;
  photos: { storage_path: string }[];
};

export const LISTING_TABS = [
  { value: "bekleyen", label: "Bekleyen", statuses: ["pending"] },
  { value: "yayinda", label: "Yayında", statuses: ["published"] },
  { value: "tumu", label: "Tümü", statuses: null },
] as const;
export type ListingTab = (typeof LISTING_TABS)[number]["value"];

export async function getAdminListings(tab: ListingTab): Promise<AdminListing[]> {
  const supabase = await requireAdmin();
  const statuses = LISTING_TABS.find((t) => t.value === tab)?.statuses ?? null;
  let query = supabase
    .from("listings")
    .select(
      "id,title,species,district,age_text,sex,vaccinated,neutered,health_notes,description,status,review_note,is_sample,created_at,updated_at,published_at,institution:institutions(name,phone),clinic:clinic_accounts(applied_name,status),photos:listing_photos(storage_path,sort_order)",
    )
    .order("updated_at", { ascending: tab === "bekleyen" })
    .order("sort_order", { referencedTable: "listing_photos", ascending: true });
  if (statuses) query = query.in("status", statuses as unknown as string[]);
  const { data, error } = await query.overrideTypes<AdminListing[], { merge: false }>();
  if (error) throw new Error(`İlanlar yüklenemedi: ${error.message}`);
  return data;
}

// ---------------------------------------------------------------------------
// Kayıp / bulundu ilanları
// ---------------------------------------------------------------------------

export type AdminLostPost = {
  id: string;
  kind: LostKind;
  species: Species;
  pet_name: string | null;
  district: string;
  neighborhood: string | null;
  event_date: string;
  distinguishing_marks: string;
  description: string;
  contact_phone: string | null;
  status: LostStatus;
  review_note: string | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  photos: { storage_path: string }[];
  /** Klinik ilanıysa klinik (ilanda kurumsal numara gösterilir). */
  clinic: PostClinic | null;
};

export async function getAdminLostPosts(tab: ListingTab): Promise<AdminLostPost[]> {
  const supabase = await requireAdmin();
  const statuses = LISTING_TABS.find((t) => t.value === tab)?.statuses ?? null;
  let query = supabase
    .from("lost_pet_posts")
    .select(
      "id,kind,species,pet_name,district,neighborhood,event_date,distinguishing_marks,description,contact_phone,status,review_note,is_sample,created_at,updated_at,published_at,photos:lost_pet_photos(storage_path,sort_order),clinic:institutions(name,phone,phone_label)",
    )
    .order("updated_at", { ascending: tab === "bekleyen" })
    .order("sort_order", { referencedTable: "lost_pet_photos", ascending: true });
  if (statuses) query = query.in("status", statuses as unknown as string[]);
  const { data, error } = await query.overrideTypes<AdminLostPost[], { merge: false }>();
  if (error) throw new Error(`Kayıp ilanları yüklenemedi: ${error.message}`);
  return data;
}

// ---------------------------------------------------------------------------
// İş ilanları (bakıcı / gezdirici)
// ---------------------------------------------------------------------------

export type AdminServicePost = {
  id: string;
  kind: ServiceKind;
  service_type: ServiceType;
  species: ServiceSpecies;
  district: string;
  title: string;
  description: string;
  price_text: string | null;
  is_flexible: boolean;
  start_date: string | null;
  end_date: string | null;
  contact_phone: string | null;
  status: ServiceStatus;
  review_note: string | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  photos: { storage_path: string }[];
  /** Klinik ilanıysa klinik (ilanda kurumsal numara gösterilir). */
  clinic: PostClinic | null;
};

export async function getAdminServicePosts(tab: ListingTab): Promise<AdminServicePost[]> {
  const supabase = await requireAdmin();
  const statuses = LISTING_TABS.find((t) => t.value === tab)?.statuses ?? null;
  let query = supabase
    .from("service_posts")
    .select(
      "id,kind,service_type,species,district,title,description,price_text,is_flexible,start_date,end_date,contact_phone,status,review_note,is_sample,created_at,updated_at,published_at,photos:service_photos(storage_path,sort_order),clinic:institutions(name,phone,phone_label)",
    )
    .order("updated_at", { ascending: tab === "bekleyen" })
    .order("sort_order", { referencedTable: "service_photos", ascending: true });
  if (statuses) query = query.in("status", statuses as unknown as string[]);
  const { data, error } = await query.overrideTypes<AdminServicePost[], { merge: false }>();
  if (error) throw new Error(`İş ilanları yüklenemedi: ${error.message}`);
  return data;
}

// ---------------------------------------------------------------------------
// Kurumlar
// ---------------------------------------------------------------------------

export type AdminInstitution = {
  id: string;
  name: string;
  type: InstitutionType;
  district: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  phone_label: PhoneLabel | null;
  hours: string | null;
  acceptance_notes: string | null;
  website: string | null;
  source_url: string | null;
  last_checked_at: string;
  is_active: boolean;
  show_in_directory: boolean;
};

const INSTITUTION_COLUMNS =
  "id,name,type,district,address,lat,lng,phone,phone_label,hours,acceptance_notes,website,source_url,last_checked_at,is_active,show_in_directory";

export async function getAdminInstitutions(): Promise<AdminInstitution[]> {
  const supabase = await requireAdmin();
  const { data, error } = await supabase.from("institutions").select(INSTITUTION_COLUMNS).order("name");
  if (error) throw new Error(`Kurumlar yüklenemedi: ${error.message}`);
  return data as AdminInstitution[];
}

export async function getAdminInstitution(id: string): Promise<AdminInstitution | null> {
  const supabase = await requireAdmin();
  const { data } = await supabase.from("institutions").select(INSTITUTION_COLUMNS).eq("id", id).maybeSingle();
  return data as AdminInstitution | null;
}
