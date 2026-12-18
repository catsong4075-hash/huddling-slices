import { Suspense } from "react";
import { getRecipe, type Ingredient } from "@/lib/supabase";

// 레시피 화면: /recipes/[id]
// 상태 2가지: 레시피 있음 / 없는 번호 ("레시피를 찾을 수 없어요")
export default function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  return (
    <main className="mx-auto w-full max-w-md p-5">
      <Suspense fallback={<p className="text-gray-500">불러오는 중…</p>}>
        {params.then(({ id }) => (
          <RecipeContent id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function RecipeContent({ id }: { id: string }) {
  // 숫자가 아닌 주소(/recipes/abc)도 "없는 번호"로 본다
  const recipe = /^\d{1,15}$/.test(id) ? await getRecipe(Number(id)) : null;

  if (!recipe) {
    return <p className="py-10 text-center text-lg">레시피를 찾을 수 없어요</p>;
  }

  const main = recipe.recipe_ingredients.filter((i) => i.kind === "주재료");
  const sauce = recipe.recipe_ingredients.filter((i) => i.kind === "양념");

  return (
    <article className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">{recipe.name}</h1>
        {recipe.minutes != null && (
          <p className="mt-1 text-gray-600">⏱ {recipe.minutes}분</p>
        )}
      </header>

      {recipe.youtube_id && (
        <section>
          {/* 유튜브 공식 퍼가기 플레이어 (쿠키 적게 쓰는 주소). 영상은 유튜브에서 재생된다. */}
          <div className="mx-auto aspect-[9/16] w-full max-w-xs overflow-hidden rounded-lg bg-black">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(recipe.youtube_id)}`}
              title={`${recipe.name} 영상`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
          <p className="mt-2 text-center text-sm text-gray-600">
            영상 출처:{" "}
            <a
              className="underline"
              href={recipe.channel_url ?? `https://www.youtube.com/shorts/${recipe.youtube_id}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {recipe.channel_name ?? "유튜브"}
            </a>
            {" · "}
            <a
              className="underline"
              href={`https://www.youtube.com/shorts/${recipe.youtube_id}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              원본 보기
            </a>
          </p>
          <p className="mt-1 text-center text-xs text-gray-500">아래 레시피는 영상을 보고 정리한 내용이에요.</p>
        </section>
      )}

      <IngredientList title="주재료" items={main} />
      <IngredientList title="양념" items={sauce} />

      <section>
        <h2 className="mb-2 font-semibold">만드는 법</h2>
        <ol className="list-decimal space-y-2 pl-5">
          {recipe.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>
    </article>
  );
}

function IngredientList({ title, items }: { title: string; items: Ingredient[] }) {
  return (
    <section>
      <h2 className="mb-2 font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="text-gray-500">없음</p>
      ) : (
        <ul className="divide-y rounded border">
          {items.map((item) => (
            <li key={item.name} className="flex justify-between px-3 py-2">
              <span>{item.name}</span>
              <span className="text-gray-600">{item.amount}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
