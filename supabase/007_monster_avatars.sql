-- =========================================================
-- 멀티 캘린더 · 추가 SQL 007: 프로필 이미지 몬스터 12종
-- SQL Editor → New query → 전체 붙여넣기 → Run. 여러 번 실행해도 안전하며 기존 기록은 지워지지 않습니다.
-- 새로 늘어난 이름 4개(coral, teal, lilac, pastel)를 저장할 수 있게 합니다.
-- =========================================================

create or replace function public.valid_avatar(p text) returns text
language sql immutable as $$
  select case when p in ('sun','moon','cloud','rain','bolt','snow','rainbow','star','coral','teal','lilac','pastel') then p end;
$$;
