-- Cabina en la tele (Roku): enlace con el iPhone. Aparte de Harf, Avera y del radar.
-- No guarda ubicación ni datos personales: solo qué avión se tocó, la última vez.
create schema if not exists tele;
revoke all on schema tele from public, anon, authenticated;
create table tele.enlace (
  tv text primary key,                       -- sha256 del identificador que la tele inventó para sí misma
  llave uuid not null default gen_random_uuid(),
  codigo text unique,
  vence timestamptz,
  enlazada boolean not null default false,
  n bigint not null default 0,
  orden jsonb,
  orden_t timestamptz,
  visto timestamptz not null default now(),
  creado timestamptz not null default now()
);
create table tele.intento (t timestamptz not null default now(), k text not null);
create index on tele.intento (t);
alter table tele.enlace enable row level security;
alter table tele.intento enable row level security;

-- Tope por minuto, para que nadie adivine códigos.
create function tele.pasa(p_k text, p_max int) returns boolean language plpgsql security definer set search_path = '' as $$
declare c int;
begin
  select count(*) into c from tele.intento where k = p_k and t > now() - interval '1 minute';
  if c >= p_max then return false; end if;
  insert into tele.intento (k) values (p_k);
  return true;
end $$;

-- La tele pide un código de 6 letras que dura 10 minutos.
create function public.tele_abre(p_tv text) returns json language plpgsql security definer set search_path = '' as $$
declare h text; c text; a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea; i int;
begin
  if p_tv is null or p_tv !~ '^[0-9a-f-]{32,40}$' then return json_build_object('error', 'tv'); end if;
  if not tele.pasa('abre', 10) then return json_build_object('error', 'espera'); end if;
  h := encode(sha256(convert_to(p_tv, 'UTF8')), 'hex');
  if not exists (select 1 from tele.enlace where tv = h) and (select count(*) from tele.enlace) >= 200 then return json_build_object('error', 'lleno'); end if;
  loop
    b := uuid_send(gen_random_uuid()); c := '';
    foreach i in array array[0, 1, 2, 3, 4, 5] loop c := c || substr(a, (get_byte(b, i) & 31) + 1, 1); end loop;
    exit when not exists (select 1 from tele.enlace where codigo = c);
  end loop;
  insert into tele.enlace (tv, codigo, vence) values (h, c, now() + interval '10 minutes')
  on conflict (tv) do update set codigo = excluded.codigo, vence = excluded.vence, visto = now();
  return json_build_object('codigo', c);
end $$;

-- El iPhone cambia el código por la llave de esa tele.
create function public.tele_une(p_codigo text) returns json language plpgsql security definer set search_path = '' as $$
declare r tele.enlace; c text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if length(c) <> 6 then return json_build_object('error', 'codigo'); end if;
  if not tele.pasa('une', 20) then return json_build_object('error', 'espera'); end if;
  update tele.enlace set enlazada = true, n = n + 1, orden = '{"k":"hola"}'::jsonb, orden_t = now() where codigo = c and vence > now() returning * into r;
  if r.tv is null then return json_build_object('error', 'codigo'); end if;
  return json_build_object('llave', r.llave);
end $$;

-- El iPhone deja una orden: qué avión ver, el radar o el tablero. Solo la última cuenta.
create function public.tele_manda(p_llave uuid, p_orden jsonb) returns json language plpgsql security definer set search_path = '' as $$
declare v timestamptz; o jsonb; k text := p_orden->>'k';
begin
  if k = 'avion' and (p_orden->>'hex') ~ '^[0-9a-f]{6}$' then
    o := jsonb_build_object('k', k, 'hex', p_orden->>'hex', 'cs', left(regexp_replace(coalesce(p_orden->>'cs', ''), '[^A-Z0-9-]', '', 'g'), 8));
  elsif k in ('radar', 'tablero') then o := jsonb_build_object('k', k);
  else return json_build_object('error', 'orden'); end if;
  update tele.enlace set n = n + 1, orden = o, orden_t = now() where llave = p_llave and enlazada returning visto into v;
  if v is null then return json_build_object('error', 'enlace'); end if;
  return json_build_object('ok', true, 'encendida', v > now() - interval '45 seconds');
end $$;

-- La tele pregunta si hay algo nuevo. Una orden de hace más de un minuto ya no cuenta.
create function public.tele_lee(p_tv text, p_desde bigint) returns json language plpgsql security definer set search_path = '' as $$
declare r tele.enlace; h text;
begin
  h := encode(sha256(convert_to(coalesce(p_tv, ''), 'UTF8')), 'hex');
  select * into r from tele.enlace where tv = h;
  if r.tv is null then return json_build_object('enlazada', false); end if;
  if r.visto < now() - interval '20 seconds' then update tele.enlace set visto = now() where tv = h; end if;
  if not r.enlazada then return json_build_object('enlazada', false); end if;
  return json_build_object('enlazada', true, 'n', r.n, 'nueva', coalesce(r.orden->>'k' = 'hola' and r.orden_t > now() - interval '30 seconds', false),
    'o', case when r.n > coalesce(p_desde, 0) and r.orden_t > now() - interval '60 seconds' then r.orden end);
end $$;

-- Desenlaza: la llave vieja deja de servir.
create function public.tele_suelta(p_tv text) returns json language plpgsql security definer set search_path = '' as $$
begin
  update tele.enlace set enlazada = false, llave = gen_random_uuid(), codigo = null, orden = null
  where tv = encode(sha256(convert_to(coalesce(p_tv, ''), 'UTF8')), 'hex');
  return json_build_object('ok', true);
end $$;

revoke all on function tele.pasa(text, int) from public, anon, authenticated;
revoke all on function public.tele_abre(text), public.tele_une(text), public.tele_manda(uuid, jsonb), public.tele_lee(text, bigint), public.tele_suelta(text) from public;
grant execute on function public.tele_abre(text), public.tele_une(text), public.tele_manda(uuid, jsonb), public.tele_lee(text, bigint), public.tele_suelta(text) to anon;
