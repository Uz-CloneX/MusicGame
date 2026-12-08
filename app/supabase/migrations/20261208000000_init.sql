-- =====================================================================
-- Musiqiy ertaklar olamiga sayohat — maʼlumotlar bazasi sxemasi
-- Rollar: admin, teacher (pedagog, admin tasdiqlaydi), parent (ota-ona).
-- Bolalar hisob ochmaydi: anonim sessiya + guruh kodi + rasmli PIN.
-- Barcha jadvallarda RLS yoqilgan; maxfiy amallar faqat RPC orqali.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- turlar ----------
create type public.user_role as enum ('admin', 'teacher', 'parent');
create type public.user_status as enum ('pending', 'active', 'blocked');

-- ---------- yordamchi: oʻqilishi oson tasodifiy kod ----------
create or replace function public.gen_code(len int)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(len);
  out text := '';
begin
  for i in 0 .. len - 1 loop
    out := out || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
  end loop;
  return out;
end;
$$;

-- ---------- profillar ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  status public.user_status not null default 'pending',
  full_name text not null check (char_length(full_name) between 2 and 120),
  organization text check (organization is null or char_length(organization) <= 160),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null
);

-- ---------- guruhlar ----------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  join_code text not null unique default public.gen_code(6),
  created_at timestamptz not null default now()
);
create index groups_teacher_idx on public.groups (teacher_id);

-- ---------- bolalar ----------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  avatar text not null default 'nota' check (char_length(avatar) <= 20),
  pin_hash text,
  has_pin boolean generated always as (pin_hash is not null) stored,
  parent_code text not null unique default public.gen_code(8),
  assess jsonb not null default '{}'::jsonb check (jsonb_typeof(assess) = 'object'),
  note text not null default '' check (char_length(note) <= 4000),
  assessed_at timestamptz,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);
create index students_group_idx on public.students (group_id);

-- ---------- ota-ona ↔ bola ----------
create table public.student_parents (
  student_id uuid not null references public.students (id) on delete cascade,
  parent_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, parent_id)
);
create index student_parents_parent_idx on public.student_parents (parent_id);

-- ---------- bola sessiyalari (anonim auth foydalanuvchisi → bola) ----------
create table public.child_sessions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours'
);
create index child_sessions_student_idx on public.child_sessions (student_id);

-- ---------- bekatlar (umumiy kontent, admin boshqaradi) ----------
create table public.stations (
  id text primary key check (id ~ '^[a-z0-9_-]{1,40}$'),
  ord int not null default 0,
  title text not null check (char_length(title) between 1 and 80),
  hero text not null default 'aziza',
  icon text not null default 'nota',
  color text not null default '#e94f8a' check (color ~ '^#[0-9a-fA-F]{6}$'),
  active boolean not null default true,
  speech jsonb not null default '[]'::jsonb check (jsonb_typeof(speech) = 'array'),
  tasks jsonb not null default '[]'::jsonb check (jsonb_typeof(tasks) = 'array'),
  updated_at timestamptz not null default now()
);

-- ---------- sozlamalar (bitta qator) ----------
create table public.settings (
  id int primary key default 1 check (id = 1),
  lock boolean not null default false,
  welcome text not null default 'Salom, bolajonlar! Men Azizaman. Bugun ertaklar olami boʻylab musiqiy sayohatga chiqamiz!'
    check (char_length(welcome) <= 500),
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

-- ---------- natijalar ----------
create table public.results (
  student_id uuid not null references public.students (id) on delete cascade,
  station_id text not null references public.stations (id) on delete cascade,
  score int not null check (score between 0 and 100),
  best int not null check (best between 0 and 100),
  tries int not null default 1 check (tries >= 1),
  ts jsonb not null default '[]'::jsonb,
  hist jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (student_id, station_id)
);
create index results_station_idx on public.results (station_id);

-- ---------- AI soʻrovlari hisobi (kunlik limit) ----------
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);

-- ---------- kod terish urinishlari (brute-force himoyasi) ----------
create table public.code_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  window_start timestamptz not null default now(),
  misses int not null default 0,
  primary key (user_id, kind)
);

-- =====================================================================
-- Rol yordamchilari (RLS siyosatlarida ishlatiladi)
-- =====================================================================
create or replace function public.current_role_active()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p
  where p.id = auth.uid() and p.status = 'active'
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_role_active() = 'admin', false)
$$;

create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_role_active() in ('teacher', 'admin'), false)
$$;

-- joriy anonim sessiyaning bolasi (muddati oʻtmagan boʻlsa)
create or replace function public.session_student()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select cs.student_id from public.child_sessions cs
  where cs.user_id = auth.uid() and cs.expires_at > now()
$$;

-- pedagog shu guruh egasimi (yoki admin)
create or replace function public.owns_group(gid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.groups g
    where g.id = gid and g.teacher_id = auth.uid() and public.is_teacher()
  )
$$;

-- shu bolaga kim kira oladi: egasi pedagog, admin, bogʻlangan ota-ona, bolaning oʻz sessiyasi
create or replace function public.can_see_student(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.is_admin()
    or exists (
      select 1 from public.students s join public.groups g on g.id = s.group_id
      where s.id = sid and g.teacher_id = auth.uid() and public.is_teacher()
    )
    or exists (
      select 1 from public.student_parents sp
      where sp.student_id = sid and sp.parent_id = auth.uid()
        and public.current_role_active() = 'parent'
    )
    or public.session_student() = sid
$$;

create or replace function public.can_manage_student(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.id = sid and public.owns_group(s.group_id)
  )
$$;

-- =====================================================================
-- Yangi foydalanuvchi → profil (admin rolini metadata orqali olib boʻlmaydi)
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  r public.user_role;
  nm text;
begin
  if coalesce(new.is_anonymous, false) then
    return new; -- bola sessiyasi: profil yaratilmaydi
  end if;
  r := case when meta ->> 'role' = 'parent' then 'parent'::public.user_role else 'teacher'::public.user_role end;
  nm := left(coalesce(nullif(btrim(meta ->> 'full_name'), ''), split_part(coalesce(new.email, 'foydalanuvchi'), '@', 1)), 120);
  if char_length(nm) < 2 then nm := nm || '_'; end if;
  insert into public.profiles (id, role, status, full_name, organization)
  values (
    new.id, r,
    case when r = 'parent' then 'active'::public.user_status else 'pending'::public.user_status end,
    nm,
    nullif(left(btrim(coalesce(meta ->> 'organization', '')), 160), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.students enable row level security;
alter table public.student_parents enable row level security;
alter table public.child_sessions enable row level security;
alter table public.stations enable row level security;
alter table public.settings enable row level security;
alter table public.results enable row level security;
alter table public.ai_usage enable row level security;
alter table public.code_attempts enable row level security;

-- Supabase standart huquqlarini toraytiramiz: kerakli ustun va amallarga alohida ruxsat
revoke all on all tables in schema public from anon, authenticated;

-- profiles
grant select on public.profiles to authenticated;
grant update (full_name, organization) on public.profiles to authenticated;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin()
    or exists ( -- pedagog oʻz bolalarining ota-onalarini koʻradi
      select 1 from public.student_parents sp
      where sp.parent_id = profiles.id and public.can_manage_student(sp.student_id)));
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- groups
grant select, insert, delete on public.groups to authenticated;
grant update (name) on public.groups to authenticated;
-- Siyosatlar qatorning oʻz ustunlarini tekshiradi: INSERT ... RETURNING paytida yangi qator
-- hali boshqa soʻrovga koʻrinmaydi, shuning uchun owns_group(id) bu yerda ishlamaydi.
create policy groups_select on public.groups for select to authenticated
  using ((teacher_id = auth.uid() and public.is_teacher()) or public.is_admin());
create policy groups_insert on public.groups for insert to authenticated
  with check (teacher_id = auth.uid() and public.is_teacher());
create policy groups_update on public.groups for update to authenticated
  using ((teacher_id = auth.uid() and public.is_teacher()) or public.is_admin())
  with check ((teacher_id = auth.uid() and public.is_teacher()) or public.is_admin());
create policy groups_delete on public.groups for delete to authenticated
  using ((teacher_id = auth.uid() and public.is_teacher()) or public.is_admin());

-- students: pin_hash, parent_code, urinishlar — hech kimga toʻgʻridan-toʻgʻri koʻrinmaydi
grant select (id, group_id, name, avatar, has_pin, assess, note, assessed_at, created_at) on public.students to authenticated;
grant insert (group_id, name, avatar) on public.students to authenticated;
grant update (group_id, name, avatar, assess, note, assessed_at) on public.students to authenticated;
grant delete on public.students to authenticated;
-- bola sessiyasi oʻz yozuvini (pedagog izohi, baholar) oʻqimaydi: unga faqat natijalar kerak
create policy students_select on public.students for select to authenticated
  using (public.owns_group(group_id) or exists (
    select 1 from public.student_parents sp
    where sp.student_id = students.id and sp.parent_id = auth.uid()
      and public.current_role_active() = 'parent'));
create policy students_insert on public.students for insert to authenticated
  with check (public.owns_group(group_id));
create policy students_update on public.students for update to authenticated
  using (public.owns_group(group_id)) with check (public.owns_group(group_id));
create policy students_delete on public.students for delete to authenticated
  using (public.owns_group(group_id));

-- student_parents
grant select, delete on public.student_parents to authenticated;
create policy sp_select on public.student_parents for select to authenticated
  using (parent_id = auth.uid() or public.can_manage_student(student_id));
create policy sp_delete on public.student_parents for delete to authenticated
  using (parent_id = auth.uid() or public.can_manage_student(student_id));

-- stations, settings: hamma oʻqiydi (mehmon rejimi ham), faqat admin yozadi
grant select on public.stations, public.settings to anon, authenticated;
grant insert, update, delete on public.stations to authenticated;
grant update (lock, welcome, updated_at) on public.settings to authenticated;
create policy stations_read on public.stations for select to anon, authenticated using (true);
create policy stations_admin_ins on public.stations for insert to authenticated with check (public.is_admin());
create policy stations_admin_upd on public.stations for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy stations_admin_del on public.stations for delete to authenticated using (public.is_admin());
create policy settings_read on public.settings for select to anon, authenticated using (true);
create policy settings_admin_upd on public.settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- results: oʻqish siyosat boʻyicha, yozish faqat submit_result() orqali
grant select on public.results to authenticated;
grant delete on public.results to authenticated;
create policy results_select on public.results for select to authenticated
  using (public.can_see_student(student_id));
create policy results_delete on public.results for delete to authenticated
  using (public.can_manage_student(student_id));

-- child_sessions, ai_usage, code_attempts: toʻgʻridan-toʻgʻri kirish yoʻq (faqat RPC)

-- =====================================================================
-- RPC: urinishlar limiti
-- =====================================================================
create or replace function public._attempt_blocked(k text, max_misses int, win interval)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare a public.code_attempts;
begin
  select * into a from public.code_attempts where user_id = auth.uid() and kind = k;
  if not found then return false; end if;
  if a.window_start < now() - win then
    delete from public.code_attempts where user_id = auth.uid() and kind = k;
    return false;
  end if;
  return a.misses >= max_misses;
end;
$$;

create or replace function public._attempt_miss(k text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.code_attempts (user_id, kind, misses) values (auth.uid(), k, 1)
  on conflict (user_id, kind) do update set misses = public.code_attempts.misses + 1;
$$;

-- =====================================================================
-- RPC: bolalar kirishi
-- =====================================================================
-- Guruh kodi boʻyicha bolalar roʻyxati (ism va rasm) — kirish ekrani uchun
create or replace function public.group_roster(code text)
returns table (id uuid, name text, avatar text, has_pin boolean, group_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'auth_required' using errcode = '28000'; end if;
  if public._attempt_blocked('group_code', 20, interval '1 hour') then
    raise exception 'too_many_attempts' using errcode = 'P0001';
  end if;
  select * into g from public.groups where join_code = upper(btrim(code));
  if not found then
    perform public._attempt_miss('group_code');
    return;
  end if;
  return query
    select s.id, s.name, s.avatar, s.pin_hash is not null, g.name
    from public.students s where s.group_id = g.id order by s.name;
end;
$$;

-- Bolani sessiyaga bogʻlash. Xatoda exception emas, holat qaytariladi
-- (aks holda urinishlar hisobi tranzaksiya bilan birga bekor boʻlardi).
create or replace function public.child_login(code text, student uuid, pin text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.students;
  left_tries int;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'auth_required'); end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is not true then
    return jsonb_build_object('ok', false, 'error', 'anonymous_only');
  end if;
  select st.* into s from public.students st join public.groups g on g.id = st.group_id
  where st.id = student and g.join_code = upper(btrim(code));
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked', 'until', s.locked_until);
  end if;
  if s.pin_hash is not null then
    if pin is null or extensions.crypt(pin, s.pin_hash) <> s.pin_hash then
      update public.students set
        failed_attempts = case when failed_attempts + 1 >= 5 then 0 else failed_attempts + 1 end,
        locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end
      where id = s.id;
      left_tries := greatest(0, 4 - s.failed_attempts);
      return jsonb_build_object('ok', false, 'error', case when left_tries = 0 then 'locked' else 'wrong_pin' end, 'left', left_tries);
    end if;
  end if;
  update public.students set failed_attempts = 0, locked_until = null where id = s.id;
  insert into public.child_sessions (user_id, student_id, expires_at)
  values (auth.uid(), s.id, now() + interval '12 hours')
  on conflict (user_id) do update set student_id = excluded.student_id, created_at = now(), expires_at = excluded.expires_at;
  return jsonb_build_object('ok', true, 'student', jsonb_build_object('id', s.id, 'name', s.name, 'avatar', s.avatar));
end;
$$;

create or replace function public.child_logout()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.child_sessions where user_id = auth.uid();
$$;

-- =====================================================================
-- RPC: natijani saqlash (bola sessiyasi yoki shu bolaning pedagogi)
-- =====================================================================
create or replace function public.submit_result(station text, score int, task_scores jsonb default '[]'::jsonb)
returns public.results
language plpgsql
security definer
set search_path = ''
as $$
declare
  sid uuid;
  res public.results;
  clean_ts jsonb;
begin
  sid := public.session_student();
  if sid is null then raise exception 'no_child_session' using errcode = '42501'; end if;
  if score is null or score < 0 or score > 100 then raise exception 'bad_score' using errcode = '22023'; end if;
  if not exists (select 1 from public.stations where id = station) then raise exception 'bad_station' using errcode = '22023'; end if;
  if jsonb_typeof(task_scores) <> 'array' or jsonb_array_length(task_scores) > 50 then
    raise exception 'bad_task_scores' using errcode = '22023';
  end if;
  select coalesce(jsonb_agg(round(least(1, greatest(0, (v #>> '{}')::numeric)), 2)), '[]'::jsonb)
    into clean_ts from jsonb_array_elements(task_scores) v
    where jsonb_typeof(v) = 'number';
  insert into public.results as r (student_id, station_id, score, best, tries, ts, hist, updated_at)
  values (sid, station, score, score, 1, clean_ts,
          jsonb_build_array(jsonb_build_object('at', floor(extract(epoch from now()) * 1000), 'score', score)), now())
  on conflict (student_id, station_id) do update set
    score = excluded.score,
    best = greatest(r.best, excluded.score),
    tries = r.tries + 1,
    ts = excluded.ts,
    hist = (select coalesce(jsonb_agg(e order by n), '[]'::jsonb) from (
              select e, n from jsonb_array_elements(r.hist || excluded.hist) with ordinality as t(e, n)
              order by n desc limit 20) x),
    updated_at = now()
  returning * into res;
  return res;
end;
$$;

-- Pedagog (oʻz guruhidagi bola) yoki ota-ona (bogʻlangan farzandi) shu bola nomidan oʻyin oʻtkazadi:
-- kattaning sessiyasi vaqtincha bolaga bogʻlanadi
create or replace function public.play_as(student uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare s public.students;
begin
  if not (public.can_manage_student(student) or exists (
      select 1 from public.student_parents sp
      where sp.student_id = student and sp.parent_id = auth.uid()
        and public.current_role_active() = 'parent')) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  select * into s from public.students where id = student;
  insert into public.child_sessions (user_id, student_id, expires_at)
  values (auth.uid(), student, now() + interval '12 hours')
  on conflict (user_id) do update set student_id = excluded.student_id, created_at = now(), expires_at = excluded.expires_at;
  return jsonb_build_object('ok', true, 'student', jsonb_build_object('id', s.id, 'name', s.name, 'avatar', s.avatar));
end;
$$;

-- =====================================================================
-- RPC: pedagog amallari
-- =====================================================================
create or replace function public.set_student_pin(student uuid, pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_student(student) then raise exception 'forbidden' using errcode = '42501'; end if;
  if pin is not null and pin !~ '^[0-5]{4}$' then raise exception 'bad_pin' using errcode = '22023'; end if;
  update public.students
  set pin_hash = case when pin is null then null else extensions.crypt(pin, extensions.gen_salt('bf', 8)) end,
      failed_attempts = 0, locked_until = null
  where id = student;
end;
$$;

create or replace function public.student_parent_code(student uuid, regenerate boolean default false)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare c text;
begin
  if not public.can_manage_student(student) then raise exception 'forbidden' using errcode = '42501'; end if;
  if regenerate then
    update public.students set parent_code = public.gen_code(8) where id = student returning parent_code into c;
  else
    select parent_code into c from public.students where id = student;
  end if;
  return c;
end;
$$;

create or replace function public.regenerate_join_code(grp uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare c text;
begin
  if not public.owns_group(grp) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.groups set join_code = public.gen_code(6) where id = grp returning join_code into c;
  delete from public.child_sessions cs using public.students s
  where cs.student_id = s.id and s.group_id = grp; -- eski kod bilan kirganlar chiqariladi
  return c;
end;
$$;

-- =====================================================================
-- RPC: ota-ona farzandini kod orqali bogʻlaydi
-- =====================================================================
create or replace function public.link_parent(code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare s public.students;
begin
  if public.current_role_active() is distinct from 'parent' then
    return jsonb_build_object('ok', false, 'error', 'parents_only');
  end if;
  if public._attempt_blocked('parent_code', 10, interval '1 hour') then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts');
  end if;
  select * into s from public.students where parent_code = upper(btrim(code));
  if not found then
    perform public._attempt_miss('parent_code');
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  insert into public.student_parents (student_id, parent_id) values (s.id, auth.uid())
  on conflict do nothing;
  return jsonb_build_object('ok', true, 'student', jsonb_build_object('id', s.id, 'name', s.name));
end;
$$;

-- =====================================================================
-- RPC: admin
-- =====================================================================
create or replace function public.admin_list_users()
returns table (id uuid, email text, role public.user_role, status public.user_status,
               full_name text, organization text, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select p.id, u.email::text, p.role, p.status, p.full_name, p.organization, p.created_at, u.last_sign_in_at
    from public.profiles p join auth.users u on u.id = p.id
    order by (p.status = 'pending') desc, p.created_at desc;
end;
$$;

create or replace function public.admin_set_user(target uuid, new_status public.user_status default null, new_role public.user_role default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if target = auth.uid() and (new_status is distinct from null and new_status <> 'active' or new_role is distinct from null and new_role <> 'admin') then
    raise exception 'cannot_demote_self' using errcode = '22023';
  end if;
  update public.profiles set
    status = coalesce(new_status, status),
    role = coalesce(new_role, role),
    reviewed_at = now(),
    reviewed_by = auth.uid()
  where id = target;
end;
$$;

-- Birinchi adminni tayinlash: faqat SQL Editor (postgres) yoki service_role dan
create or replace function public.bootstrap_admin(user_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(btrim(user_email));
  if uid is null then raise exception 'user_not_found'; end if;
  update public.profiles set role = 'admin', status = 'active', reviewed_at = now() where id = uid;
end;
$$;

-- =====================================================================
-- RPC: AI soʻrovlari limiti (Edge Function chaqiradi, foydalanuvchi JWT bilan)
-- =====================================================================
create or replace function public.ai_consume()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.user_role := public.current_role_active();
  sid uuid := public.session_student();
  lim int;
  used int;
begin
  if r in ('teacher', 'admin') then lim := 200;
  elsif sid is not null then lim := 40;
  else return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  insert into public.ai_usage (user_id, day, count) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
  returning count into used;
  if used > lim then return jsonb_build_object('ok', false, 'error', 'daily_limit', 'limit', lim); end if;
  return jsonb_build_object('ok', true, 'role', coalesce(r::text, 'child'), 'student', sid, 'used', used, 'limit', lim);
end;
$$;

-- =====================================================================
-- Funksiya huquqlari
-- =====================================================================
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.current_role_active(), public.is_admin(), public.is_teacher(), public.session_student(),
  public.owns_group(uuid), public.can_see_student(uuid), public.can_manage_student(uuid),
  public.group_roster(text), public.child_login(text, uuid, text), public.child_logout(),
  public.submit_result(text, int, jsonb), public.play_as(uuid),
  public.set_student_pin(uuid, text), public.student_parent_code(uuid, boolean), public.regenerate_join_code(uuid),
  public.link_parent(text), public.admin_list_users(), public.admin_set_user(uuid, public.user_status, public.user_role),
  public.ai_consume()
to authenticated;
-- gen_code jadval standart qiymatlarida ishlatiladi
grant execute on function public.gen_code(int) to authenticated;
-- bootstrap_admin, handle_new_user, _attempt_*: hech kimga berilmaydi (faqat postgres / service_role)
