-- Carmesim server: Progeny (accounts, keys, lineages) and online tables. PostgreSQL 14+, made for Supabase.
-- Run it once in the SQL editor, then run the founding script (see server/README.md).
-- Every rule lives here. The game only calls the cr_* functions; it can never read or write a table.
--
-- Why 111 can never become 112: an account needs (generation, ordinal), generation is 1 to 13, ordinal is at most 3 in the
-- first generation and 9 in the others, and the pair is unique. 3 + 12 * 9 = 111, whatever any function does.

begin;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists carmesim;
revoke all on schema carmesim from public;
do $$ begin if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if; end $$;

-- ---------- Progeny
create table carmesim.generations (
  gen smallint primary key check (gen between 1 and 13),
  capacity smallint not null, keys_each smallint not null,
  check (capacity = case when gen = 1 then 3 else 9 end),
  check (keys_each = case when gen = 1 then 3 when gen = 13 then 0 else 1 end)
);
insert into carmesim.generations select g, case when g = 1 then 3 else 9 end, case when g = 1 then 3 when g = 13 then 0 else 1 end from generate_series(1, 13) g;

create table carmesim.lineages (
  id smallint primary key check (id between 1 and 3),
  founded_at timestamptz not null default now()
);

create table carmesim.accounts (
  id uuid primary key default gen_random_uuid(),
  login text not null check (login ~ '^[A-Za-z0-9_.-]{3,24}$'),
  display text not null check (char_length(display) between 2 and 24),
  pw text,                                   -- bcrypt; null once the account is erased
  temp boolean not null default false,       -- the password was given by someone else and should be changed
  crest text not null default 'coroa' check (crest ~ '^[a-z]{1,12}$'),
  admin boolean not null default false,
  state text not null default 'active' check (state in ('active', 'suspended', 'erased')),
  gen smallint not null references carmesim.generations (gen),
  ordinal smallint not null check (ordinal between 1 and case when gen = 1 then 3 else 9 end),
  lineage smallint not null references carmesim.lineages (id),
  parent uuid, parent_gen smallint, key_id uuid unique,
  joined_at timestamptz not null default now(), seen_at timestamptz,
  unique (gen, ordinal), unique (id, gen), unique (id, gen, lineage),
  -- A founder has no origin and is the founder of one lineage. Everyone else has one, exactly one generation above:
  -- that alone makes cycles and self-reference impossible.
  check ((gen = 1 and parent is null and parent_gen is null and key_id is null and lineage = ordinal)
      or (gen > 1 and parent is not null and parent_gen = gen - 1 and key_id is not null and parent <> id)),
  foreign key (parent, parent_gen, lineage) references carmesim.accounts (id, gen, lineage)
);
create unique index accounts_login on carmesim.accounts (lower(login));
create unique index accounts_display on carmesim.accounts (lower(display)) where state <> 'erased';
create index accounts_parent on carmesim.accounts (parent);

create table carmesim.founders (
  account uuid primary key, gen smallint not null default 1 check (gen = 1), lineage smallint not null unique,
  foreign key (account, gen, lineage) references carmesim.accounts (id, gen, lineage)
);

create table carmesim.keys (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$'),
  owner uuid not null, owner_gen smallint not null check (owner_gen between 1 and 12),
  slot smallint not null check (slot between 1 and case when owner_gen = 1 then 3 else 1 end),
  dest_gen smallint not null generated always as (owner_gen + 1) stored,
  state text not null default 'available' check (state in ('available', 'used', 'revoked')),
  issued_at timestamptz not null default now(), used_at timestamptz, used_by uuid unique,
  unique (owner, slot), unique (id, owner, owner_gen),
  check ((state = 'used') = (used_by is not null) and (used_at is null) = (used_by is null) and used_by is distinct from owner),
  foreign key (owner, owner_gen) references carmesim.accounts (id, gen),
  foreign key (used_by, dest_gen) references carmesim.accounts (id, gen) deferrable initially deferred
);
alter table carmesim.accounts add foreign key (key_id, parent, parent_gen) references carmesim.keys (id, owner, owner_gen);

create table carmesim.history (               -- every key issued, used or revoked
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  event text not null check (event in ('founded', 'issued', 'used', 'revoked')), key_id uuid, account uuid, gen smallint
);
create table carmesim.audit (                 -- every administrative intervention
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  admin uuid, action text not null, target uuid, detail text
);
create table carmesim.sessions (
  hash text primary key, account uuid not null references carmesim.accounts (id), made_at timestamptz not null default now(), until timestamptz not null default now() + interval '60 days'
);
create table carmesim.attempts (what text not null, at timestamptz not null default now());
create index attempts_what on carmesim.attempts (what, at);

-- What is written in the book stays written, even for functions with every privilege.
create function carmesim.guard() returns trigger language plpgsql as $$
begin
  if tg_op in ('DELETE', 'TRUNCATE') then raise exception 'PROGENY: records are permanent'; end if;
  if tg_table_name = 'accounts' then
    if (new.id, new.gen, new.ordinal, new.lineage, new.joined_at) is distinct from (old.id, old.gen, old.ordinal, old.lineage, old.joined_at)
      or (new.parent, new.parent_gen, new.key_id) is distinct from (old.parent, old.parent_gen, old.key_id) then raise exception 'PROGENY: origin and generation cannot change'; end if;
    if old.state = 'erased' then raise exception 'PROGENY: an erased account stays erased'; end if;
  elsif tg_table_name = 'keys' then
    if (new.id, new.code, new.owner, new.owner_gen, new.slot, new.issued_at) is distinct from (old.id, old.code, old.owner, old.owner_gen, old.slot, old.issued_at) then raise exception 'PROGENY: a key cannot be transferred or rewritten'; end if;
    if old.state <> 'available' then raise exception 'PROGENY: this key is spent'; end if;
  else raise exception 'PROGENY: % is fixed', tg_table_name; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['generations', 'lineages', 'accounts', 'founders', 'keys', 'history', 'audit'] loop
    execute format('create trigger guard before update or delete on carmesim.%I for each row execute function carmesim.guard()', t);
    execute format('create trigger guard_t before truncate on carmesim.%I for each statement execute function carmesim.guard()', t);
  end loop;
end $$;
-- The three generations-wide facts that span rows: limits are fixed, founders exist only together.
create function carmesim.fixed() returns trigger language plpgsql as $$ begin raise exception 'PROGENY: % is fixed', tg_table_name; end $$;
create trigger fixed before insert on carmesim.generations for each row execute function carmesim.fixed();

-- ---------- helpers
create function carmesim.code() returns text language plpgsql volatile set search_path = carmesim, extensions, pg_temp as $$
declare a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := gen_random_bytes(16); r text := '';
begin for i in 0..15 loop r := r || case when i in (4, 8, 12) then '-' else '' end || substr(a, get_byte(b, i) % 32 + 1, 1); end loop; return r; end $$;

create function carmesim.err(e text) returns jsonb language sql immutable as $$ select jsonb_build_object('error', e) $$;

create function carmesim.ip() returns text language plpgsql stable set search_path = carmesim, extensions, pg_temp as $$
declare h jsonb; begin h := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb; return md5(coalesce(h ->> 'cf-connecting-ip', h ->> 'x-real-ip', h ->> 'x-forwarded-for', 'local')); exception when others then return 'local'; end $$;

-- True when this action was tried too often in the last 15 minutes. Failures are counted by the caller with miss().
create function carmesim.many(w text, n int) returns boolean language sql volatile set search_path = carmesim, pg_temp as $$ select count(*) >= n from attempts where what = w and at > now() - interval '15 minutes' $$;
create function carmesim.miss(variadic w text[]) returns void language plpgsql set search_path = carmesim, pg_temp as $$ begin delete from attempts where at < now() - interval '1 hour'; insert into attempts (what) select unnest(w); end $$;

create function carmesim.who(t text) returns carmesim.accounts language sql volatile set search_path = carmesim, extensions, pg_temp as $$
  select a.* from sessions s join accounts a on a.id = s.account where s.hash = encode(digest(coalesce(t, ''), 'sha256'), 'hex') and s.until > now() and a.state = 'active' $$;

create function carmesim.session(a uuid) returns text language plpgsql set search_path = carmesim, extensions, pg_temp as $$
declare t text := encode(gen_random_bytes(32), 'hex'); begin delete from sessions where until < now(); insert into sessions (hash, account) values (encode(digest(t, 'sha256'), 'hex'), a); update accounts set seen_at = now() where id = a; return t; end $$;

-- Complete: the founding happened and no living key remains. With 111 accounts this is always true.
create function carmesim.complete() returns boolean language sql stable set search_path = carmesim, pg_temp as $$ select exists (select 1 from founders) and not exists (select 1 from keys where state = 'available') $$;

create function carmesim.name(a carmesim.accounts) returns text language sql immutable as $$ select case when a.state = 'erased' then 'A name erased' else a.display end $$;

create function carmesim.issue(a carmesim.accounts) returns void language plpgsql set search_path = carmesim, pg_temp as $$
declare k uuid; begin for i in 1..(select keys_each from generations where gen = a.gen) loop insert into keys (code, owner, owner_gen, slot) values (code(), a.id, a.gen, i) returning id into k; insert into history (event, key_id, account, gen) values ('issued', k, a.id, a.gen); end loop; end $$;

create function carmesim.me(a carmesim.accounts) returns jsonb language sql stable set search_path = carmesim, pg_temp as $$
  select jsonb_build_object('id', a.id, 'login', a.login, 'display', a.display, 'crest', a.crest, 'admin', a.admin, 'temp', a.temp, 'gen', a.gen, 'lineage', a.lineage, 'joined', a.joined_at, 'branch', (with recursive u as (select x.parent, x.gen, x.key_id from accounts x where x.id = a.id union all select x.parent, x.gen, x.key_id from accounts x join u on x.id = u.parent) select k.slot from u join keys k on k.id = u.key_id where u.gen = 2),
    'founder', (select name(f) from accounts f where f.gen = 1 and f.lineage = a.lineage), 'parent', (select name(p) from accounts p where p.id = a.parent),
    'keys', coalesce((select jsonb_agg(jsonb_build_object('code', case when k.state = 'available' then k.code end, 'state', k.state, 'issued', k.issued_at, 'used', k.used_at, 'child', (select name(c) from accounts c where c.id = k.used_by)) order by k.slot) from keys k where k.owner = a.id), '[]')) $$;

-- ---------- the door
create function public.cr_door() returns jsonb language sql stable security definer set search_path = carmesim, pg_temp as $$ select jsonb_build_object('complete', complete()) $$;

create function public.cr_key(p_code text) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare k keys; p accounts; c text := upper(trim(p_code)); me text := 'key:' || ip();
begin
  if complete() then return err('complete'); end if; if many(me, 20) then return err('slow'); end if;
  select * into k from keys where code = c and state = 'available'; if found then select * into p from accounts where id = k.owner and state = 'active'; end if;
  if p.id is null then perform miss(me); return err('key'); end if;
  return jsonb_build_object('parent', p.display, 'crest', p.crest, 'gen', k.dest_gen, 'lineage', p.lineage, 'founder', (select name(f) from accounts f where f.gen = 1 and f.lineage = p.lineage), 'last', k.dest_gen = 13);
end $$;

-- One transaction: the key is locked, the account is born, the key is spent, the bond is written and the next key is issued. Two people with the same key meet at the lock.
create function public.cr_join(p_code text, p_login text, p_display text, p_pw text, p_crest text, p_oath boolean) returns jsonb language plpgsql security definer set search_path = carmesim, extensions, pg_temp as $$
declare k keys; p accounts; a accounts; n int; w text := 'key:' || ip(); c text;
begin
  if complete() then return err('complete'); end if; if many(w, 20) then return err('slow'); end if;
  if p_oath is not true then return err('oath'); end if;
  p_login := trim(p_login); p_display := regexp_replace(trim(coalesce(nullif(trim(p_display), ''), p_login)), '\s+', ' ', 'g');
  if p_login is null or p_login !~ '^[A-Za-z0-9_.-]{3,24}$' then return err('login'); end if; if char_length(p_display) not between 2 and 24 or p_display ~ '[[:cntrl:]<>]' then return err('display'); end if;
  if char_length(coalesce(p_pw, '')) not between 8 and 64 or octet_length(p_pw) > 72 or lower(p_pw) = lower(p_login) then return err('password'); end if;
  select * into k from keys where code = upper(trim(p_code)) for update;
  if k.id is not null and k.state = 'available' then select * into p from accounts where id = k.owner and state = 'active' for share; end if;
  if p.id is null then perform miss(w); return err('key'); end if;
  perform 1 from generations where gen = k.dest_gen for update;
  select count(*) + 1 into n from accounts where gen = k.dest_gen; if n > (select capacity from generations where gen = k.dest_gen) then return err('complete'); end if;
  if exists (select 1 from accounts where lower(login) = lower(p_login)) then return err('taken'); end if; if exists (select 1 from accounts where lower(display) = lower(p_display) and state <> 'erased') then return err('displaytaken'); end if;
  begin
    insert into accounts (login, display, pw, crest, gen, ordinal, lineage, parent, parent_gen, key_id) values (p_login, p_display, crypt(p_pw, gen_salt('bf', 10)), case when p_crest ~ '^[a-z]{1,12}$' then p_crest else 'coroa' end, k.dest_gen, n, p.lineage, p.id, p.gen, k.id) returning * into a;
    update keys set state = 'used', used_by = a.id, used_at = now() where id = k.id;
    insert into history (event, key_id, account, gen) values ('used', k.id, a.id, a.gen); perform issue(a);
  exception when unique_violation then get stacked diagnostics c = constraint_name; return err(case c when 'accounts_display' then 'displaytaken' when 'accounts_login' then 'taken' else 'key' end); end;
  return jsonb_build_object('token', session(a.id), 'me', me(a));
end $$;

create function public.cr_login(p_login text, p_pw text) returns jsonb language plpgsql security definer set search_path = carmesim, extensions, pg_temp as $$
declare a accounts; l text := 'in:' || lower(trim(coalesce(p_login, ''))); m text := l || ':' || ip(); ok boolean;
begin
  if many(m, 6) or many(l, 40) then return err('slow'); end if;
  select * into a from accounts where lower(login) = lower(trim(p_login));
  ok := crypt(left(coalesce(p_pw, ''), 72), coalesce(a.pw, '$2a$10$CwTycUXWue0Thq9StjUM0uJ8gkeYbDWkq5Vn3J8lXQf4d8p3y7n2K')) = a.pw;
  if ok is not true then perform miss(l, m); return err('login'); end if; if a.state <> 'active' then return err('suspended'); end if;
  delete from attempts where what = m; return jsonb_build_object('token', session(a.id), 'me', me(a));
end $$;

create function public.cr_logout(p_token text) returns jsonb language plpgsql security definer set search_path = carmesim, extensions, pg_temp as $$ begin delete from sessions where hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex'); return '{"ok":true}'; end $$;

create function public.cr_me(p_token text) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$ declare a accounts := who(p_token); begin if a.id is null then return err('session'); end if; return jsonb_build_object('me', me(a), 'complete', complete()); end $$;

create function public.cr_profile(p_token text, p_display text, p_crest text) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token);
begin
  if a.id is null then return err('session'); end if; p_display := regexp_replace(trim(coalesce(p_display, a.display)), '\s+', ' ', 'g'); if char_length(p_display) not between 2 and 24 or p_display ~ '[[:cntrl:]<>]' then return err('display'); end if;
  begin update accounts set display = p_display, crest = case when p_crest ~ '^[a-z]{1,12}$' then p_crest else crest end where id = a.id returning * into a; exception when unique_violation then return err('displaytaken'); end;
  return jsonb_build_object('me', me(a));
end $$;

create function public.cr_password(p_token text, p_old text, p_new text) returns jsonb language plpgsql security definer set search_path = carmesim, extensions, pg_temp as $$
declare a accounts := who(p_token); w text;
begin
  if a.id is null then return err('session'); end if; w := 'pw:' || a.id; if many(w, 6) then return err('slow'); end if;
  if crypt(left(coalesce(p_old, ''), 72), a.pw) is distinct from a.pw then perform miss(w); return err('old'); end if;
  if char_length(coalesce(p_new, '')) not between 8 and 64 or octet_length(p_new) > 72 or lower(p_new) = lower(a.login) or p_new = p_old then return err('password'); end if;
  update accounts set pw = crypt(p_new, gen_salt('bf', 10)), temp = false where id = a.id returning * into a;
  delete from sessions where account = a.id and hash <> encode(digest(p_token, 'sha256'), 'hex'); return jsonb_build_object('me', me(a));
end $$;

-- Erasing removes the person, not the place in the tree: name, login and password go, the bond stays, the seat is never reused and an unused key dies.
create function public.cr_erase(p_token text, p_pw text) returns jsonb language plpgsql security definer set search_path = carmesim, extensions, pg_temp as $$
declare a accounts := who(p_token); k uuid; w text;
begin
  if a.id is null then return err('session'); end if; w := 'pw:' || a.id; if many(w, 6) then return err('slow'); end if; if crypt(left(coalesce(p_pw, ''), 72), a.pw) is distinct from a.pw then perform miss(w); return err('old'); end if; if a.gen = 1 then return err('founder'); end if;
  for k in update keys set state = 'revoked' where owner = a.id and state = 'available' returning id loop insert into history (event, key_id, account, gen) values ('revoked', k, a.id, a.gen); end loop;
  for k in select table_id from seats where account = a.id loop perform public.cr_table_leave(p_token, k); end loop;
  update seats set account = null, name = 'A name erased' where account = a.id; delete from invites where account = a.id; delete from sessions where account = a.id;
  update accounts set state = 'erased', pw = null, login = 'x' || substr(replace(a.id::text, '-', ''), 1, 20), display = 'A name erased', crest = 'coroa', admin = false where id = a.id; return '{"ok":true}';
end $$;

-- ---------- the Book of Lineages and the administration
create function public.cr_book(p_token text) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token);
begin
  if a.id is null then return err('session'); end if;
  return jsonb_build_object('complete', complete(), 'total', (select count(*) from accounts), 'list', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', name(x), 'crest', x.crest, 'gen', x.gen, 'lineage', x.lineage, 'parent', x.parent, 'slot', (select k.slot from keys k where k.id = x.key_id), 'joined', x.joined_at, 'state', x.state,
    'key', (select case when bool_or(k.state = 'available') then 'available' when bool_or(k.state = 'used') then 'used' when count(*) > 0 then 'revoked' end from keys k where k.owner = x.id)) order by x.gen, x.ordinal), '[]') from accounts x));
end $$;

create function public.cr_admin(p_token text) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token);
begin
  if a.id is null then return err('session'); end if; if not a.admin then return err('admin'); end if;
  return jsonb_build_object('complete', complete(), 'total', (select count(*) from accounts), 'issued', (select count(*) from keys), 'used', (select count(*) from keys where state = 'used'), 'available', (select count(*) from keys where state = 'available'), 'revoked', (select count(*) from keys where state = 'revoked'),
    'gens', (select jsonb_agg(jsonb_build_object('gen', g.gen, 'n', (select count(*) from accounts x where x.gen = g.gen), 'cap', g.capacity) order by g.gen) from generations g),
    'founders', (select coalesce(jsonb_agg(jsonb_build_object('name', name(f), 'n', (select count(*) - 1 from accounts x where x.lineage = f.lineage), 'deep', (select max(x.gen) from accounts x where x.lineage = f.lineage)) order by f.lineage), '[]') from accounts f where f.gen = 1),
    'branches', (with recursive t as (select id, id as root, gen from accounts where gen = 2 union all select x.id, t.root, x.gen from accounts x join t on x.parent = t.id) select coalesce(jsonb_agg(jsonb_build_object('name', name(r), 'founder', (select name(f) from accounts f where f.id = r.parent), 'n', q.n, 'deep', q.deep) order by q.n desc, r.ordinal), '[]') from (select root, count(*) n, max(gen) deep from t group by root) q join accounts r on r.id = q.root),
    'history', (select coalesce(jsonb_agg(h), '[]') from (select h.at, h.event, h.gen, (select name(x) from accounts x where x.id = h.account) as name, (select left(k.code, 4) from keys k where k.id = h.key_id) as key from history h order by h.id desc limit 400) h),
    'audit', (select coalesce(jsonb_agg(u), '[]') from (select u.at, u.action, u.detail, (select name(x) from accounts x where x.id = u.admin) as admin, (select name(x) from accounts x where x.id = u.target) as target from audit u order by u.id desc limit 200) u));
end $$;

-- The only interventions that exist: suspend, restore, and a temporary password for someone locked out. None of them touches a key, a generation or the limit.
create function public.cr_admin_act(p_token text, p_target uuid, p_action text, p_reason text) returns jsonb language plpgsql security definer set search_path = carmesim, extensions, pg_temp as $$
declare a accounts := who(p_token); t accounts; s text;
begin
  if a.id is null then return err('session'); end if; if not a.admin then return err('admin'); end if; if char_length(trim(coalesce(p_reason, ''))) not between 3 and 200 then return err('reason'); end if;
  select * into t from accounts where id = p_target for update; if t.id is null or t.state = 'erased' or t.id = a.id then return err('target'); end if;
  if p_action = 'suspend' then update accounts set state = 'suspended' where id = t.id; delete from sessions where account = t.id; elsif p_action = 'restore' then update accounts set state = 'active' where id = t.id;
  elsif p_action = 'password' then s := lower(substr(replace(code(), '-', ''), 1, 12)); update accounts set pw = crypt(s, gen_salt('bf', 10)), temp = true where id = t.id; delete from sessions where account = t.id; else return err('action'); end if;
  insert into audit (admin, action, target, detail) values (a.id, p_action, t.id, trim(p_reason)); return jsonb_build_object('ok', true, 'password', s);
end $$;

-- The founding. Only the database owner can call it, only once, and only with three names.
create function carmesim.found(p jsonb) returns table (login text, code text) language plpgsql set search_path = carmesim, extensions, pg_temp as $$
#variable_conflict use_column
declare f jsonb; a accounts; i int := 0;
begin
  lock table founders, accounts in exclusive mode; if exists (select 1 from accounts) then raise exception 'PROGENY: the founders already exist'; end if; if jsonb_array_length(p) is distinct from 3 then raise exception 'PROGENY: there are exactly three founders'; end if;
  for f in select * from jsonb_array_elements(p) loop i := i + 1; if char_length(coalesce(f ->> 'password', '')) < 6 then raise exception 'PROGENY: founder % needs a password', i; end if; insert into lineages (id) values (i);
    insert into accounts (login, display, pw, temp, admin, gen, ordinal, lineage) values (f ->> 'login', coalesce(f ->> 'display', f ->> 'login'), crypt(f ->> 'password', gen_salt('bf', 10)), true, coalesce((f ->> 'admin')::boolean, false), 1, i, i) returning * into a;
    insert into founders (account, lineage) values (a.id, i); insert into history (event, account, gen) values ('founded', a.id, 1); perform issue(a); end loop;
  insert into audit (action, detail) values ('founding', 'Three founders and nine keys'); return query select x.login, k.code from keys k join accounts x on x.id = k.owner order by x.ordinal, k.slot;
end $$;

-- ---------- online tables
-- A match is a seed, the seats and the ordered list of decisions. The rules engine in each game rebuilds the same table from them.
create table carmesim.tables (
  id uuid primary key default gen_random_uuid(), code text not null unique, host uuid not null references carmesim.accounts (id), size smallint not null check (size between 2 and 5), lvl smallint not null check (lvl between 0 and 3), ver text not null,
  state text not null default 'open' check (state in ('open', 'playing', 'over')), seed int, first smallint, made_at timestamptz not null default now(), moved_at timestamptz not null default now(), moves int not null default 0, result jsonb
);
create table carmesim.seats (
  table_id uuid not null references carmesim.tables (id) on delete cascade, i smallint not null, account uuid references carmesim.accounts (id), name text not null, deck jsonb not null, human boolean not null default true, bot boolean not null default false, seen_at timestamptz not null default now(), primary key (table_id, i), unique (table_id, account)
);
create table carmesim.invites (table_id uuid not null references carmesim.tables (id) on delete cascade, account uuid not null references carmesim.accounts (id), by_name text not null, at timestamptz not null default now(), primary key (table_id, account));
create table carmesim.moves (table_id uuid not null references carmesim.tables (id) on delete cascade, n int not null, seat smallint not null, kind text not null check (kind in ('pick', 'op', 'away', 'back')), d jsonb not null, at timestamptz not null default now(), primary key (table_id, n));
create index seats_account on carmesim.seats (account);

create function carmesim.deck_ok(d jsonb) returns boolean language sql immutable as $$ select jsonb_typeof(d) = 'object' and jsonb_typeof(d -> 'cards') = 'object' and char_length(coalesce(d ->> 'name', '')) between 1 and 120 and pg_column_size(d) < 12000 and (select count(*) between 5 and 200 from jsonb_object_keys(case when jsonb_typeof(d -> 'cards') = 'object' then d -> 'cards' else '{}' end)) $$;

create function carmesim.view(t carmesim.tables, a uuid) returns jsonb language sql stable set search_path = carmesim, pg_temp as $$
  select jsonb_build_object('id', t.id, 'code', t.code, 'state', t.state, 'size', t.size, 'lvl', t.lvl, 'ver', t.ver, 'host', t.host = a, 'hostName', (select name(h) from accounts h where h.id = t.host), 'made', t.made_at, 'moves', t.moves, 'result', t.result,
    'seats', (select coalesce(jsonb_agg(jsonb_build_object('i', s.i, 'name', s.name, 'me', coalesce(s.account = a, false), 'human', s.human, 'bot', s.bot, 'quiet', extract(epoch from now() - s.seen_at)::int, 'deck', case when t.state = 'open' then jsonb_build_object('name', s.deck ->> 'name') else s.deck end) order by s.i), '[]') from seats s where s.table_id = t.id),
    'invited', (select coalesce(jsonb_agg(name(x)), '[]') from invites v join accounts x on x.id = v.account where v.table_id = t.id)) $$;

create function public.cr_tables(p_token text) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token);
begin
  if a.id is null then return err('session'); end if; update accounts set seen_at = now() where id = a.id; delete from tables where (state = 'open' and made_at < now() - interval '1 day') or moved_at < now() - interval '30 days';
  return jsonb_build_object('mine', (select coalesce(jsonb_agg(view(t, a.id) order by t.moved_at desc), '[]') from tables t where t.state <> 'over' and exists (select 1 from seats s where s.table_id = t.id and s.account = a.id)),
    'invites', (select coalesce(jsonb_agg(view(t, a.id) || jsonb_build_object('by', v.by_name) order by v.at desc), '[]') from invites v join tables t on t.id = v.table_id where v.account = a.id and t.state = 'open'),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.display, 'here', x.seen_at > now() - interval '1 minute') order by x.seen_at desc nulls last), '[]') from accounts x where x.state = 'active' and x.id <> a.id));
end $$;

create function public.cr_table_new(p_token text, p_size int, p_lvl int, p_deck jsonb, p_ver text) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token); t tables;
begin
  if a.id is null then return err('session'); end if; if p_size not between 2 and 5 or p_lvl not between 0 and 3 or p_ver !~ '^[0-9.]{1,12}$' then return err('table'); end if; if deck_ok(p_deck) is not true then return err('deck'); end if;
  if (select count(*) from tables where host = a.id and state <> 'over') >= 5 then return err('toomany'); end if;
  insert into tables (code, host, size, lvl, ver) values (left(replace(code(), '-', ''), 6), a.id, p_size, p_lvl, p_ver) returning * into t; insert into seats (table_id, i, account, name, deck) values (t.id, 0, a.id, a.display, p_deck); return view(t, a.id);
end $$;

create function public.cr_table_join(p_token text, p_code text, p_deck jsonb, p_ver text) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token); t tables; w text; n int;
begin
  if a.id is null then return err('session'); end if; w := 'tb:' || a.id; if many(w, 20) then return err('slow'); end if;
  select * into t from tables where code = upper(trim(p_code)) for update; if t.id is null then perform miss(w); return err('notable'); end if;
  if t.ver <> p_ver then return err('version'); end if; if deck_ok(p_deck) is not true then return err('deck'); end if;
  if exists (select 1 from seats where table_id = t.id and account = a.id) then if t.state = 'open' then update seats set deck = p_deck, name = a.display where table_id = t.id and account = a.id; end if; return view(t, a.id); end if;
  if t.state <> 'open' then return err('started'); end if; select count(*) into n from seats where table_id = t.id; if n >= t.size then return err('full'); end if;
  insert into seats (table_id, i, account, name, deck) values (t.id, (select min(g) from generate_series(0, 4) g where g not in (select i from seats where table_id = t.id)), a.id, a.display, p_deck); delete from invites where table_id = t.id and account = a.id; return view(t, a.id);
end $$;

create function public.cr_invite(p_token text, p_table uuid, p_account uuid) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token); t tables;
begin
  if a.id is null then return err('session'); end if; select * into t from tables where id = p_table and state = 'open' and exists (select 1 from seats where table_id = p_table and account = a.id); if t.id is null then return err('notable'); end if;
  if not exists (select 1 from accounts where id = p_account and state = 'active') or exists (select 1 from seats where table_id = t.id and account = p_account) then return err('target'); end if;
  insert into invites (table_id, account, by_name) values (t.id, p_account, a.display) on conflict do nothing; return view(t, a.id);
end $$;

-- Leaving an open table frees the seat (the host closes it). Leaving a match hands the seat to a bot; a match without people ends.
create function public.cr_table_leave(p_token text, p_table uuid) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token); t tables; s seats;
begin
  if a.id is null then return err('session'); end if; delete from invites where table_id = p_table and account = a.id; select * into t from tables where id = p_table for update; select * into s from seats where table_id = p_table and account = a.id; if s.table_id is null then return '{"ok":true}'; end if;
  if t.state = 'open' then if t.host = a.id then delete from tables where id = t.id; else delete from seats where table_id = t.id and account = a.id; end if;
  elsif t.state = 'playing' and not s.bot then insert into moves (table_id, n, seat, kind, d) values (t.id, t.moves, s.i, 'away', '{}'); update seats set bot = true where table_id = t.id and i = s.i; update tables set moves = moves + 1, moved_at = now(), state = case when exists (select 1 from seats where table_id = t.id and not bot and account is not null) then 'playing' else 'over' end where id = t.id; end if; return '{"ok":true}';
end $$;

-- p_bots fills the empty seats: [{name, deck}]. Seats are shuffled and the seed is drawn here, so nobody chooses either.
create function public.cr_table_start(p_token text, p_table uuid, p_bots jsonb) returns jsonb language plpgsql security definer set search_path = carmesim, extensions, pg_temp as $$
declare a accounts := who(p_token); t tables; n int; b jsonb; x int[];
begin
  if a.id is null then return err('session'); end if; select * into t from tables where id = p_table for update; if t.id is null or t.host <> a.id then return err('notable'); end if; if t.state <> 'open' then return view(t, a.id); end if;
  select count(*) into n from seats where table_id = t.id; if n < 2 then return err('alone'); end if; if jsonb_typeof(p_bots) is distinct from 'array' or jsonb_array_length(p_bots) <> t.size - n then return err('table'); end if;
  for b in select * from jsonb_array_elements(p_bots) loop if deck_ok(b -> 'deck') is not true or char_length(coalesce(b ->> 'name', '')) not between 2 and 24 or exists (select 1 from seats where table_id = t.id and lower(name) = lower(b ->> 'name')) then return err('deck'); end if;
    insert into seats (table_id, i, account, name, deck, human, bot) values (t.id, (select min(g) from generate_series(0, 4) g where g not in (select i from seats where table_id = t.id)), null, b ->> 'name', b -> 'deck', false, true); end loop;
  select array_agg(i order by gen_random_uuid()) into x from seats where table_id = t.id; update seats set i = i + 100 where table_id = t.id; update seats set i = array_position(x, i - 100) - 1, seen_at = now() where table_id = t.id;
  delete from invites where table_id = t.id; update tables set state = 'playing', seed = (('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::int & 2147483647), first = get_byte(gen_random_bytes(1), 0) % t.size, moved_at = now() where id = t.id returning * into t; return view(t, a.id);
end $$;

create function public.cr_sync(p_token text, p_table uuid, p_from int) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token); t tables;
begin
  if a.id is null then return err('session'); end if; select * into t from tables where id = p_table; if t.id is null or not exists (select 1 from seats where table_id = p_table and account = a.id) then return err('notable'); end if;
  update seats set seen_at = now() where table_id = t.id and account = a.id and seen_at < now() - interval '5 seconds';
  if p_from < 0 then return view(t, a.id) || jsonb_build_object('seed', t.seed, 'first', t.first); end if;
  return jsonb_build_object('state', t.state, 'moves', (select coalesce(jsonb_agg(jsonb_build_object('n', m.n, 's', m.seat, 'k', m.kind, 'd', m.d) order by m.n), '[]') from (select * from moves where table_id = t.id and n >= p_from order by n limit 2000) m),
    'seats', (select jsonb_agg(jsonb_build_object('i', s.i, 'bot', s.bot, 'quiet', extract(epoch from now() - s.seen_at)::int) order by s.i) from seats s where s.table_id = t.id), 'idle', extract(epoch from now() - t.moved_at)::int);
end $$;

-- A decision enters only at the exact position its author saw. The seat comes from the session, never from the request.
create function public.cr_move(p_token text, p_table uuid, p_n int, p_kind text, p_d jsonb) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token); t tables; s seats; z seats; i smallint;
begin
  if a.id is null then return err('session'); end if; select * into t from tables where id = p_table for update; select * into s from seats where table_id = p_table and account = a.id; if t.id is null or s.table_id is null then return err('notable'); end if;
  if t.state <> 'playing' then return err('over'); end if; if p_n <> t.moves then return err('behind'); end if; if t.moves >= 20000 or pg_column_size(p_d) > 400 then return err('table'); end if; i := s.i;
  if p_kind = 'back' then if not s.bot then return err('table'); end if; update seats set bot = false, seen_at = now() where table_id = t.id and seats.i = s.i;
  elsif p_kind = 'away' then -- hand over someone who vanished for a minute, or who has held the table for five
    select * into z from seats where table_id = t.id and seats.i = (p_d ->> 'i')::int; if z.i is null or z.bot or z.i = s.i or not (z.seen_at < now() - interval '60 seconds' or t.moved_at < now() - interval '5 minutes') then return err('present'); end if; update seats set bot = true where table_id = t.id and seats.i = z.i; i := z.i; p_d := '{}';
  elsif p_kind in ('pick', 'op') then if s.bot then return err('away'); end if; else return err('table'); end if;
  insert into moves (table_id, n, seat, kind, d) values (t.id, p_n, i, p_kind, p_d); update tables set moves = moves + 1, moved_at = now() where id = t.id; return jsonb_build_object('n', p_n);
end $$;

create function public.cr_finish(p_token text, p_table uuid, p_result jsonb) returns jsonb language plpgsql security definer set search_path = carmesim, pg_temp as $$
declare a accounts := who(p_token);
begin if a.id is null then return err('session'); end if; if pg_column_size(p_result) > 2000 then return err('table'); end if; update tables set state = 'over', result = p_result where id = p_table and state = 'playing' and exists (select 1 from seats where table_id = p_table and account = a.id and not bot); return '{"ok":true}'; end $$;

-- ---------- privileges: nobody touches a table; the game may call cr_* and nothing else
do $$ declare r record; begin
  for r in select c.relname from pg_class c where c.relnamespace = 'carmesim'::regnamespace and c.relkind = 'r' loop execute format('alter table carmesim.%I enable row level security', r.relname); end loop;
  for r in select p.oid::regprocedure as f, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'carmesim' or (n.nspname = 'public' and p.proname like 'cr\_%') loop
    execute format('revoke all on function %s from public, anon', r.f); if r.nspname = 'public' then execute format('grant execute on function %s to anon', r.f); end if; end loop;
end $$;
revoke all on all tables in schema carmesim from public, anon;
commit;
