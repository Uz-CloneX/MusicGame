-- «Oʻrganish» boʻlimi: pedagog mavzular tuzadi, ularga fayl (rasm, PDF, audio, video), nota,
-- qiziqarli maʼlumot va AI izohlarini biriktiradi. Bolalar faol mavzularni oʻyinda koʻradi.
-- Fayllar Supabase Storage «learn» savatida: <mavzu id>/<uuid>.<kengaytma> (ochiq oʻqish).
-- Mahalliy serverda storage sxemasi yoʻq — fayllarni server/gateway.mjs saqlaydi va huquqni
-- learn_can_edit() orqali tekshiradi.

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  summary text not null default '' check (char_length(summary) <= 600),
  body text not null default '' check (char_length(body) <= 8000),
  hero text not null default 'aziza' check (hero ~ '^[a-z]{2,20}$'),
  icon text not null default 'nota' check (icon ~ '^[a-z]{2,20}$'),
  color text not null default '#3aa0e0' check (color ~ '^#[0-9a-fA-F]{6}$'),
  ord int not null default 0,
  active boolean not null default false,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.topic_items (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  kind text not null check (kind in ('image', 'pdf', 'audio', 'video', 'notes', 'fact')),
  title text not null default '' check (char_length(title) <= 160),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 8000),
  ai_note text not null default '' check (char_length(ai_note) <= 2000),
  ord int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists topic_items_topic on public.topic_items (topic_id, ord);

-- Mavzuni (va uning fayllarini) kim oʻzgartira oladi: administrator yoki mavzuni tuzgan faol pedagog.
-- Matn qabul qiladi: storage siyosatlarida papka nomi (matn) bilan chaqiriladi, notoʻgʻri qiymatda xato bermaydi.
create or replace function public.learn_can_edit(topic text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or (public.is_teacher() and exists (
    select 1 from public.topics t where t.id::text = topic and t.created_by = auth.uid()
  ))
$$;
revoke all on function public.learn_can_edit(text) from public, anon;
grant execute on function public.learn_can_edit(text) to authenticated;

alter table public.topics enable row level security;
alter table public.topic_items enable row level security;

grant select on public.topics, public.topic_items to anon, authenticated;
grant insert, delete on public.topics, public.topic_items to authenticated;
grant update (title, summary, body, hero, icon, color, ord, active, updated_at) on public.topics to authenticated;
grant update (title, data, ai_note, ord) on public.topic_items to authenticated;

-- anon roliga rol funksiyalari (is_teacher) ochiq emas, shuning uchun oʻqish siyosati ikkiga boʻlingan
drop policy if exists topics_read on public.topics;
drop policy if exists topics_read_anon on public.topics;
drop policy if exists topics_ins on public.topics;
drop policy if exists topics_upd on public.topics;
drop policy if exists topics_del on public.topics;
create policy topics_read_anon on public.topics for select to anon using (active);
create policy topics_read on public.topics for select to authenticated using (active or public.is_teacher());
create policy topics_ins on public.topics for insert to authenticated with check (public.is_teacher() and created_by = auth.uid());
create policy topics_upd on public.topics for update to authenticated using (public.learn_can_edit(id::text)) with check (public.learn_can_edit(id::text));
create policy topics_del on public.topics for delete to authenticated using (public.learn_can_edit(id::text));

drop policy if exists titems_read on public.topic_items;
drop policy if exists titems_read_anon on public.topic_items;
drop policy if exists titems_ins on public.topic_items;
drop policy if exists titems_upd on public.topic_items;
drop policy if exists titems_del on public.topic_items;
create policy titems_read_anon on public.topic_items for select to anon
  using (exists (select 1 from public.topics t where t.id = topic_id and t.active));
create policy titems_read on public.topic_items for select to authenticated
  using (exists (select 1 from public.topics t where t.id = topic_id and (t.active or public.is_teacher())));
create policy titems_ins on public.topic_items for insert to authenticated with check (public.learn_can_edit(topic_id::text));
create policy titems_upd on public.topic_items for update to authenticated using (public.learn_can_edit(topic_id::text)) with check (public.learn_can_edit(topic_id::text));
create policy titems_del on public.topic_items for delete to authenticated using (public.learn_can_edit(topic_id::text));

-- Fayllar ombori (faqat Supabase bulutida; mahalliy serverda storage sxemasi yoʻq)
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('learn', 'learn', true, 20971520, array[
      'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf',
      'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/webm',
      'video/mp4', 'video/webm'])
    on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

    execute 'drop policy if exists learn_obj_read on storage.objects';
    execute 'drop policy if exists learn_obj_ins on storage.objects';
    execute 'drop policy if exists learn_obj_del on storage.objects';
    execute $p$create policy learn_obj_read on storage.objects for select to authenticated
      using (bucket_id = 'learn' and public.learn_can_edit((storage.foldername(name))[1]))$p$;
    execute $p$create policy learn_obj_ins on storage.objects for insert to authenticated
      with check (bucket_id = 'learn' and public.learn_can_edit((storage.foldername(name))[1]))$p$;
    execute $p$create policy learn_obj_del on storage.objects for delete to authenticated
      using (bucket_id = 'learn' and public.learn_can_edit((storage.foldername(name))[1]))$p$;
  end if;
end $$;
