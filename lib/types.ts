import type { AnimalSex, InstitutionType, ListingStatus, PhoneLabel, Species, TriState } from "@/lib/constants";

export type Institution = {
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
  /** Kurumun kendi web sitesi (varsa). */
  website: string | null;
  /** Bilginin kaynağı (varsa); web sitesiyle aynı olabilir. */
  source_url: string | null;
  last_checked_at: string;
};

/** Akış ve ana sayfa kartları için ilan özeti. */
export type ListingSummary = {
  id: string;
  title: string;
  species: Species;
  district: string;
  age_text: string | null;
  sex: AnimalSex;
  vaccinated: TriState;
  neutered: TriState;
  is_sample: boolean;
  published_at: string | null;
  adopted_at: string | null;
  clinic_name: string | null;
  cover_path: string | null;
  cover_alt: string | null;
};

/** İlan detay sayfası. */
export type ListingDetail = {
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
  status: Extract<ListingStatus, "published" | "adopted">;
  is_sample: boolean;
  published_at: string | null;
  adopted_at: string | null;
  institution: { name: string; district: string; phone: string | null; phone_label: PhoneLabel | null } | null;
  photos: { id: string; storage_path: string; alt_text: string | null }[];
};

/** Klinik tarafından verilen kayıp/bulundu veya iş ilanının kliniği (institutions'tan; CLAUDE.md 5C). */
export type PostClinic = { name: string; phone: string | null; phone_label: string | null };
