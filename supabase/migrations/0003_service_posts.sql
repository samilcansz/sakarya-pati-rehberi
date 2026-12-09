-- =====================================================================
-- Sakarya Pati Rehberi — 0003: İş ilanları (bakıcı / gezdirici) (CLAUDE.md bölüm 5B)
--
-- 0001_init.sql ve 0002_lost_pets.sql'den SONRA çalıştır. Yapı 0002 ile aynı:
--   * Durum makinesi trigger ile zorunlu (service_posts_guard)
--   * Fotoğraf kuralları trigger ile zorunlu (service_photos_guard / _after_change)
--   * RLS: herkes yayındaki/kapanmış ilanı okur; kullanıcı kendi ilanını yönetir
--   * Ayrı Storage bucket'ı: service-photos, yol {user_id}/{post_id}/{uuid}.webp
--
-- Farklar: fotoğraf isteğe bağlı (0–2), 18 yaş beyanı zorunlu, tarih aralığı
-- veya "düzenli / esnek", kapatılan ilan "closed" (Tamamlandı / Kapandı).
-- =====================================================================

create type service_post_kind as enum ('arayan','veren');          -- Hizmet arıyorum / Hizmet veriyorum
create type service_type as enum ('gezdirme','evde_bakim','konaklama','diger');
create type service_species as enum ('kedi','kopek','diger','farketmez');
create type service_post_status as enum ('pending','needs_changes','published','closed','removed');

create table service_posts (
  id uuid primary key default gen_random_uuid(),
  -- Örnek ilanlarda (is_sample) null olabilir; gerçek ilanda trigger auth.uid() yazar.
  user_id uuid references auth.users(id) on delete cascade,
  kind service_post_kind not null,
  service_type service_type not null,
  species service_species not null,
  district text not null references districts(slug),
  title text not null check (char_length(title) between 5 and 80),
  description text not null check (char_length(description) between 20 and 2000),
  is_flexible boolean not null default false,   -- "Düzenli / esnek": tarih tutulmaz
  start_date date,
  end_date date,
  price_text text check (price_text is null or char_length(price_text) between 1 and 60),
  contact_phone text check (contact_phone is null or contact_phone ~ '^\+90[0-9]{10}$'), -- E.164
  phone_consent_at timestamptz,                 -- "Telefon numaramın yayımlanmasını kabul ediyorum"
  adult_confirmed_at timestamptz,               -- "18 yaşından büyüğüm"
  status service_post_status not null default 'pending',
  review_note text,
  is_sample boolean not null default false,
  published_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_post_owner check (is_sample or user_id is not null),
  -- Tarih aralığı ya da esnek; aralık en fazla 180 gün.
  constraint service_post_schedule check (
    (is_flexible and start_date is null and end_date is null)
    or (not is_flexible and start_date is not null and end_date is not null
        and end_date >= start_date and end_date - start_date <= 180)
  ),
  -- Gerçek ilanda 18 yaş beyanı zorunlu.
  constraint service_post_adult check (is_sample or adult_confirmed_at is not null),
  -- Gerçek ve açık ilanda telefon + yayın onayı zorunlu. Kapanan/kaldırılan ilanda telefon silinir.
  constraint service_post_contact check (
    is_sample
    or status in ('closed','removed')
    or (contact_phone is not null and phone_consent_at is not null)
  )
);

create table service_photos (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references service_posts(id) on delete cascade,
  storage_path text not null unique,
  sort_order int not null default 0   -- 0 = kapak fotoğrafı
);

create index on service_posts (status, published_at desc);
create index on service_posts (kind, district, service_type, species) where status = 'published';
create index on service_posts (user_id);
create index on service_photos (post_id, sort_order);


-- ---------------------------------------------------------------------
-- Durum makinesi
--
-- | Kim       | Geçiş                                  | Not                             |
-- | Kullanıcı | (yeni) → pending                        | user_id = auth.uid()            |
-- | Kullanıcı | published / needs_changes → pending     | İçerik değişince otomatik       |
-- | Kullanıcı | published → closed                      | closed_at = now()               |
-- | Yönetici  | pending → published                     | published_at ilk yayında now()  |
-- | Yönetici  | pending → needs_changes                 | review_note zorunlu             |
-- | Yönetici  | herhangi → removed                      | review_note zorunlu             |
--
-- has_admin_rights() current_user'a baktığı için trigger SECURITY INVOKER'dır (0001'deki not).
-- ---------------------------------------------------------------------
create function service_posts_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  content_changed boolean;
  dates_changed boolean;
  today date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if tg_op = 'INSERT' then
    if not has_admin_rights() then
      if auth.uid() is null then raise exception 'İlan vermek için giriş yapmalısın'; end if;
      new.user_id := auth.uid();
      new.status := 'pending';
      new.review_note := null;
      new.is_sample := false;
      new.published_at := null;
      new.closed_at := null;
      new.created_at := now();
      new.updated_at := now();
      if new.phone_consent_at is not null then new.phone_consent_at := now(); end if;
      if new.adult_confirmed_at is not null then new.adult_confirmed_at := now(); end if;
      if not new.is_flexible and new.end_date < today then
        raise exception 'Bitiş tarihi geçmiş olamaz';
      end if;
      if (select count(*) from service_posts
          where user_id = new.user_id and status in ('pending','needs_changes','published')) >= 5 then
        raise exception 'Aynı anda en fazla 5 açık iş ilanın olabilir';
      end if;
    end if;
    -- Yönetici/SQL ile doğrudan yayında eklenen ilan (ör. seed_demo.sql)
    if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
    return new;
  end if;

  -- UPDATE
  new.id := old.id;
  new.created_at := old.created_at;
  new.updated_at := now();

  if has_admin_rights() then
    if new.status = 'published' and old.status <> 'published' then
      if new.published_at is null then new.published_at := now(); end if;
      new.review_note := null;  -- yayına alınan ilanda eski düzeltme gerekçesi kalmasın
    end if;
    if new.status in ('needs_changes','removed') and coalesce(btrim(new.review_note),'') = '' then
      raise exception 'Gerekçe zorunlu';
    end if;
  else
    -- Kullanıcı
    if old.user_id is distinct from auth.uid() then raise exception 'Yetkisiz'; end if;
    if old.status in ('closed','removed') then raise exception 'Bu ilan değiştirilemez'; end if;

    new.user_id := old.user_id;
    new.is_sample := old.is_sample;
    new.review_note := old.review_note;
    new.published_at := old.published_at;
    new.closed_at := old.closed_at;
    new.adult_confirmed_at := old.adult_confirmed_at;
    -- Onay zamanı sadece numara değişince yenilenir; geri alınamaz.
    if new.contact_phone is distinct from old.contact_phone and new.phone_consent_at is not null then
      new.phone_consent_at := now();
    else
      new.phone_consent_at := old.phone_consent_at;
    end if;

    content_changed := (new.kind, new.service_type, new.species, new.district, new.title, new.description,
                        new.is_flexible, new.start_date, new.end_date, new.price_text, new.contact_phone)
                   is distinct from
                       (old.kind, old.service_type, old.species, old.district, old.title, old.description,
                        old.is_flexible, old.start_date, old.end_date, old.price_text, old.contact_phone);
    dates_changed := (new.is_flexible, new.start_date, new.end_date)
                     is distinct from (old.is_flexible, old.start_date, old.end_date);

    if new.status = 'closed' and old.status = 'published' and not content_changed then
      new.closed_at := now();
    elsif content_changed or new.status = 'pending' then
      new.status := 'pending';
      new.review_note := null;
    elsif new.status <> old.status then
      raise exception 'Geçersiz durum değişikliği';
    end if;

    if dates_changed and not new.is_flexible and new.end_date < today then
      raise exception 'Bitiş tarihi geçmiş olamaz';
    end if;
  end if;

  -- Kapanan veya kaldırılan ilanda telefon saklanmaz.
  if new.status in ('closed','removed') then
    new.contact_phone := null;
    if new.status = 'closed' and new.closed_at is null then new.closed_at := now(); end if;
  end if;
  return new;
end $$;

create trigger service_posts_guard before insert or update on service_posts
for each row execute function service_posts_guard();


-- ---------------------------------------------------------------------
-- Fotoğraflar: sahiplik, dosya yolu, en fazla 2 (en az sınırı yok).
-- ---------------------------------------------------------------------
create function service_photos_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  p service_posts%rowtype;
  target_post uuid;
begin
  if has_admin_rights() then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  target_post := case when tg_op = 'DELETE' then old.post_id else new.post_id end;
  select * into p from service_posts where id = target_post;

  if p.id is null or p.user_id is distinct from auth.uid() then
    raise exception 'Yetkisiz';
  end if;
  if p.status in ('closed','removed') then
    raise exception 'Bu ilan değiştirilemez';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  if tg_op = 'UPDATE'
     and (new.post_id <> old.post_id or new.storage_path <> old.storage_path) then
    raise exception 'Fotoğraf dosyası değiştirilemez; yeni fotoğraf ekleyin';
  end if;

  -- Yol: {user_id}/{post_id}/{uuid}.webp
  if new.storage_path not like p.user_id::text || '/' || p.id::text || '/%' then
    raise exception 'Geçersiz dosya yolu';
  end if;

  if tg_op = 'INSERT'
     and (select count(*) from service_photos where post_id = new.post_id) >= 2 then
    raise exception 'Bir iş ilanına en fazla 2 fotoğraf eklenebilir';
  end if;

  return new;
end $$;

create trigger service_photos_guard before insert or update or delete on service_photos
for each row execute function service_photos_guard();

create function service_photos_after_change() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  target_post uuid;
  current_status service_post_status;
begin
  if has_admin_rights() then return null; end if;

  target_post := case when tg_op = 'DELETE' then old.post_id else new.post_id end;
  select status into current_status from service_posts where id = target_post;
  if not found then return null; end if;  -- ilan silinmiş (cascade)

  if current_status in ('published','needs_changes') then
    update service_posts set status = 'pending' where id = target_post;
  end if;
  return null;
end $$;

create trigger service_photos_after_change after insert or delete on service_photos
for each row execute function service_photos_after_change();


-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table service_posts  enable row level security;
alter table service_photos enable row level security;

-- Herkes: yayındaki ve kapanmış ilanlar
create policy service_posts_public_read on service_posts
  for select using (status in ('published','closed'));
-- Kullanıcı: kendi ilanlarının hepsi; ekleme ve güncelleme (silme yok)
create policy service_posts_own_read on service_posts
  for select to authenticated using (user_id = auth.uid());
create policy service_posts_own_insert on service_posts
  for insert to authenticated with check (user_id = auth.uid());
create policy service_posts_own_update on service_posts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Yönetici: hepsi
create policy service_posts_admin_all on service_posts
  for all to authenticated using (is_admin()) with check (is_admin());

-- Fotoğraflar: ilan görünürse fotoğraf da görünür (alt sorgu service_posts RLS'ine tabidir)
create policy service_photos_read on service_photos
  for select using (exists (select 1 from service_posts p where p.id = post_id));
create policy service_photos_own_insert on service_photos
  for insert to authenticated
  with check (exists (select 1 from service_posts p where p.id = post_id and p.user_id = auth.uid()));
create policy service_photos_own_update on service_photos
  for update to authenticated
  using (exists (select 1 from service_posts p where p.id = post_id and p.user_id = auth.uid()))
  with check (exists (select 1 from service_posts p where p.id = post_id and p.user_id = auth.uid()));
create policy service_photos_own_delete on service_photos
  for delete to authenticated
  using (exists (select 1 from service_posts p where p.id = post_id and p.user_id = auth.uid()));
create policy service_photos_admin_all on service_photos
  for all to authenticated using (is_admin()) with check (is_admin());

-- Ziyaretçi sadece okur; boşaltma (truncate) kimseye açık değil.
revoke insert, update, delete, truncate on table service_posts, service_photos from anon;
revoke truncate on table service_posts, service_photos from authenticated;


-- ---------------------------------------------------------------------
-- Storage: service-photos (herkese açık okuma)
-- Yol: {user_id}/{post_id}/{uuid}.webp
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('service-photos', 'service-photos', true, 5242880, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Silme ve üzerine yazma için Storage API ayrıca select izni ister.
create policy service_photos_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'service-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy service_photos_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'service-photos'
    and (
      public.is_admin()
      or (
        (storage.foldername(name))[1] = auth.uid()::text
        and exists (
          select 1 from public.service_posts p
          where p.id::text = (storage.foldername(name))[2]
            and p.user_id = auth.uid()
            and p.status not in ('closed','removed')
        )
      )
    )
  );

create policy service_photos_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'service-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
