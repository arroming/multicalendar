-- =========================================================
-- 멀티 캘린더 · 추가 SQL 004: 비밀번호를 바꾸면 다른 기기는 모두 로그아웃
-- 003 까지 실행한 프로젝트에서 이 파일만 실행하면 됩니다. (003 의 change_pin 을 고쳐 씀)
-- SQL Editor → New query → 전체 붙여넣기 → Run. 여러 번 실행해도 안전하며 기존 기록은 지워지지 않습니다.
-- =========================================================

create or replace function public.change_pin(p_old text, p_new text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare pid uuid; pr public.profiles%rowtype; n int;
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
  -- 지금 쓰는 기기만 남기고, 이 계정으로 로그인된 다른 기기는 연결을 끊음
  delete from public.device_links where profile_id = pr.id and user_id <> auth.uid();
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'changed', true, 'logged_out', n);
end $$;

revoke execute on function public.change_pin(text, text) from public, anon;
grant  execute on function public.change_pin(text, text) to authenticated;
