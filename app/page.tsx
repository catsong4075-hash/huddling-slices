import { Suspense } from "react";
import { getMainIngredientNames } from "@/lib/supabase";
import IngredientPicker from "./ingredient-picker";
import VisitLogger from "./visit-logger";

// 첫 화면: /
// 상태 3가지: 재료 버튼 목록 (아무것도 안 고름) / 버튼을 눌러 고른 상태 / 레시피 없음 ("준비 중이에요")
// 로그인 화면·광고 없음.
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md p-5">
      <VisitLogger />
      <h1 className="text-2xl font-bold">오늘 뭐 해 먹지?</h1>
      <p className="mt-1 text-gray-600">집에 있는 재료를 눌러 보세요.</p>
      <Suspense fallback={<p className="mt-6 text-gray-500">불러오는 중…</p>}>
        <Ingredients />
      </Suspense>
    </main>
  );
}

async function Ingredients() {
  const names = await getMainIngredientNames();
  if (names.length === 0) {
    return <p className="py-10 text-center text-lg">준비 중이에요</p>;
  }
  return <IngredientPicker names={names} />;
}
