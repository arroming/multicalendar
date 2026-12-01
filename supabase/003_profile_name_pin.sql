-- =========================================================
-- 멀티 캘린더 · 추가 SQL 003: 내 이름 바꾸기 · 비밀번호(숫자 4자리) 바꾸기
-- 002 까지 실행한 프로젝트에서 이 파일만 실행하면 됩니다.
-- SQL Editor → New query → 전체 붙여넣기 → Run. 여러 번 실행해도 안전하며 기존 기록은 지워지지 않습니다.
-- =========================================================

-- 내 이름 바꾸기 (1~10자, 다른 가족과 같은 이름은 안 됨)
create or replace function public.set_name(p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_name text := btrim(coalesce(p_name, '')); pid uuid;
begin
  select profile_id into pid from public.device_links where user_id = auth.uid();
  if pid is null then return jsonb_build_object('error', 'not_signed_in'); end if;
  if char_length(v_name) < 1 or char_length(v_name) > 10 then return jsonb_build_object('error', 'bad_name'); end if;
  if exists (select 1 from public.profiles where lower(name) = lower(v_name) and id <> pid) then
    return jsonb_build_object('error', 'name_taken');
  end if;
  update public.profiles set name = v_name where id = pid;
  return jsonb_build_object('name', v_name);
end $$;

-- 비밀번호 바꾸기: 지금 비밀번호가 맞아야 함 (틀리면 로그인과 같이 5번에 10분 잠금)
-- p_new 를 비워서 부르면 지금 비밀번호가 맞는지만 확인합니다.
create or replace function public.change_pin(p_old text, p_new text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare pid uuid; pr public.profiles%rowtype;
begin
  select profile_id into pid from public.device_links where user_id = auth.uid();
  if pid is null then return jsonb_build_object('error', 'not_signed_in'); end if;
  select * into pr from public.profiles where id = pid for update;
  if pr.locked_until is not null and pr.locked_until > now() then
    return jsonb_build_object('error', 'locked', 'until', pr.locked_until);
  end if;
  if extensions.crypt(coalesce(p_old, ''), pr.pin_hash) <> pr.pin_hash then
    update public.profiles set
      failed_count = case when pr.failed_count + 1 >= 5 then 0 else pr.failed_count + 1 end,
      locked_until = case when pr.failed_count + 1 >= 5 then now() + interval '10 minutes' else null end
      where id = pr.id;
    if pr.failed_count + 1 >= 5 then return jsonb_build_object('error', 'locked'); end if;
    return jsonb_build_object('error', 'wrong_pin', 'left', 4 - pr.failed_count);
  end if;
  update public.profiles set failed_count = 0, locked_until = null where id = pr.id;
  if p_new is null then return jsonb_build_object('ok', true); end if;
  if p_new !~ '^[0-9]{4}$' then return jsonb_build_object('error', 'bad_pin'); end if;
  update public.profiles set pin_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = pr.id;
  return jsonb_build_object('ok', true, 'changed', true);
end $$;

revoke execute on function public.set_name(text)         from public, anon;
revoke execute on function public.change_pin(text, text) from public, anon;
grant  execute on function public.set_name(text)         to authenticated;
grant  execute on function public.change_pin(text, text) to authenticated;
