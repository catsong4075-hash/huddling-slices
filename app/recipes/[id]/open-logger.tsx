"use client";

import { useEffect } from "react";
import { logEvent } from "@/lib/device";

// 레시피 화면을 열면 events에 recipe_open 1줄을 남긴다 (S3). 화면에는 아무것도 안 그린다.
// 개발 모드에서 화면이 곧바로 두 번 실행돼도 1줄만 남도록, 같은 레시피를 1초 안에 다시 기록하지 않는다.
let last = { id: 0, at: 0 };

export default function OpenLogger({ recipeId }: { recipeId: number }) {
  useEffect(() => {
    const now = Date.now();
    if (last.id === recipeId && now - last.at < 1000) return;
    last = { id: recipeId, at: now };
    logEvent("recipe_open", { recipe_id: recipeId });
  }, [recipeId]);
  return null;
}
