// Optional LLM generation for the daily pipeline (used only when
// OPENAI_API_KEY is set). The LLM is a candidate *author*: every
// candidate it returns must still pass validateGenerated() and the
// dedup check, or it is discarded. After 2 failed attempts the
// generator falls back to the hand-written pool (pools.ts), so a
// bad or missing LLM never blocks the day's issue.
//
// Env: OPENAI_API_KEY (required for this path), OPENAI_MODEL
// (default gpt-4o-mini), OPENAI_BASE_URL (default
// https://api.openai.com/v1). No key is stored in code.

import { validateGenerated } from "./validate";
import type { GeneratedItem } from "./types";

const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
const BASE = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");

export function llmEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

const SCHEMA_HINT = `Return ONLY a JSON object with this exact shape (no markdown fences, no extra keys):
ramp: {"kind":"ramp","title":"...","titleZh":"...","levelLabel":"A1 · 坡道 1","ramp":1,"intro":"...","sentences":[{"text":"...","zh":"...","parts":[{"t":"...","role":"subj|pred|obj|clause|mod|plain"}]}],"fullZh":"...","words":[{"w":"...","pos":"n.","zh":"...","ph":"/.../","f":"...","colloc":["..."]}],"grammar":["..."],"sourceName":"每日生成原创短文","sourceDate":"生成当日","sourceNote":"本篇为每日生成管线原创短文，按级别编写，非转载。"}
  parts must join EXACTLY to text (concatenate every t, in order, equals text). Every sentence needs a subj and a pred part. >=3 sentences, >=3 words, >=1 grammar point.
daily3: {"kind":"daily3","level":"A1","theme":"...","targetWords":[{5 words, each w/pos/zh/ph/f}],"passages":[{"title":"...","text":"...","gist":"...","ladder":"第 1 篇 · ...","sentenceZh":["one per sentence, in order"],"forms":{"<each target word>":["<form as it actually appears in THIS passage>","<real grammar point>","<why this form here>"]}} x3]}
  Exactly 3 passages, 5 target words. forms must cover EVERY target word in EVERY passage, and the stated form MUST occur verbatim in that passage's text — never write "未出现" or "implied". sentenceZh count must equal the number of sentences in text.
long: {"kind":"long","theme":"...","word":{w/pos/zh/ph/f},"sentences":[{"text":"...","translation":"...","backbone":"...","analysis":["..."],"socratic":["..."]} x3]}
writing: {"kind":"writing","level":"A1","title":"...","task":"...","requirement":"...","words":[{5 words w/pos/zh/ph/f}],"socratic":["..."],"steps":["...","...","..."],"sample":"...","sampleZh":"...","points":["..."]}
All English must be original text written for this task (never copy a published text). All Chinese explanations in plain language for a beginner.`;

function promptFor(kind: string, level: string, theme: string, tense: string): string {
  const themeLine = theme
    ? `Theme: ${theme}.`
    : `Theme: choose an original theme yourself (everyday life, nature, city, work, school, travel, food, history, science) — it must not repeat a theme already used on this site.`;
  return `Write one original ${kind} item for a zero-based English learner (CEFR ${level}).
${themeLine} ${kind === "daily3" ? "Passage 1: simplest (present simple, simple sentences). Passage 2: change tense/form (past simple / present continuous / compound sentences). Passage 3: one step harder (present perfect / past perfect / clauses / passive / non-finite)." : ""} ${kind === "ramp" ? "Graded reading, ramp level as given." : ""} Tense focus for this item: ${tense}.
${SCHEMA_HINT}`;
}

/** Ask the LLM once for one kind. Returns null on any failure. */
export async function llmGenerateOne(
  kind: "ramp" | "daily3" | "long" | "writing",
  level: string,
  theme: string,
  tense: string
): Promise<{ item: GeneratedItem; errors: string[] } | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        response_format: { type: "json_object" },
        temperature: 0.7,
        messages: [
          { role: "system", content: "You write original English learning material for beginners. You never reproduce copyrighted text. You return strict JSON only." },
          { role: "user", content: promptFor(kind, level, theme, tense) },
        ],
      }),
    });
    if (!res.ok) return { item: null as any, errors: [`llm http ${res.status}`] };
    const data: any = await res.json();
    const raw = data?.choices?.[0]?.message?.content ?? "";
    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { item: null as any, errors: ["llm returned unparsable JSON"] };
    }
    parsed.kind = kind;
    const errors = validateGenerated(parsed as GeneratedItem);
    return { item: parsed as GeneratedItem, errors };
  } catch (e: any) {
    return { item: null as any, errors: [`llm fetch failed: ${e?.message ?? String(e)}`] };
  }
}
