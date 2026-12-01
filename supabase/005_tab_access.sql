-- =========================================================
-- 멀티 캘린더 · 추가 SQL 005: 관리자 + 탭별 공개 대상
-- 004 까지 실행한 프로젝트에서 이 파일만 실행하면 됩니다.
-- SQL Editor → New query → 전체 붙여넣기 → Run. 여러 번 실행해도 안전하며 기존 기록은 지워지지 않습니다.
--
-- · 관리자: profiles.is_admin (처음에는 '아로미' 계정)
-- · 탭별 공개 대상: tab_access (줄이 없으면 가족 모두에게 공개, 관리자는 항상 모든 탭을 봄)
-- · 서버에서 막음: 공개 대상이 아닌 사람의 기기에는 그 탭의 기록이 아예 내려가지 않고, 쓰기도 거절됨
-- =========================================================

-- 1) 관리자
alter table public.profiles add column if not exists is_admin boolean not null default false;
update public.profiles set is_admin = true where name = '아로미';

-- 2) 탭별 공개 대상
create table if not exists public.tab_access (
  space_id    uuid not null references public.spaces(id) on delete cascade,
  cat_id      text not null,
  profile_ids uuid[] not null default '{}',
  updated_at  timestamptz not null default now(),
  primary key (space_id, cat_id)
);
alter table public.tab_access enable row level security;
revoke all on public.tab_access from anon, authenticated;   -- 아래 함수로만 읽고 씀

-- 3) 기록마다 어느 탭의 기록인지 (key 의 두 번째 칸, 일정은 data.catId, 탭 자체는 cat:<id>)
create or replace function public.rec_cat(p_key text, p_data jsonb) returns text
language sql immutable as $$
  select case split_part(p_key, ':', 1)
    when 'event' then p_data->>'catId'
    else nullif(split_part(p_key, ':', 2), '')
  end;
$$;

alter table public.records add column if not exists cat_id text;

create or replace function public.record_cat() returns trigger
language plpgsql set search_path = public as $$
begin
  -- 지운 일정(data 가 비어 있음)은 원래 탭을 그대로 유지
  new.cat_id := coalesce(public.rec_cat(new.key, new.data), case when tg_op = 'UPDATE' then old.cat_id end);
  return new;
end $$;
drop trigger if exists records_cat on public.records;
create trigger records_cat before insert or update on public.records
  for each row execute function public.record_cat();

update public.records set cat_id = public.rec_cat(key, data) where cat_id is null and public.rec_cat(key, data) is not null;

-- 4) 이 기기 사용자가 그 탭을 볼 수 있는가
create or replace function public.can_see(sid uuid, cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select cid is null or exists (
    select 1 from public.device_links d join public.profiles p on p.id = d.profile_id
    where d.user_id = auth.uid() and p.space_id = sid
      and (p.is_admin
           or not exists (select 1 from public.tab_access t where t.space_id = sid and t.cat_id = cid)
           or exists (select 1 from public.tab_access t where t.space_id = sid and t.cat_id = cid and p.id = any(t.profile_ids)))
  );
$$;

drop policy if exists "members read records"   on public.records;
drop policy if exists "members add records"    on public.records;
drop policy if exists "members edit records"   on public.records;
drop policy if exists "members delete records" on public.records;
create policy "members read records" on public.records
  for select to authenticated using (public.is_member(space_id) and public.can_see(space_id, cat_id));
create policy "members add records" on public.records
  for insert to authenticated with check (public.is_member(space_id) and public.can_see(space_id, cat_id));
create policy "members edit records" on public.records
  for update to authenticated using (public.is_member(space_id) and public.can_see(space_id, cat_id))
  with check (public.is_member(space_id) and public.can_see(space_id, cat_id));
create policy "members delete records" on public.records
  for delete to authenticated using (public.is_member(space_id) and public.can_see(space_id, cat_id));

-- 5) 앱에서 쓰는 함수
-- 내 역할
create or replace function public.my_role() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('is_admin', p.is_admin)
  from public.device_links d join public.profiles p on p.id = d.profile_id
  where d.user_id = auth.uid();
$$;

-- 탭별 공개 대상 목록 (관리자만)
create or replace function public.get_tab_access() returns table (cat_id text, profile_ids uuid[])
language sql stable security definer set search_path = public as $$
  select t.cat_id, t.profile_ids from public.tab_access t
  join public.profiles p on p.space_id = t.space_id
  join public.device_links d on d.profile_id = p.id
  where d.user_id = auth.uid() and p.is_admin;
$$;

-- 탭 공개 대상 바꾸기 (관리자만). p_ids 가 null 이면 가족 모두에게 공개
create or replace function public.set_tab_access(p_cat text, p_ids uuid[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare sid uuid; adm boolean;
begin
  select p.space_id, p.is_admin into sid, adm
    from public.device_links d join public.profiles p on p.id = d.profile_id where d.user_id = auth.uid();
  if sid is null then return jsonb_build_object('error', 'not_signed_in'); end if;
  if not adm then return jsonb_build_object('error', 'not_admin'); end if;
  if coalesce(btrim(p_cat), '') = '' then return jsonb_build_object('error', 'bad_tab'); end if;
  if p_ids is null then
    delete from public.tab_access where space_id = sid and cat_id = p_cat;
  else
    insert into public.tab_access (space_id, cat_id, profile_ids)
      values (sid, p_cat, (select coalesce(array_agg(id), '{}') from public.profiles where space_id = sid and id = any(p_ids)))
      on conflict (space_id, cat_id) do update set profile_ids = excluded.profile_ids, updated_at = now();
  end if;
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.can_see(uuid, text)          from public, anon;
revoke execute on function public.my_role()                    from public, anon;
revoke execute on function public.get_tab_access()             from public, anon;
revoke execute on function public.set_tab_access(text, uuid[]) from public, anon;
grant  execute on function public.can_see(uuid, text)          to authenticated;
grant  execute on function public.my_role()                    to authenticated;
grant  execute on function public.get_tab_access()             to authenticated;
grant  execute on function public.set_tab_access(text, uuid[]) to authenticated;
