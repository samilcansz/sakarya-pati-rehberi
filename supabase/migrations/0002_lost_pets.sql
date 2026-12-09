-- =====================================================================
-- Sakarya Pati Rehberi — 0002: Kayıp ve bulundu ilanları (CLAUDE.md bölüm 5A)
--
-- 0001_init.sql'den SONRA çalıştır. Yapı 0001'deki ilan sistemine benzer:
--   * Durum makinesi trigger ile zorunlu (lost_pet_posts_guard)
--   * Fotoğraf kuralları trigger ile zorunlu (lost_pet_photos_guard / _after_change)
--   * RLS: herkes yayındaki/kapanmış ilanı okur; kullanıcı kendi ilanını yönetir
--   * Ayrı Storage bucket'ı: lost-pet-photos, yol {user_id}/{post_id}/{uuid}.webp
--
-- İlan sahibi bir "kullanıcı"dır (auth.users). Klinik hesabı gerekmez;
-- metadata'sız kayıtları handle_new_clinic_user() zaten atlar.
-- =====================================================================

create type lost_pet_kind as enum ('kayip','bulundu');
create type lost_pet_status as enum ('pending','needs_changes','published','resolved','removed');

create table lost_pet_posts (
  id uuid primary key default gen_random_uuid(),
  -- Örnek ilanlarda (is_sample) null olabilir; gerçek ilanda trigger auth.uid() yazar.
  user_id uuid references auth.users(id) on delete cascade,
  kind lost_pet_kind not null,
  species species not null,
  pet_name text check (pet_name is null or char_length(pet_name) between 1 and 40),
  district text not null references districts(slug),
  neighborhood text check (neighborhood is null or char_length(neighborhood) between 2 and 80), -- açık adres DEĞİL
  event_date date not null,                                     -- kaybolma / bulunma tarihi
  distinguishing_marks text not null check (char_length(distinguishing_marks) between 3 and 500),
  description text not null check (char_length(description) between 20 and 2000),
  contact_phone text check (contact_phone is null or contact_phone ~ '^\+90[0-9]{10}$'), -- E.164
  phone_consent_at timestamptz,                                 -- "Telefon numaramın yayımlanmasını kabul ediyorum"
  status lost_pet_status not null default 'pending',
  review_note text,
  is_sample boolean not null default false,
  published_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Gerçek ilanın sahibi olmalı.
  constraint lost_post_owner check (is_sample or user_id is not null),
  -- Gerçek ve açık ilanda telefon + yayın onayı zorunlu. Kapanan/kaldırılan ilanda telefon silinir.
  constraint lost_post_contact check (
    is_sample
    or status in ('resolved','removed')
    or (contact_phone is not null and phone_consent_at is not null)
  )
);

create table lost_pet_photos (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references lost_pet_posts(id) on delete cascade,
  storage_path text not null unique,
  sort_order int not null default 0   -- 0 = kapak fotoğrafı
);

create index on lost_pet_posts (status, published_at desc);
create index on lost_pet_posts (district, species, kind) where status = 'published';
create index on lost_pet_posts (user_id);
create index on lost_pet_photos (post_id, sort_order);


-- ---------------------------------------------------------------------
-- Durum makinesi
--
-- | Kim       | Geçiş                                  | Not                             |
-- | Kullanıcı | (yeni) → pending                        | user_id = auth.uid()            |
-- | Kullanıcı | published / needs_changes → pending     | İçerik değişince otomatik       |
-- | Kullanıcı | published → resolved                    | resolved_at = now()             |
-- | Yönetici  | pending → published                     | published_at ilk yayında now()  |
-- | Yönetici  | pending → needs_changes                 | review_note zorunlu             |
-- | Yönetici  | herhangi → removed                      | review_note zorunlu             |
--
-- has_admin_rights() current_user'a baktığı için trigger SECURITY INVOKER'dır (0001'deki not).
-- ---------------------------------------------------------------------
create function lost_pet_posts_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  content_changed boolean;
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
      new.resolved_at := null;
      new.created_at := now();
      new.updated_at := now();
      if new.phone_consent_at is not null then new.phone_consent_at := now(); end if;
      if (select count(*) from lost_pet_posts
          where user_id = new.user_id and status in ('pending','needs_changes','published')) >= 5 then
        raise exception 'Aynı anda en fazla 5 açık ilanın olabilir';
      end if;
    end if;
    if new.event_date > today then raise exception 'Tarih ileri bir gün olamaz'; end if;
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
    if old.status in ('resolved','removed') then raise exception 'Bu ilan değiştirilemez'; end if;

    new.user_id := old.user_id;
    new.is_sample := old.is_sample;
    new.review_note := old.review_note;
    new.published_at := old.published_at;
    new.resolved_at := old.resolved_at;
    -- Onay zamanı sadece numara değişince yenilenir; geri alınamaz.
    if new.contact_phone is distinct from old.contact_phone and new.phone_consent_at is not null then
      new.phone_consent_at := now();
    else
      new.phone_consent_at := old.phone_consent_at;
    end if;

    content_changed := (new.kind, new.species, new.pet_name, new.district, new.neighborhood,
                        new.event_date, new.distinguishing_marks, new.description, new.contact_phone)
                   is distinct from
                       (old.kind, old.species, old.pet_name, old.district, old.neighborhood,
                        old.event_date, old.distinguishing_marks, old.description, old.contact_phone);

    if new.status = 'resolved' and old.status = 'published' and not content_changed then
      new.resolved_at := now();
    elsif content_changed or new.status = 'pending' then
      new.status := 'pending';
      new.review_note := null;
    elsif new.status <> old.status then
      raise exception 'Geçersiz durum değişikliği';
    end if;

    if content_changed and new.event_date is distinct from old.event_date and new.event_date > today then
      raise exception 'Tarih ileri bir gün olamaz';
    end if;
  end if;

  -- Kapanan veya kaldırılan ilanda telefon saklanmaz.
  if new.status in ('resolved','removed') then
    new.contact_phone := null;
    if new.status = 'resolved' and new.resolved_at is null then new.resolved_at := now(); end if;
  end if;
  return new;
end $$;

create trigger lost_pet_posts_guard before insert or update on lost_pet_posts
for each row execute function lost_pet_posts_guard();


-- ---------------------------------------------------------------------
-- Fotoğraflar: sahiplik, dosya yolu, en fazla 4; silmeden sonra en az 1.
-- ---------------------------------------------------------------------
create function lost_pet_photos_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  p lost_pet_posts%rowtype;
  target_post uuid;
begin
  if has_admin_rights() then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  target_post := case when tg_op = 'DELETE' then old.post_id else new.post_id end;
  select * into p from lost_pet_posts where id = target_post;

  if p.id is null or p.user_id is distinct from auth.uid() then
    raise exception 'Yetkisiz';
  end if;
  if p.status in ('resolved','removed') then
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
     and (select count(*) from lost_pet_photos where post_id = new.post_id) >= 4 then
    raise exception 'Bir ilana en fazla 4 fotoğraf eklenebilir';
  end if;

  return new;
end $$;

create trigger lost_pet_photos_guard before insert or update or delete on lost_pet_photos
for each row execute function lost_pet_photos_guard();

create function lost_pet_photos_after_change() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  target_post uuid;
  current_status lost_pet_status;
begin
  if has_admin_rights() then return null; end if;

  target_post := case when tg_op = 'DELETE' then old.post_id else new.post_id end;
  select status into current_status from lost_pet_posts where id = target_post;
  if not found then return null; end if;  -- ilan silinmiş (cascade)

  if tg_op = 'DELETE'
     and not exists (select 1 from lost_pet_photos where post_id = target_post) then
    raise exception 'İlanda en az 1 fotoğraf kalmalı';
  end if;

  if current_status in ('published','needs_changes') then
    update lost_pet_posts set status = 'pending' where id = target_post;
  end if;
  return null;
end $$;

create trigger lost_pet_photos_after_change after insert or delete on lost_pet_photos
for each row execute function lost_pet_photos_after_change();


-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table lost_pet_posts  enable row level security;
alter table lost_pet_photos enable row level security;

-- Herkes: yayındaki ve kapanmış ("Kavuştu") ilanlar
create policy lost_pet_posts_public_read on lost_pet_posts
  for select using (status in ('published','resolved'));
-- Kullanıcı: kendi ilanlarının hepsi; ekleme ve güncelleme (silme yok)
create policy lost_pet_posts_own_read on lost_pet_posts
  for select to authenticated using (user_id = auth.uid());
create policy lost_pet_posts_own_insert on lost_pet_posts
  for insert to authenticated with check (user_id = auth.uid());
create policy lost_pet_posts_own_update on lost_pet_posts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Yönetici: hepsi
create policy lost_pet_posts_admin_all on lost_pet_posts
  for all to authenticated using (is_admin()) with check (is_admin());

-- Fotoğraflar: ilan görünürse fotoğraf da görünür (alt sorgu lost_pet_posts RLS'ine tabidir)
create policy lost_pet_photos_read on lost_pet_photos
  for select using (exists (select 1 from lost_pet_posts p where p.id = post_id));
create policy lost_pet_photos_own_insert on lost_pet_photos
  for insert to authenticated
  with check (exists (select 1 from lost_pet_posts p where p.id = post_id and p.user_id = auth.uid()));
create policy lost_pet_photos_own_update on lost_pet_photos
  for update to authenticated
  using (exists (select 1 from lost_pet_posts p where p.id = post_id and p.user_id = auth.uid()))
  with check (exists (select 1 from lost_pet_posts p where p.id = post_id and p.user_id = auth.uid()));
create policy lost_pet_photos_own_delete on lost_pet_photos
  for delete to authenticated
  using (exists (select 1 from lost_pet_posts p where p.id = post_id and p.user_id = auth.uid()));
create policy lost_pet_photos_admin_all on lost_pet_photos
  for all to authenticated using (is_admin()) with check (is_admin());

-- Ziyaretçi sadece okur; boşaltma (truncate) kimseye açık değil.
revoke insert, update, delete, truncate on table lost_pet_posts, lost_pet_photos from anon;
revoke truncate on table lost_pet_posts, lost_pet_photos from authenticated;


-- ---------------------------------------------------------------------
-- Storage: lost-pet-photos (herkese açık okuma)
-- Yol: {user_id}/{post_id}/{uuid}.webp
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lost-pet-photos', 'lost-pet-photos', true, 5242880, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Silme ve üzerine yazma için Storage API ayrıca select izni ister.
create policy lost_pet_photos_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'lost-pet-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy lost_pet_photos_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'lost-pet-photos'
    and (
      public.is_admin()
      or (
        (storage.foldername(name))[1] = auth.uid()::text
        and exists (
          select 1 from public.lost_pet_posts p
          where p.id::text = (storage.foldername(name))[2]
            and p.user_id = auth.uid()
            and p.status not in ('resolved','removed')
        )
      )
    )
  );

create policy lost_pet_photos_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'lost-pet-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
