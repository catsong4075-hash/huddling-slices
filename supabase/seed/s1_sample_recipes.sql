-- S1 예시 레시피 3개 (AI가 만든 초안, 수연이 확인 후 넣기)
-- 확인할 것: 주재료 5가지 이하(양념은 안 셈, D7), 단계 5단계 이하 (지킬 것 2)
-- 적용: 마이그레이션(20261218000000_s1_recipes.sql)을 먼저 Run 한 뒤, 이 파일을 SQL Editor에서 Run.
-- 빈 표에 처음 넣으면 번호가 1, 2, 3 으로 붙는다. 두 번 Run 하면 같은 레시피가 또 들어가니 한 번만.

-- 1) 계란볶음밥
with r as (
  insert into public.recipes (name, minutes, steps) values (
    '계란볶음밥', 10, array[
      '대파를 잘게 썬다.',
      '팬에 식용유를 두르고 대파를 30초 볶는다.',
      '계란을 넣고 휘저어 스크램블을 만든다.',
      '밥을 넣고 간장을 팬 가장자리에 둘러 2분 볶는다.',
      '소금으로 간을 맞추고 그릇에 담는다.'
    ]
  ) returning id
)
insert into public.recipe_ingredients (recipe_id, name, kind, amount)
select r.id, v.name, v.kind, v.amount from r, (values
  ('밥',   '주재료', '1공기'),
  ('계란', '주재료', '2개'),
  ('대파', '주재료', '1/3대'),
  ('간장', '양념',   '1큰술'),
  ('식용유', '양념', '1큰술'),
  ('소금', '양념',   '약간')
) as v(name, kind, amount);

-- 2) 참치마요덮밥
with r as (
  insert into public.recipes (name, minutes, steps) values (
    '참치마요덮밥', 10, array[
      '참치캔의 기름을 빼고 그릇에 담는다.',
      '참치에 마요네즈와 간장, 설탕을 넣고 섞는다.',
      '밥 위에 참치마요를 올린다.',
      '김을 잘게 부숴 위에 뿌린다.'
    ]
  ) returning id
)
insert into public.recipe_ingredients (recipe_id, name, kind, amount)
select r.id, v.name, v.kind, v.amount from r, (values
  ('밥',     '주재료', '1공기'),
  ('참치캔', '주재료', '1캔(100g)'),
  ('김',     '주재료', '1장'),
  ('마요네즈', '양념', '2큰술'),
  ('간장',   '양념',   '1/2큰술'),
  ('설탕',   '양념',   '약간')
) as v(name, kind, amount);

-- 3) 김치볶음밥
with r as (
  insert into public.recipes (name, minutes, steps) values (
    '김치볶음밥', 15, array[
      '김치를 가위로 잘게 자른다.',
      '팬에 식용유를 두르고 김치와 설탕을 넣어 3분 볶는다.',
      '밥을 넣고 김치와 고루 섞일 때까지 볶는다.',
      '불을 끄고 참기름을 두른다.',
      '다른 팬에 계란 프라이를 해서 위에 올린다.'
    ]
  ) returning id
)
insert into public.recipe_ingredients (recipe_id, name, kind, amount)
select r.id, v.name, v.kind, v.amount from r, (values
  ('밥',   '주재료', '1공기'),
  ('김치', '주재료', '1컵'),
  ('계란', '주재료', '1개'),
  ('식용유', '양념', '1큰술'),
  ('설탕', '양념',   '1/2작은술'),
  ('참기름', '양념', '1작은술')
) as v(name, kind, amount);
