// Supabase에서 데이터를 읽는 도우미 (서버에서만 사용).
// 키는 코드에 쓰지 않고 환경변수(.env.local, Vercel 환경변수)에서 읽는다.
// publishable key는 공개돼도 되는 키라서, 권한은 Supabase RLS가 지킨다 (누구나 읽기만).

export type Ingredient = {
  name: string;
  kind: "주재료" | "양념";
  amount: string | null;
};

export type Recipe = {
  id: number;
  name: string;
  minutes: number | null;
  steps: string[];
  recipe_ingredients: Ingredient[];
};

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase 환경변수(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)가 없어요."
    );
  }
  return { url, key };
}

// 번호로 레시피 1개와 재료를 읽는다. 없으면 null.
export async function getRecipe(id: number): Promise<Recipe | null> {
  const { url, key } = config();
  const select = "id,name,minutes,steps,recipe_ingredients(name,kind,amount)";
  const res = await fetch(
    `${url}/rest/v1/recipes?id=eq.${id}&select=${encodeURIComponent(select)}&recipe_ingredients.order=id`,
    { headers: { apikey: key }, cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(`레시피를 읽지 못했어요 (${res.status}): ${await res.text()}`);
  }
  const rows = (await res.json()) as Recipe[];
  return rows[0] ?? null;
}

// 첫 화면 버튼에서 뺄 재료: 모든 파스타 레시피에 들어가서 고르는 의미가 없다 (2026-12-19, 수연 요청).
const HIDDEN_BUTTONS = new Set(["파스타 면"]);

// 첫 화면 버튼용: 주재료 이름을 중복 없이 모은다 (양념은 버튼에 안 나옴, D3).
// 레시피가 하나도 없으면 빈 목록.
export async function getMainIngredientNames(): Promise<string[]> {
  const { url, key } = config();
  const res = await fetch(
    `${url}/rest/v1/recipe_ingredients?kind=eq.${encodeURIComponent("주재료")}&select=name`,
    { headers: { apikey: key }, cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(`재료를 읽지 못했어요 (${res.status}): ${await res.text()}`);
  }
  const rows = (await res.json()) as { name: string }[];
  const names = new Set(
    rows.map((r) => r.name.trim()).filter((n) => n && !HIDDEN_BUTTONS.has(n))
  );
  return [...names].sort((a, b) => a.localeCompare(b, "ko"));
}
