-- S1 수정: 레시피에 유튜브 쇼츠 영상 정보 추가 (2026-12-19, 수연 요청)
-- 적용: Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run.
-- 권한은 그대로 (누구나 읽기만). 새 칸도 같은 표라서 같은 규칙을 따른다.

alter table public.recipes
  add column if not exists youtube_id   text,  -- 쇼츠 영상 번호 (youtube.com/shorts/<이 부분>)
  add column if not exists channel_name text,  -- 영상 만든 채널 이름 (출처 표시용)
  add column if not exists channel_url  text;  -- 채널 주소 (출처 링크)
