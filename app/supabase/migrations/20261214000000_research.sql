-- =====================================================================
-- Tadqiqot (pilot sinov) uchun:
--  * guruhning tadqiqotdagi oʻrni: tajriba (exp) yoki nazorat (ctrl) guruhi;
--  * bosqichli diagnostika: aniqlovchi (pre), oraliq (mid), nazorat (post) bosqichlari
--    boʻyicha M1–M5 mezonlari (1 — boshlangʻich, 2 — oʻrta, 3 — yuqori);
--  * RLS siyosatlarida auth.uid() ni har qator uchun emas, soʻrovda bir marta hisoblash
--    (Supabase advisor: auth_rls_initplan).
-- =====================================================================

-- ---------- guruh: tajriba / nazorat ----------
alter table public.groups add column cohort text check (cohort in ('exp', 'ctrl'));
grant update (name, cohort) on public.groups to authenticated;

-- ---------- diagnostika natijalari ----------
create or replace function public.valid_scores(s jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(s) = 'object' and not exists (
    select 1 from jsonb_each(s) e
    where e.key not in ('c1', 'c2', 'c3', 'c4', 'c5') or e.value::text not in ('1', '2', '3')
  )
$$;

create table public.assessments (
  student_id uuid not null references public.students (id) on delete cascade,
  phase text not null check (phase in ('pre', 'mid', 'post')),
  scores jsonb not null default '{}'::jsonb check (public.valid_scores(scores)),
  note text not null default '' check (char_length(note) <= 2000),
  assessed_by uuid references public.profiles (id) on delete set null,
  at timestamptz not null default now(),
  primary key (student_id, phase)
);

-- kim va qachon baholaganini mijoz emas, baza yozadi
create or replace function public.assessments_stamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.assessed_by := auth.uid();
  new.at := now();
  return new;
end;
$$;
create trigger assessments_stamp before insert or update on public.assessments
  for each row execute function public.assessments_stamp();

alter table public.assessments enable row level security;
revoke all on public.assessments from anon, authenticated;
grant select, insert, delete on public.assessments to authenticated;
grant update (scores, note) on public.assessments to authenticated;
-- faqat bolaning pedagogi va administrator (ota-ona va bola sessiyasi koʻrmaydi)
create policy assessments_select on public.assessments for select to authenticated
  using (public.can_manage_student(student_id));
create policy assessments_insert on public.assessments for insert to authenticated
  with check (public.can_manage_student(student_id));
create policy assessments_update on public.assessments for update to authenticated
  using (public.can_manage_student(student_id)) with check (public.can_manage_student(student_id));
create policy assessments_delete on public.assessments for delete to authenticated
  using (public.can_manage_student(student_id));

revoke execute on function public.valid_scores(jsonb), public.assessments_stamp() from public, anon, authenticated;
grant execute on function public.valid_scores(jsonb) to authenticated;

-- ---------- RLS: auth.uid() va rol tekshiruvi soʻrovda bir marta ----------
alter policy profiles_select on public.profiles
  using (id = (select auth.uid()) or (select public.is_admin())
    or exists (
      select 1 from public.student_parents sp
      where sp.parent_id = profiles.id and public.can_manage_student(sp.student_id)));
alter policy profiles_update_self on public.profiles
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter policy groups_select on public.groups
  using ((teacher_id = (select auth.uid()) and (select public.is_teacher())) or (select public.is_admin()));
alter policy groups_insert on public.groups
  with check (teacher_id = (select auth.uid()) and (select public.is_teacher()));
alter policy groups_update on public.groups
  using ((teacher_id = (select auth.uid()) and (select public.is_teacher())) or (select public.is_admin()))
  with check ((teacher_id = (select auth.uid()) and (select public.is_teacher())) or (select public.is_admin()));
alter policy groups_delete on public.groups
  using ((teacher_id = (select auth.uid()) and (select public.is_teacher())) or (select public.is_admin()));

alter policy students_select on public.students
  using (public.owns_group(group_id) or exists (
    select 1 from public.student_parents sp
    where sp.student_id = students.id and sp.parent_id = (select auth.uid())
      and (select public.current_role_active()) = 'parent'));

alter policy sp_select on public.student_parents
  using (parent_id = (select auth.uid()) or public.can_manage_student(student_id));
alter policy sp_delete on public.student_parents
  using (parent_id = (select auth.uid()) or public.can_manage_student(student_id));
