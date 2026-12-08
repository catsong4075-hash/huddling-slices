// S0. 식약처 "조리식품의 레시피 DB"에서 레시피를 받아
// 재료 5가지 이하(양념 포함, 물 제외 · D6), 단계 5개 이하(D1)만 골라
// Supabase SQL Editor에 붙여 넣을 supabase/seed.sql 파일을 만들어요.
//
// 실행: npm run import:recipes
//   - .env.local 의 FOODSAFETY_API_KEY 를 써요.
//   - 키 없이 시험해 보려면: npm run import:recipes -- --sample  (5개만 받아요)
//
// 이 스크립트는 Supabase에 직접 쓰지 않아요. 그래서 Supabase 비밀 키가 필요 없어요.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_FILE = join(ROOT, "supabase", "seed.sql");
const MAX_INGREDIENTS = 5;
const MAX_STEPS = 5;
const PAGE = 1000; // API가 한 번에 주는 최대 개수

// ---------- 이름 규칙 (가정: 데이터를 보고 계속 늘려요) ----------

// 물은 재료 수에 넣지 않아요 (D6)
const WATER = new Set(["물", "생수", "찬물", "냉수", "정수물", "뜨거운물", "끓는물", "따뜻한물", "미지근한물", "얼음물"]);

// 다른 이름 → 대표 이름. 대표 이름으로 저장하고, 다른 이름은 ingredient_aliases 표에 넣어요.
const ALIASES = {
  달걀: "계란",
  진간장: "간장", 양조간장: "간장", 저염간장: "간장", 맛간장: "간장",
  통깨: "참깨", 깨: "참깨", 볶은참깨: "참깨",
  무염버터: "버터",
  칵테일새우: "새우", 생새우: "새우", 냉동새우: "새우",
  후춧가루: "후추", 후추가루: "후추",
  굵은소금: "소금", 꽃소금: "소금", 천일염: "소금", 맛소금: "소금",
  흑설탕: "설탕", 황설탕: "설탕", 백설탕: "설탕",
  파: "대파",
  케찹: "케첩", 토마토케첩: "케첩", 토마토케찹: "케첩",
  마요네즈소스: "마요네즈",
  식물성기름: "식용유", 콩기름: "식용유",
  미림: "맛술",
};

// 양념으로 볼 재료 (가정)
const SEASONINGS = new Set([
  "간장", "국간장", "소금", "설탕", "식초", "고춧가루", "고추장", "된장", "쌈장", "춘장",
  "참기름", "들기름", "식용유", "올리브유", "카놀라유", "포도씨유", "고추기름",
  "후추", "참깨", "깨소금", "들깨가루", "맛술", "청주", "물엿", "올리고당", "요리당", "꿀",
  "매실액", "매실청", "액젓", "멸치액젓", "까나리액젓", "새우젓", "굴소스", "케첩", "마요네즈",
  "머스터드", "겨자", "연겨자", "와사비", "레몬즙", "식초", "생강즙", "다진생강",
]);
const SEASONING_SUFFIXES = ["소스", "간장", "액젓", "드레싱", "식초", "설탕", "소금", "기름", "시럽"];

const isSeasoning = (name) =>
  SEASONINGS.has(name) || SEASONING_SUFFIXES.some((s) => name.endsWith(s));

// 이름 앞에 붙는 손질 말은 떼요 ("다진 마늘" → "마늘")
const PREFIXES = ["곱게다진", "다진", "채썬", "삶은", "데친", "볶은", "구운", "으깬", "손질한", "불린"];

// ---------- 글 나누기 ----------

// 괄호 밖의 쉼표로만 나눠요: "달걀 30g(1/2개), 설탕 5g(1작은술)"
function splitOutsideParens(text) {
  const parts = [];
  let depth = 0, cur = "";
  for (const ch of text) {
    if ("([{".includes(ch)) depth++;
    if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}

const AMOUNT_RE = /(\d|[½⅓⅔¼¾⅛]|약간|적당량|적당히|조금|소량|한\s?(줌|꼬집|큰술|작은술|컵|개|줄기))/;

// 괄호 밖에서 처음 나오는 분량 위치
function amountIndex(item) {
  let depth = 0;
  for (let i = 0; i < item.length; i++) {
    const ch = item[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0 && AMOUNT_RE.test(item.slice(i)) && item.slice(i).search(AMOUNT_RE) === 0) return i;
  }
  return -1;
}

function cleanName(raw) {
  let n = raw.replace(/\([^)]*\)/g, "").replace(/\[[^\]]*\]/g, "").replace(/\s+/g, "");
  n = n.replace(/^[-·•●○▶*~]+/, "").replace(/[.:;]+$/, "");
  for (const p of PREFIXES) if (n.startsWith(p) && n.length > p.length + 0) { n = n.slice(p.length); break; }
  return ALIASES[n] ? { name: ALIASES[n], alias: n } : { name: n, alias: null };
}

// 재료 글 → [{ name, alias, amount }] , 이상하면 { error }
export function parseIngredients(text, recipeName) {
  const recipeKey = (recipeName || "").replace(/\s+/g, "");
  const items = [];
  for (let line of String(text || "").replace(/\r/g, "").split("\n")) {
    line = line.trim().replace(/^[-·•●○▶*]+\s*/, "").replace(/\[[^\]]*\]/g, "").trim();
    if (line.includes(":")) line = line.slice(line.lastIndexOf(":") + 1).trim();
    if (!line) continue;
    const parts = splitOutsideParens(line);
    // 분량 없는 한 줄짜리는 제목("고명", "새우두부계란찜")으로 봐요
    if (parts.length === 1 && amountIndex(parts[0]) === -1) continue;
    if (line.replace(/\s+/g, "") === recipeKey) continue;
    for (const part of parts) {
      const idx = amountIndex(part);
      const rawName = idx === -1 ? part : part.slice(0, idx);
      const amount = idx === -1 ? "" : part.slice(idx).trim();
      const { name, alias } = cleanName(rawName);
      if (!name) return { error: `이름 없는 재료: "${part}"` };
      if (name.length > 12 || /\d/.test(name)) return { error: `이상한 재료 이름: "${name}"` };
      items.push({ name, alias, amount });
    }
  }
  // 같은 재료가 두 번 나오면 하나로 합쳐요
  const merged = new Map();
  for (const it of items) {
    const prev = merged.get(it.name);
    if (prev) {
      if (it.amount) prev.amount = prev.amount ? `${prev.amount} + ${it.amount}` : it.amount;
      if (it.alias && !prev.alias) prev.alias = it.alias;
    } else merged.set(it.name, { ...it });
  }
  return { items: [...merged.values()] };
}

function parseSteps(row) {
  const steps = [];
  for (let i = 1; i <= 20; i++) {
    let s = String(row[`MANUAL${String(i).padStart(2, "0")}`] || "").replace(/\s+/g, " ").trim();
    if (!s) continue;
    s = s.replace(/^\d+\s*[.)]\s*/, "").replace(/(?<=[.!])\s*[a-z]$/, "").trim();
    if (s) steps.push(s);
  }
  return steps;
}

const https = (url) => (url ? url.trim().replace(/^http:\/\//, "https://") : null);

// ---------- 가져오기 ----------

async function fetchPage(key, start, end) {
  const url = `http://openapi.foodsafetykorea.go.kr/api/${encodeURIComponent(key)}/COOKRCP01/json/${start}/${end}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      const data = await res.json();
      const body = data.COOKRCP01;
      if (!body) throw new Error(`알 수 없는 응답: ${JSON.stringify(data).slice(0, 200)}`);
      if (body.RESULT && body.RESULT.CODE !== "INFO-000") {
        throw new Error(`API 오류 ${body.RESULT.CODE}: ${body.RESULT.MSG}`);
      }
      return { total: Number(body.total_count), rows: body.row || [] };
    } catch (e) {
      if (attempt === 3 || String(e.message).startsWith("API 오류")) throw e;
      console.log(`  다시 시도 (${attempt}/3): ${e.message}`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

async function fetchAll(key, sample) {
  if (sample) return (await fetchPage("sample", 1, 5)).rows;
  const first = await fetchPage(key, 1, PAGE);
  const rows = [...first.rows];
  console.log(`전체 레시피 ${first.total}개`);
  for (let start = PAGE + 1; start <= first.total; start += PAGE) {
    const page = await fetchPage(key, start, Math.min(start + PAGE - 1, first.total));
    rows.push(...page.rows);
  }
  return rows;
}

// ---------- SQL 만들기 ----------

const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (list) => `array[${list.map(q).join(", ")}]::text[]`;

function buildSql(recipes) {
  const ingredients = new Map();
  const aliases = new Map();
  for (const r of recipes) for (const it of r.items) {
    ingredients.set(it.name, isSeasoning(it.name));
    if (it.alias) aliases.set(it.alias, it.name);
  }
  // 이번 데이터에 나온 대표 재료라면, 안 나온 다른 이름도 미리 넣어 둬요 (예: "달걀" 검색)
  for (const [alias, name] of Object.entries(ALIASES)) if (ingredients.has(name)) aliases.set(alias, name);

  const out = [];
  out.push(`-- 자동으로 만든 파일이에요 (scripts/import-recipes.mjs, ${new Date().toISOString()})`);
  out.push(`-- Supabase 대시보드 > SQL Editor에 통째로 붙여 넣고 Run을 눌러요. 여러 번 실행해도 괜찮아요.`);
  out.push(`-- 레시피 ${recipes.length}개, 재료 ${ingredients.size}개, 다른 이름 ${aliases.size}개`);
  out.push("begin;", "");

  out.push("insert into public.ingredients (name, is_seasoning) values");
  out.push([...ingredients].map(([n, s]) => `  (${q(n)}, ${s})`).join(",\n"));
  out.push("on conflict (name) do update set is_seasoning = excluded.is_seasoning;", "");

  out.push("insert into public.recipes (source_id, name, image_url, steps) values");
  out.push(recipes.map((r) => `  (${q(r.sourceId)}, ${q(r.name)}, ${q(r.imageUrl)}, ${arr(r.steps)})`).join(",\n"));
  out.push("on conflict (source_id) do update set name = excluded.name, image_url = excluded.image_url, steps = excluded.steps;", "");

  out.push(`delete from public.recipe_ingredients where recipe_id in (select id from public.recipes where source_id in (${recipes.map((r) => q(r.sourceId)).join(", ")}));`, "");
  out.push("insert into public.recipe_ingredients (recipe_id, ingredient_id, amount_text, position)");
  out.push("select r.id, i.id, v.amount_text, v.position from (values");
  const links = [];
  for (const r of recipes) r.items.forEach((it, i) => links.push(`  (${q(r.sourceId)}, ${q(it.name)}, ${q(it.amount || null)}, ${i + 1})`));
  out.push(links.join(",\n"));
  out.push(") as v(source_id, ingredient, amount_text, position)");
  out.push("join public.recipes r on r.source_id = v.source_id");
  out.push("join public.ingredients i on i.name = v.ingredient;", "");

  if (aliases.size) {
    out.push("insert into public.ingredient_aliases (alias, ingredient_id)");
    out.push("select v.alias, i.id from (values");
    out.push([...aliases].map(([a, n]) => `  (${q(a)}, ${q(n)})`).join(",\n"));
    out.push(") as v(alias, ingredient) join public.ingredients i on i.name = v.ingredient");
    out.push("on conflict (alias) do update set ingredient_id = excluded.ingredient_id;", "");
  }
  out.push("commit;", "");
  return out.join("\n");
}

// ---------- 실행 ----------

async function main() {
  const sample = process.argv.includes("--sample");
  const key = process.env.FOODSAFETY_API_KEY;
  if (!sample && !key) {
    console.error("FOODSAFETY_API_KEY가 없어요. .env.local 에 FOODSAFETY_API_KEY=발급받은키 를 넣어 주세요.");
    console.error("키 없이 시험만 하려면: npm run import:recipes -- --sample");
    process.exit(1);
  }

  const rows = await fetchAll(key, sample);
  const kept = [];
  const skipped = { ingredients: 0, steps: 0, parse: 0, empty: 0 };
  const parseErrors = [];

  for (const row of rows) {
    const name = String(row.RCP_NM || "").trim();
    const steps = parseSteps(row);
    const parsed = parseIngredients(row.RCP_PARTS_DTLS, name);
    if (parsed.error) { skipped.parse++; parseErrors.push(`${name}: ${parsed.error}`); continue; }
    const counted = parsed.items.filter((it) => !WATER.has(it.name));
    if (!name || steps.length === 0 || counted.length === 0) { skipped.empty++; continue; }
    if (steps.length > MAX_STEPS) { skipped.steps++; continue; }
    if (counted.length > MAX_INGREDIENTS) { skipped.ingredients++; continue; }
    kept.push({
      sourceId: String(row.RCP_SEQ),
      name,
      imageUrl: https(row.ATT_FILE_NO_MAIN) || https(row.ATT_FILE_NO_MK),
      steps,
      items: parsed.items,
      count: counted.length,
    });
  }

  console.log(`\n받은 레시피: ${rows.length}개`);
  console.log(`남긴 레시피: ${kept.length}개`);
  console.log(`뺀 레시피: 재료 6개 이상 ${skipped.ingredients} · 단계 6개 이상 ${skipped.steps} · 재료 글 읽기 실패 ${skipped.parse} · 내용 없음 ${skipped.empty}`);
  if (parseErrors.length) {
    console.log(`\n재료 글 읽기 실패 예시 (최대 10개):`);
    parseErrors.slice(0, 10).forEach((e) => console.log(`  - ${e}`));
  }
  console.log(`\n남긴 레시피 (최대 30개):`);
  kept.slice(0, 30).forEach((r) =>
    console.log(`  - [${r.sourceId}] ${r.name} · 재료 ${r.count} · 단계 ${r.steps.length} · ${r.items.map((i) => i.name).join(", ")}`));

  if (kept.length === 0) { console.log("\n남은 레시피가 없어서 seed.sql을 만들지 않았어요."); return; }
  mkdirSync(dirname(OUT_FILE), { recursive: true });
  writeFileSync(OUT_FILE, buildSql(kept));
  console.log(`\n만든 파일: supabase/seed.sql`);
}

main().catch((e) => { console.error(`\n실패: ${e.message}`); process.exit(1); });
