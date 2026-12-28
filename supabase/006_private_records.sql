-- =========================================================
-- 멀티 캘린더 · 추가 SQL 006: 나만 보는 기록 (개인 목표, 나의 한 문장, 1년 뒤 하루)
-- 005 까지 실행한 프로젝트에서 이 파일만 실행하면 됩니다.
-- SQL Editor → New query → 전체 붙여넣기 → Run. 여러 번 실행해도 안전하며 기존 기록은 지워지지 않습니다.
--
-- · 앱에서는 로그인한 본인만 읽고 쓸 수 있음 (가족, 앱 관리자도 볼 수 없음)
-- · 단, 이 Supabase 프로젝트의 대시보드에 들어갈 수 있는 사람은 표를 직접 열어 볼 수 있음
-- =========================================================

create table if not exists public.private_records (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  key        text not null,
  data       jsonb,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (profile_id, key)
);
alter table public.private_records enable row level security;
revoke all on public.private_records from public, anon, authenticated;   -- 아래 함수로만 읽고 씀

-- 내 기록 모두 읽기 (지운 표시 포함: 다른 기기에서도 지워지도록)
create or replace function public.get_private() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('key', r.key, 'data', r.data, 'deleted', r.deleted)), '[]'::jsonb)
  from public.private_records r
  join public.device_links d on d.profile_id = r.profile_id
  where d.user_id = auth.uid();
$$;

-- 내 기록 저장: p_rows = [{"key":"goal:...", "data":{...}, "deleted":false}, ...]
create or replace function public.put_private(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare pid uuid; r jsonb; n int := 0;
begin
  select profile_id into pid from public.device_links where user_id = auth.uid();
  if pid is null then return jsonb_build_object('error', 'not_signed_in'); end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then
    return jsonb_build_object('error', 'bad_rows');
  end if;
  for r in select value from jsonb_array_elements(p_rows) loop
    if coalesce(r->>'key', '') !~ '^(say|img|goal:[A-Za-z0-9_-]{1,80})$' or octet_length(r::text) > 200000 then
      return jsonb_build_object('error', 'bad_row', 'key', r->>'key');
    end if;
  end loop;
  for r in select value from jsonb_array_elements(p_rows) loop
    insert into public.private_records as t (profile_id, key, data, deleted, updated_at)
    values (pid, r->>'key',
            case when coalesce((r->>'deleted')::boolean, false) then null else r->'data' end,
            coalesce((r->>'deleted')::boolean, false), now())
    on conflict (profile_id, key) do update
      set data = excluded.data, deleted = excluded.deleted, updated_at = now();
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'saved', n);
end $$;

revoke execute on function public.get_private()      from public, anon;
revoke execute on function public.put_private(jsonb) from public, anon;
grant  execute on function public.get_private()      to authenticated;
grant  execute on function public.put_private(jsonb) to authenticated;
