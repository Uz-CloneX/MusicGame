-- Supabase performance advisor fixes (no behaviour change).
-- 1) auth_rls_initplan: evaluate auth.uid() once per statement, not per row.
drop policy if exists topics_ins on public.topics;
create policy topics_ins on public.topics for insert to authenticated
  with check (public.is_teacher() and created_by = (select auth.uid()));

-- 2) unindexed_foreign_keys: avoid full scans when a referenced profile is deleted.
create index if not exists profiles_reviewed_by_idx on public.profiles (reviewed_by);
create index if not exists assessments_assessed_by_idx on public.assessments (assessed_by);
create index if not exists topics_created_by_idx on public.topics (created_by);
