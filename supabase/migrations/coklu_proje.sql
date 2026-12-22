-- Veritabanını birden çok projeye açar (22 Aralık 2026'da uygulandı)
-- 1) Yedek: API'ye kapalı şemada 22 Aralık 2026 verisinin kopyası
create schema yedek;
revoke all on schema yedek from public, anon, authenticated;
create table yedek.villalar_20261222 as table public.villalar;
create table yedek.talepler_20261222 as table public.talepler;
create table yedek.hareketler_20261222 as table public.hareketler;
create table yedek.ihaleler_20261222 as table public.ihaleler;
create table yedek.teklifler_20261222 as table public.teklifler;
create table yedek.yetkililer_20261222 as table public.yetkililer;
create table yedek.mcp_anahtarlari_20261222 as table public.mcp_anahtarlari;

-- 2) Projeler, tipler, bloklar
create table public.projeler (
  kod text primary key check (kod ~ '^[a-z0-9-]{2,40}$'),
  ad text not null, tur text not null check (tur in ('villa','konut')),
  aciklama text, site text, sira smallint not null default 0
);
create table public.tipler (
  proje text not null references public.projeler(kod), kod text not null,
  ad text not null, oda text not null, brut numeric not null, net numeric, arsa numeric,
  fiyat numeric not null check (fiyat > 0), konum text, sira smallint not null default 0,
  primary key (proje, kod)
);
create table public.bloklar (
  proje text not null references public.projeler(kod), kod text not null check (kod ~ '^[A-Z]$'),
  ilerleme smallint not null check (ilerleme between 0 and 100),
  durum text not null check (durum in ('planda','riskli','gecikmis')),
  plan_bitis date not null, yeni_bitis date,
  yapilan text not null default '' check (char_length(yapilan) <= 600),
  siradaki text not null default '' check (char_length(siradaki) <= 300),
  neden text check (char_length(neden) <= 600), onlem text check (char_length(onlem) <= 600),
  guncelleme timestamptz not null default now(),
  primary key (proje, kod),
  constraint gecikmis_tarih_ister check (durum <> 'gecikmis' or yeni_bitis is not null)
);
insert into public.projeler (kod, ad, tur, aciklama, site, sira) values
 ('gokcekoy','Gökçekoy Villaları','villa','24 parsel, Ege','https://yusufeerdem.github.io/Gokcekoy-Villa-Web-Sitesi/',1);
insert into public.tipler (proje, kod, ad, oda, brut, arsa, fiyat, konum, sira) values
 ('gokcekoy','gokce','Gökçe','3+1',220,450,32500000,'sahile en yakın sıra',1),
 ('gokcekoy','lodos','Lodos','4+1',300,600,44000000,'yamacın orta kademesi',2),
 ('gokcekoy','poyraz','Poyraz','5+1',420,900,68000000,'yamacın en üst kademesi',3);

-- 3) Mevcut tablolara proje; belirtilmezse Gökçekoy (eski istekler çalışmaya devam eder)
alter table public.talepler drop constraint talepler_villa_no_fkey;
alter table public.ihaleler drop constraint ihaleler_villa_no_fkey;
alter table public.villalar
  add column proje text not null default 'gokcekoy' references public.projeler(kod),
  add column blok text, add column kat smallint,
  drop constraint villalar_no_check, drop constraint villalar_tip_check, drop constraint villalar_pkey;
alter table public.villalar
  add primary key (proje, no),
  add constraint villalar_no_check check (case when proje = 'gokcekoy' then no ~ '^V[0-9]{2}$' else no ~ '^[A-Z]-[0-9]{3}$' end),
  add constraint villalar_tip_fkey foreign key (proje, tip) references public.tipler(proje, kod),
  add constraint villalar_blok_fkey foreign key (proje, blok) references public.bloklar(proje, kod);
alter table public.talepler
  add column proje text not null default 'gokcekoy' references public.projeler(kod),
  add column tip text, add column izin boolean, add column haber boolean not null default false;
alter table public.talepler
  add constraint talepler_villa_no_fkey foreign key (proje, villa_no) references public.villalar(proje, no),
  add constraint talepler_tip_fkey foreign key (proje, tip) references public.tipler(proje, kod);
alter table public.hareketler add column proje text not null default 'gokcekoy' references public.projeler(kod);
alter table public.ihaleler add column proje text not null default 'gokcekoy' references public.projeler(kod);
alter table public.ihaleler add constraint ihaleler_villa_no_fkey foreign key (proje, villa_no) references public.villalar(proje, no);
alter table public.yetkililer add column projeler text[];
alter table public.mcp_anahtarlari add column projeler text[];
comment on column public.yetkililer.projeler is 'Boşsa bütün projeler';
comment on column public.mcp_anahtarlari.projeler is 'Boşsa bütün projeler';

-- 4) Yetki fonksiyonları
create function ozel.yetkili_mi(p_proje text) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.yetkililer where eposta = (auth.jwt() ->> 'email') and (projeler is null or p_proje = any(projeler)));
$f$;
create function ozel.yetkili_kapsar(p_projeler text[]) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.yetkililer where eposta = (auth.jwt() ->> 'email')
    and (projeler is null or (p_projeler is not null and p_projeler <@ projeler)));
$f$;
revoke all on function ozel.yetkili_mi(text), ozel.yetkili_kapsar(text[]) from public, anon;
grant execute on function ozel.yetkili_mi(text), ozel.yetkili_kapsar(text[]) to authenticated, service_role;

create or replace function ozel.villa_hareket_kaydet() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.durum is distinct from old.durum then
    new.guncelleme := now();
    insert into public.hareketler (proje, villa_no, eski_durum, yeni_durum, yapan)
    values (new.proje, new.no, old.durum, new.durum,
            coalesce(auth.jwt() ->> 'email', nullif(current_setting('vaziyet.yapan', true), '')));
  end if;
  return new;
end; $f$;
create function ozel.blok_zamani() returns trigger language plpgsql set search_path to '' as $f$
begin new.guncelleme := now(); return new; end; $f$;
create trigger blok_zamani before update on public.bloklar for each row execute function ozel.blok_zamani();

create or replace function public.ihale_kapat(p_ihale bigint, p_kazanan bigint default null) returns void language plpgsql security definer set search_path to '' as $f$
declare i public.ihaleler%rowtype;
begin
  if not ozel.yetkili_mi() then raise exception 'Bu işlem için yetkili danışman olmanız gerekir'; end if;
  select * into i from public.ihaleler where id = p_ihale for update;
  if not found then raise exception 'Açık artırma bulunamadı.'; end if;
  if not ozel.yetkili_mi(i.proje) then raise exception 'Bu projede yetkiniz yok'; end if;
  if p_kazanan is not null and not exists (select 1 from public.teklifler where id = p_kazanan and ihale_id = p_ihale) then
    raise exception 'Seçilen teklif bu açık artırmaya ait değil.';
  end if;
  update public.ihaleler set durum = 'kapandi', kazanan_teklif = p_kazanan, bitis = least(bitis, now()) where id = p_ihale;
  if p_kazanan is not null then
    perform set_config('vaziyet.yapan', coalesce(auth.jwt() ->> 'email', 'panel'), true);
    update public.villalar set durum = 'rezerve' where proje = i.proje and no = i.villa_no and durum = 'satista';
  end if;
end; $f$;

-- 5) Claude bağlantısı fonksiyonları
drop function public.mcp_anahtar_dogrula(text);
create function public.mcp_anahtar_dogrula(p_anahtar text) returns table(id uuid, ad text, projeler text[]) language plpgsql security definer set search_path to '' as $f$
begin
  return query update public.mcp_anahtarlari a set son_kullanim = now()
  where a.ozet = encode(extensions.digest(p_anahtar, 'sha256'), 'hex') and not a.iptal returning a.id, a.ad, a.projeler;
end; $f$;
drop function public.mcp_villa_durumu(text, text, text);
create function public.mcp_villa_durumu(p_no text, p_durum text, p_yapan text, p_proje text default 'gokcekoy') returns table(no text, eski text, yeni text) language plpgsql security definer set search_path to '' as $f$
declare eski_durum text;
begin
  select v.durum into eski_durum from public.villalar v where v.proje = p_proje and v.no = p_no for update;
  if not found then raise exception 'Konut bulunamadı: %', p_no; end if;
  perform set_config('vaziyet.yapan', p_yapan, true);
  update public.villalar v set durum = p_durum where v.proje = p_proje and v.no = p_no;
  return query select p_no, eski_durum, p_durum;
end; $f$;
drop function public.mcp_anahtari_olustur(text);
create function public.mcp_anahtari_olustur(p_ad text, p_projeler text[] default null) returns text language plpgsql security definer set search_path to '' as $f$
declare anahtar text;
begin
  if not ozel.yetkili_kapsar(p_projeler) then raise exception 'Bu işlem için seçilen projelerde yetkili danışman olmanız gerekir'; end if;
  if p_projeler is not null and (cardinality(p_projeler) = 0 or exists (select 1 from unnest(p_projeler) x where x is null or x not in (select kod from public.projeler))) then
    raise exception 'Geçersiz proje seçimi'; end if;
  anahtar := 'vz_' || encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.mcp_anahtarlari (ad, onek, ozet, olusturan, projeler)
  values (trim(p_ad), left(anahtar, 9), encode(extensions.digest(anahtar, 'sha256'), 'hex'), auth.jwt() ->> 'email', p_projeler);
  return anahtar;
end; $f$;
create or replace function public.mcp_anahtari_iptal(p_id uuid) returns void language plpgsql security definer set search_path to '' as $f$
begin
  if not exists (select 1 from public.mcp_anahtarlari a where a.id = p_id and ozel.yetkili_kapsar(a.projeler)) then
    raise exception 'Bu işlem için yetkili danışman olmanız gerekir'; end if;
  update public.mcp_anahtarlari set iptal = true where id = p_id;
end; $f$;
revoke all on function public.mcp_anahtar_dogrula(text), public.mcp_villa_durumu(text,text,text,text) from public, anon, authenticated;
grant execute on function public.mcp_anahtar_dogrula(text), public.mcp_villa_durumu(text,text,text,text) to service_role;
revoke all on function public.mcp_anahtari_olustur(text, text[]) from public, anon;
grant execute on function public.mcp_anahtari_olustur(text, text[]) to authenticated, service_role;

-- 6) Müşteri sitesi formu: tek giriş noktası, sınırlar veritabanında
create function public.talep_gonder(p_proje text, p_ad text, p_telefon text, p_eposta text, p_tip text default null, p_mesaj text default null, p_izin boolean default false, p_haber boolean default false)
returns void language plpgsql security definer set search_path to '' as $f$
declare tel text := regexp_replace(coalesce(p_telefon,''), '\D', '', 'g'); v_ad text := trim(coalesce(p_ad,'')); v_ep text := trim(coalesce(p_eposta,''));
begin
  if p_proje is null or not exists (select 1 from public.projeler where kod = p_proje) then raise exception 'Proje bulunamadı.'; end if;
  if p_izin is not true then raise exception 'Talebinizi alabilmemiz için izin vermeniz gerekir.'; end if;
  if char_length(v_ad) not between 2 and 80 then raise exception 'Adınızı yazın (2–80 karakter).'; end if;
  if char_length(tel) not between 10 and 15 then raise exception 'Geçerli bir telefon numarası yazın.'; end if;
  if char_length(v_ep) > 120 or v_ep !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Geçerli bir e-posta adresi yazın.'; end if;
  if char_length(coalesce(p_mesaj,'')) > 500 then raise exception 'Mesaj en çok 500 karakter olabilir.'; end if;
  if p_tip is not null and not exists (select 1 from public.tipler where proje = p_proje and kod = p_tip) then raise exception 'Geçersiz daire tipi.'; end if;
  perform pg_advisory_xact_lock(hashtext('talep:' || p_proje));
  if exists (select 1 from public.talepler t where t.proje = p_proje and t.telefon = tel and t.olusturma > now() - interval '1 minute')
     or (select count(*) from public.talepler t where t.proje = p_proje and t.olusturma > now() - interval '10 minutes') >= 30 then
    raise exception 'Kısa sürede çok fazla talep geldi. Biraz bekleyip tekrar deneyin.'; end if;
  insert into public.talepler (proje, ad, telefon, eposta, tip, mesaj, izin, haber)
  values (p_proje, v_ad, tel, v_ep, p_tip, nullif(trim(coalesce(p_mesaj,'')),''), true, coalesce(p_haber,false));
end; $f$;
revoke all on function public.talep_gonder(text,text,text,text,text,text,boolean,boolean) from public;
grant execute on function public.talep_gonder(text,text,text,text,text,text,boolean,boolean) to anon, authenticated;

-- 7) Satış toplamları (müşteri sitesi okur)
create view public.satis_ozeti with (security_invoker = true) as
  select proje, tip, durum, count(*)::int as adet from public.villalar group by proje, tip, durum;

-- 8) İzinler: yalnızca gereken işlemler
revoke insert, update, delete, truncate, references, trigger on public.villalar, public.talepler, public.hareketler, public.yetkililer, public.ihaleler, public.teklifler, public.mcp_anahtarlari from anon, authenticated;
revoke all on public.projeler, public.tipler, public.bloklar, public.satis_ozeti from anon, authenticated;
grant select on public.projeler, public.tipler, public.bloklar, public.satis_ozeti to anon, authenticated;
grant update (durum) on public.villalar, public.talepler to authenticated;
grant insert (ad, telefon, eposta, villa_no, mesaj, durum) on public.talepler to anon, authenticated;
grant update (ilerleme, durum, plan_bitis, yeni_bitis, yapilan, siradaki, neden, onlem) on public.bloklar to authenticated;
grant select (projeler) on public.mcp_anahtarlari to authenticated;

-- 9) Satır kuralları
alter table public.projeler enable row level security;
alter table public.tipler enable row level security;
alter table public.bloklar enable row level security;
create policy "projeler herkese acik" on public.projeler for select to anon, authenticated using (true);
create policy "tipler herkese acik" on public.tipler for select to anon, authenticated using (true);
create policy "bloklar herkese acik" on public.bloklar for select to anon, authenticated using (true);
create policy "santiyeyi yetkili gunceller" on public.bloklar for update to authenticated using (ozel.yetkili_mi(proje)) with check (ozel.yetkili_mi(proje));
alter policy "villa durumunu yetkili degistirir" on public.villalar using (ozel.yetkili_mi(proje)) with check (ozel.yetkili_mi(proje));
alter policy "talep durumunu yetkili degistirir" on public.talepler using (ozel.yetkili_mi(proje)) with check (ozel.yetkili_mi(proje));
alter policy "talepleri yetkili gorur" on public.talepler using (ozel.yetkili_mi(proje));
alter policy "talep herkes gonderebilir" on public.talepler with check (durum = 'yeni' and proje = 'gokcekoy');
alter policy "hareketleri yetkili gorur" on public.hareketler using (ozel.yetkili_mi(proje));
alter policy "yetkili teklifleri gorur" on public.teklifler using (exists (select 1 from public.ihaleler i where i.id = ihale_id and ozel.yetkili_mi(i.proje)));
alter policy "yetkili anahtarlari gorur" on public.mcp_anahtarlari using (ozel.yetkili_kapsar(projeler));
alter publication supabase_realtime add table public.bloklar;
create index talepler_proje_zaman on public.talepler (proje, olusturma desc);
create index hareketler_proje_zaman on public.hareketler (proje, zaman desc);
