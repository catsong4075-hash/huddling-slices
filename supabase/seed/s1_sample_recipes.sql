-- S1 예시 레시피 3개: 유튜브 파스타 쇼츠를 보고 우리 말로 정리 (2026-12-19)
-- 영상 설명란에 레시피가 없어서, 영상 화면 자막을 보고 정리했다. 양은 영상에 나온 것만 적었다.
-- 수연이 영상과 맞는지 확인할 것: 주재료 5가지 이하(양념은 안 셈, D7), 단계 5단계 이하 (지킬 것 2)
-- 적용: 마이그레이션 2개를 먼저 Run 한 뒤, 이 파일을 SQL Editor에서 Run.
-- 여러 번 Run 해도 1·2·3번 레시피를 이 내용으로 덮어쓸 뿐, 늘어나지 않는다.

insert into public.recipes (id, name, minutes, steps, youtube_id, channel_name, channel_url) values
(1, '나폴리탄 스파게티', 20, array[
   '스파게티 면을 삶는다.',
   '팬에 양파, 피망, 베이컨을 볶다가 다진 마늘을 넣는다.',
   '삶은 면을 팬으로 옮기고 케첩을 넉넉히 넣어 볶는다.',
   '굴소스와 버터를 넣고 고루 섞는다.',
   '접시에 담고 계란 프라이와 파마산 치즈 가루를 올린다.'
 ], 'd53hbQ80pkg', '연늘', 'https://www.youtube.com/@yeonneul'),
(2, '새우 김 파스타', 15, array[
   '파스타 면을 삶고, 면 삶은 물을 조금 남겨 둔다.',
   '그릇에 조미김을 잘게 부수고 참기름, 설탕, 깨와 계란 노른자를 넣는다.',
   '버터를 두른 팬에 다진 마늘과 새우를 볶고 소금, 후추로 간을 해준다.',
   '삶은 면을 김 그릇에 넣고 골고루 버무린다.',
   '볶은 새우를 위에 올린다.'
 ], 'fGQW3ljSR-Q', '배달노노', 'https://www.youtube.com/@Deliverynono'),
(3, '초간단 바질페스토 파스타', 15, array[
   '팬에 기름을 두르고 다진 마늘을 약불에 볶는다.',
   '물을 붓고 링귀니 면을 넣어 10분 익힌다.',
   '면의 전분으로 국물이 꾸덕해지면 불을 끄고 잠깐 식힌다.',
   '바질 페스토를 넣고 고루 섞는다. 싱거우면 반 스푼 더 넣는다.'
 ], 're5b0fHcUBU', '고운', 'https://www.youtube.com/@gowooon')
on conflict (id) do update set
  name = excluded.name, minutes = excluded.minutes, steps = excluded.steps,
  youtube_id = excluded.youtube_id, channel_name = excluded.channel_name, channel_url = excluded.channel_url;

-- 번호를 직접 넣었으니, 다음에 대시보드에서 넣는 레시피는 4번부터 붙게 맞춘다
select setval(pg_get_serial_sequence('public.recipes', 'id'), greatest((select max(id) from public.recipes), 3));

delete from public.recipe_ingredients where recipe_id in (1, 2, 3);

insert into public.recipe_ingredients (recipe_id, name, kind, amount) values
  (1, '스파게티 면', '주재료', null),
  (1, '양파',       '주재료', null),
  (1, '피망',       '주재료', null),
  (1, '베이컨',     '주재료', null),
  (1, '계란',       '주재료', '1개'),
  (1, '다진 마늘',  '양념',   null),
  (1, '케첩',       '양념',   null),
  (1, '굴소스',     '양념',   null),
  (1, '버터',       '양념',   null),
  (1, '파마산 치즈 가루', '양념', null),

  (2, '파스타 면',  '주재료', null),
  (2, '새우',       '주재료', null),
  (2, '조미김',     '주재료', null),
  (2, '계란 노른자', '주재료', '1개'),
  (2, '버터',       '양념',   null),
  (2, '다진 마늘',  '양념',   null),
  (2, '깨',         '양념',   null),
  (2, '참기름',     '양념',   null),
  (2, '설탕',       '양념',   null),
  (2, '소금',       '양념',   null),
  (2, '후추',       '양념',   null),

  (3, '링귀니 면',  '주재료', '100g'),
  (3, '바질 페스토', '주재료', null),
  (3, '다진 마늘',  '양념',   '1스푼'),
  (3, '식용유',     '양념',   null);
