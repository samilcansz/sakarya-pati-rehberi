-- =====================================================================
-- Sakarya Pati Rehberi — 0004: Kurumlara web sitesi; kaynak isteğe bağlı; 444'lü hatlar
--
-- 0001–0003'ten SONRA çalıştır. Tekrar çalıştırılabilir.
--
--  * institutions.website: kurumun kendi web sitesi (isteğe bağlı, http/https).
--  * institutions.source_url artık zorunlu değil (null olabilir). Doluysa yine http/https olmalı.
--  * Telefon: E.164 (+902641234567) VEYA 7 haneli 444'lü çağrı merkezi hattı (4449054).
-- =====================================================================

alter table institutions add column if not exists website text;

alter table institutions drop constraint if exists institutions_website_check;
alter table institutions add constraint institutions_website_check
  check (website is null or website ~* '^https?://');

alter table institutions alter column source_url drop not null;

alter table institutions drop constraint if exists phone_is_e164;
alter table institutions drop constraint if exists phone_format;
alter table institutions add constraint phone_format
  check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$' or phone ~ '^444[0-9]{4}$');
