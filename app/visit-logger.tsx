"use client";

import { useEffect } from "react";
import { logEvent } from "@/lib/device";

// 첫 화면에 들어오면 events에 visit 1줄을 남긴다. 화면에는 아무것도 안 그린다.
let logged = false; // 개발 모드에서 두 번 실행돼도 1줄만

export default function VisitLogger() {
  useEffect(() => {
    if (logged) return;
    logged = true;
    logEvent("visit");
  }, []);
  return null;
}
