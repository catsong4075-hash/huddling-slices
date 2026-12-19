import Link from "next/link";
import { Suspense } from "react";
import { findRecipesByIngredients, type RecipeMatch } from "@/lib/supabase";
import SearchLogger from "./search-logger";

// 결과 화면: /results?ingredients=계란,양파
// 상태 3가지: 결과 있음 (최대 5개) / 결과 0개 ("딱 맞는 레시피가 없어요" + 레시피 3개) / 재료 없이 들어옴 (첫 화면 안내)
export default function ResultsPage({ searchParams }: PageProps<"/results">) {
  return (
    <main className="mx-auto w-full max-w-md p-5">
      <Link href="/" className="text-sm text-gray-600">
        ← 재료 다시 고르기
      </Link>
      <Suspense fallback={<p className="mt-6 text-gray-500">찾는 중…</p>}>
        {searchParams.then(({ ingredients }) => (
          <Results ingredients={parseIngredients(ingredients)} />
        ))}
      </Suspense>
    </main>
  );
}

// "계란,양파" → ["계란", "양파"] (빈 칸·중복 제거)
function parseIngredients(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(",") : (value ?? "");
  return [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))];
}

async function Results({ ingredients }: { ingredients: string[] }) {
  if (ingredients.length === 0) {
    return (
      <div className="py-10 text-center">
        <p className="text-lg">아직 고른 재료가 없어요</p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white"
        >
          첫 화면에서 재료 고르기
        </Link>
      </div>
    );
  }

  const { matches, fallback } = await findRecipesByIngredients(ingredients);

  return (
    <section className="mt-4">
      <SearchLogger ingredients={ingredients} />
      <p className="text-sm text-gray-600">고른 재료: {ingredients.join(", ")}</p>
      {matches.length > 0 ? (
        <>
          <h1 className="mt-2 text-xl font-bold">이런 레시피가 있어요</h1>
          <RecipeList items={matches} showMatch />
        </>
      ) : (
        <>
          <h1 className="mt-2 text-xl font-bold">딱 맞는 레시피가 없어요</h1>
          <p className="mt-1 text-gray-600">대신 재료가 적게 드는 레시피예요.</p>
          <RecipeList items={fallback} showMatch={false} />
        </>
      )}
    </section>
  );
}

function RecipeList({ items, showMatch }: { items: RecipeMatch[]; showMatch: boolean }) {
  return (
    <ul className="mt-4 space-y-2">
      {items.map((r) => (
        <li key={r.id}>
          <Link href={`/recipes/${r.id}`} className="block rounded-lg border px-4 py-3">
            <p className="font-semibold">{r.name}</p>
            <p className="mt-1 text-sm text-gray-600">
              {showMatch ? `겹치는 재료 ${r.matchCount}개` : `주재료 ${r.mainCount}개`}
              {r.minutes != null && ` · ⏱ ${r.minutes}분`}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
