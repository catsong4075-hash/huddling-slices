// 기기 번호와 행동 기록 (브라우저에서만 사용).
// 기기 번호: 처음 들어올 때 무작위로 만들어 브라우저(localStorage)에 저장한다 (D11). 개인정보 없음.
// 기록: events 표에 "추가"만 한다. publishable key는 공개돼도 되는 키이고, 권한은 Supabase RLS가 지킨다 (D9).

const DEVICE_KEY = "huddling_device_id";

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export type EventType = "visit" | "search" | "recipe_open" | "customize" | "made";

export async function logEvent(
  type: EventType,
  extra: { recipe_id?: number; detail?: unknown } = {}
): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return;
  try {
    await fetch(`${url}/rest/v1/events`, {
      method: "POST",
      headers: {
        apikey: key,
        "Content-Type": "application/json",
        // 읽기 권한이 없으니 넣은 줄을 돌려받지 않는다
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ device_id: getDeviceId(), type, ...extra }),
    });
  } catch {
    // 기록이 실패해도 화면은 그대로 쓸 수 있어야 한다
  }
}
