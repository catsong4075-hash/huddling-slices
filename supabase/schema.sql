-- S0. 레시피 데이터 표 만들기 (한 번만 실행)
-- Supabase 대시보드 > SQL Editor에 통째로 붙여 넣고 Run을 눌러요.
-- 권한(D7): 네 표 모두 RLS를 켜고, 누구나 "읽기"만 할 수 있어요.
-- 쓰기 정책은 일부러 만들지 않아요. 그래서 쓰기는 SQL Editor(운영자)에서만 돼요.

create table if not exists public.recipes (
  id          bigint generated always as identity primary key,
  source_id   text not null unique,          -- 식약처 공공 DB 일련번호(RCP_SEQ)
  name        text not null,
  image_url   text,
  steps       text[] not null,               -- 만드는 법, 순서대로
  is_featured boolean not null default false -- "이런 건 어때요" 추천(S4)
);

create table if not exists public.ingredients (
  id           bigint generated always as identity primary key,
  name         text not null unique,
  is_seasoning boolean not null default false
);

create table if not exists public.recipe_ingredients (
  recipe_id     bigint not null references public.recipes(id) on delete cascade,
  ingredient_id bigint not null references public.ingredients(id) on delete cascade,
  amount_text   text,                         -- 예: "1큰술", "30g(1/2개)"
  position      int not null default 0,       -- 레시피에 적힌 순서
  primary key (recipe_id, ingredient_id)
);

create table if not exists public.ingredient_aliases (
  alias         text primary key,             -- 예: "달걀"
  ingredient_id bigint not null references public.ingredients(id) on delete cascade
);

create index if not exists recipe_ingredients_ingredient_idx
  on public.recipe_ingredients (ingredient_id);

-- 행 단위 권한(RLS) 켜기
alter table public.recipes            enable row level security;
alter table public.ingredients        enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.ingredient_aliases enable row level security;

-- 누구나 읽기만
drop policy if exists "누구나 읽기" on public.recipes;
create policy "누구나 읽기" on public.recipes            for select to anon, authenticated using (true);
drop policy if exists "누구나 읽기" on public.ingredients;
create policy "누구나 읽기" on public.ingredients        for select to anon, authenticated using (true);
drop policy if exists "누구나 읽기" on public.recipe_ingredients;
create policy "누구나 읽기" on public.recipe_ingredients for select to anon, authenticated using (true);
drop policy if exists "누구나 읽기" on public.ingredient_aliases;
create policy "누구나 읽기" on public.ingredient_aliases for select to anon, authenticated using (true);

-- 앱(공개 키)에서 읽을 수 있게 읽기 권한만 줘요. 쓰기 권한은 주지 않아요.
grant usage on schema public to anon, authenticated;
grant select on public.recipes, public.ingredients,
                public.recipe_ingredients, public.ingredient_aliases
  to anon, authenticated;
revoke insert, update, delete on public.recipes, public.ingredients,
                public.recipe_ingredients, public.ingredient_aliases
  from anon, authenticated;
