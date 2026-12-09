import "server-only";
import { cache } from "react";
import type { ClinicStatus, ListingStatus } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export type MyClinic = {
  id: string;
  applied_name: string;
  applied_district: string;
  applied_phone: string;
  status: ClinicStatus;
  review_note: string | null;
  institution: { name: string; district: string; phone: string | null; phone_label: string | null } | null;
};

export type MyListing = {
  id: string;
  title: string;
  status: ListingStatus;
  review_note: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  adopted_at: string | null;
  cover_path: string | null;
};

/**
 * Giriş yapmış kullanıcının oturumu, klinik kaydı ve yöneticilik durumu.
 * Hesap türü: klinik kaydı varsa (durumu ne olursa olsun) klinik, yoksa bireysel (CLAUDE.md 5C).
 * İstek başına tekilleştirilir.
 */
export const getMyAccount = cache(async function getMyAccount() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) return { userId: null, clinic: null, isAdmin: false } as const;

  const [clinicRes, adminRes] = await Promise.all([
    supabase
      .from("clinic_accounts")
      .select("id,applied_name,applied_district,applied_phone,status,review_note,institution:institutions(name,district,phone,phone_label)")
      // Yönetici RLS'i bütün başvuruları okuyabildiği için kendi satırıyla sınırla.
      .eq("user_id", userId)
      .maybeSingle()
      .overrideTypes<MyClinic, { merge: false }>(),
    supabase.rpc("is_admin"),
  ]);
  if (clinicRes.error) throw new Error(`Hesap bilgisi yüklenemedi: ${clinicRes.error.message}`);
  return { userId, clinic: clinicRes.data, isAdmin: adminRes.data === true } as const;
});

export type AccountType = "guest" | "bireysel" | "klinik";

/** Hesap türü (yönetici, kendi klinik kaydı yoksa bireysel sayılır; yetkileri ayrıca isAdmin ile). */
export function accountTypeOf(account: { userId: string | null; clinic: MyClinic | null }): AccountType {
  if (!account.userId) return "guest";
  return account.clinic ? "klinik" : "bireysel";
}

/** Kliniğin tüm ilanları (RLS: clinic_id = my_clinic_id(), sadece onaylı klinikler). */
export async function getMyListings(): Promise<MyListing[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select("id,title,status,review_note,created_at,updated_at,published_at,adopted_at,listing_photos(storage_path,sort_order)")
    .order("created_at", { ascending: false })
    .order("sort_order", { referencedTable: "listing_photos", ascending: true })
    .limit(1, { referencedTable: "listing_photos" })
    .overrideTypes<(Omit<MyListing, "cover_path"> & { listing_photos: { storage_path: string }[] })[], { merge: false }>();
  if (error) throw new Error(`İlanlar yüklenemedi: ${error.message}`);
  return data.map(({ listing_photos, ...l }) => ({ ...l, cover_path: listing_photos[0]?.storage_path ?? null }));
}

export type EditableListing = {
  id: string;
  status: ListingStatus;
  review_note: string | null;
  title: string;
  species: string;
  district: string;
  age_text: string | null;
  sex: string;
  vaccinated: string;
  neutered: string;
  health_notes: string | null;
  description: string;
  photos: { id: string; storage_path: string }[];
};

/** Kliniğin kendi ilanı (RLS), fotoğrafları sıralı. Bulunamazsa null. */
export async function getMyListing(id: string): Promise<EditableListing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select("id,status,review_note,title,species,district,age_text,sex,vaccinated,neutered,health_notes,description,listing_photos(id,storage_path,sort_order)")
    .eq("id", id)
    .order("sort_order", { referencedTable: "listing_photos", ascending: true })
    .maybeSingle()
    .overrideTypes<(Omit<EditableListing, "photos"> & { listing_photos: { id: string; storage_path: string }[] }) | null, { merge: false }>();
  if (error) throw new Error(`İlan yüklenemedi: ${error.message}`);
  if (!data) return null;
  const { listing_photos, ...rest } = data;
  return { ...rest, photos: listing_photos };
}
