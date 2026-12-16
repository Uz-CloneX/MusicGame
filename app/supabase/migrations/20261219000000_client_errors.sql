-- Xatolar jurnali: bolalar va pedagoglar qurilmalarida yuz bergan dasturiy xatolar (pilot davomida tuzatish uchun).
-- Shaxsiy maʼlumot yozilmaydi: faqat sahifa, xato matni, stek, ilova versiyasi va brauzer turi.
-- Bir xil xato bitta qatorga yigʻiladi (n — necha marta). Jadval 500 qatordan oshmaydi.
-- Yozish faqat log_client_error() orqali (mehmon ham), oʻqish va tozalash — faqat administrator.
create table if not exists public.client_errors (
  id bigint generated always as identity primary key,
  sig text not null unique,
  page text not null,
  message text not null,
  stack text,
  ver text,
  ua text,
  n int not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
create index if not exists client_errors_last on public.client_errors (last_at desc);

alter table public.client_errors enable row level security;
revoke all on public.client_errors from anon, authenticated;
grant select, delete on public.client_errors to authenticated;
drop policy if exists client_errors_admin_read on public.client_errors;
create policy client_errors_admin_read on public.client_errors for select to authenticated using (public.is_admin());
drop policy if exists client_errors_admin_del on public.client_errors;
create policy client_errors_admin_del on public.client_errors for delete to authenticated using (public.is_admin());

create or replace function public.log_client_error(page text, message text, stack text default null, ver text default null, ua text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  p text := left(coalesce(page, ''), 40);
  m text := left(coalesce(message, ''), 300);
begin
  if m = '' then return; end if;
  insert into public.client_errors as c (sig, page, message, stack, ver, ua)
  values (md5(p || '|' || m), p, m, left(stack, 2000), left(ver, 60), left(ua, 200))
  on conflict (sig) do update
    set n = least(c.n + 1, 1000000), last_at = now(),
        stack = coalesce(excluded.stack, c.stack), ver = coalesce(excluded.ver, c.ver), ua = coalesce(excluded.ua, c.ua);
  -- hajm cheklovi: eng eski yozuvlar oʻchadi
  delete from public.client_errors where id in (
    select id from public.client_errors order by last_at desc offset 500
  );
end;
$$;
revoke all on function public.log_client_error(text, text, text, text, text) from public;
grant execute on function public.log_client_error(text, text, text, text, text) to anon, authenticated;
