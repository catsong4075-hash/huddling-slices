"use client";

import { useEffect } from "react";
import { logEvent } from "@/lib/device";

// 결과 화면에 들어오면 events에 search 1줄을 남긴다 (S3). 화면에는 아무것도 안 그린다.
// 개발 모드에서 화면이 곧바로 두 번 실행돼도 1줄만 남도록, 같은 검색을 1초 안에 다시 기록하지 않는다.
let last = { key: "", at: 0 };

export default function SearchLogger({ ingredients }: { ingredients: string[] }) {
  const key = ingredients.join(",");
  useEffect(() => {
    const now = Date.now();
    if (last.key === key && now - last.at < 1000) return;
    last = { key, at: now };
    logEvent("search", { detail: { 방식: "재료", 재료: ingredients } });
  }, [key, ingredients]);
  return null;
}
