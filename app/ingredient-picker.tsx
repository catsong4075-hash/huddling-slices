"use client";

import Link from "next/link";
import { useState } from "react";

// 재료 버튼 목록. 누르면 눌린 표시, 다시 누르면 풀림.
// 고른 재료는 저장하지 않는다 (D10). "레시피 찾기"를 누르면 /results?ingredients=... 로 간다 (S3).
export default function IngredientPicker({ names }: { names: string[] }) {
  const [picked, setPicked] = useState<string[]>([]);

  function toggle(name: string) {
    setPicked((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  }

  return (
    <section className="mt-6">
      <ul className="flex flex-wrap gap-2">
        {names.map((name) => {
          const on = picked.includes(name);
          return (
            <li key={name}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(name)}
                className={
                  "rounded-full border px-4 py-2 " +
                  (on
                    ? "border-orange-500 bg-orange-500 text-white"
                    : "border-gray-300 bg-white text-gray-800")
                }
              >
                {on ? "✓ " : ""}
                {name}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-gray-600">
        {picked.length === 0 ? "아직 고른 재료가 없어요" : `고른 재료 ${picked.length}개`}
      </p>
      {picked.length === 0 ? (
        <button
          type="button"
          disabled
          className="mt-4 w-full rounded-lg bg-gray-200 py-3 font-semibold text-gray-500"
        >
          레시피 찾기
        </button>
      ) : (
        <Link
          href={`/results?ingredients=${picked.map(encodeURIComponent).join(",")}`}
          className="mt-4 block w-full rounded-lg bg-orange-500 py-3 text-center font-semibold text-white"
        >
          레시피 찾기
        </Link>
      )}
    </section>
  );
}
