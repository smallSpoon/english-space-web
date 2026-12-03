// "My word cards" — words the user added from a word card for spaced
// review (Ebbinghaus, lib/ebbinghaus.ts: intervals 0,1,2,4,7,15,30 days).
// Logged in: review_items (item_type 'word', item_key = word) + a
// word_progress row (familiarity 'unfamiliar'); existing rows are
// updated, never duplicated (unique user_id+item_type+item_key).
// Not logged in: the same shape in localStorage (key esw-word-cards),
// honestly labelled "仅本机".
import { REVIEW_INTERVALS, nextReviewDate } from "./ebbinghaus";
import { supabase } from "./supabase";

export const WORD_CARDS_LOCAL_KEY = "esw-word-cards";

export type WordCardEntry = {
  word: string;
  addedAt: string; // ISO date
  step: number;
  dueAt: string; // ISO date — next review date
};

export function nextDueDate(from: Date, step: number): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + (REVIEW_INTERVALS[step] ?? 0));
  return d;
}

export function loadLocalWordCards(): WordCardEntry[] {
  try {
    const arr = JSON.parse(localStorage.getItem(WORD_CARDS_LOCAL_KEY) ?? "[]") as WordCardEntry[];
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function saveLocalWordCard(word: string): WordCardEntry {
  const now = new Date();
  const entry: WordCardEntry = {
    word,
    addedAt: now.toISOString(),
    step: 0,
    dueAt: nextDueDate(now, 0).toISOString(),
  };
  const cur = loadLocalWordCards().filter((e) => e.word !== word);
  cur.push(entry);
  try { localStorage.setItem(WORD_CARDS_LOCAL_KEY, JSON.stringify(cur)); } catch { /* noop */ }
  return entry;
}

/** Notify pages (e.g. /words 我的单词卡） that a card was added/updated,
 * so their list can reload without a manual refresh. */
function notifyCardsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("esw-word-cards-changed"));
}

/** Add a word to the review system. Returns the entry + where it was saved. */
export async function addWordCard(
  word: string,
  userId: string | null
): Promise<{ entry: WordCardEntry; savedTo: "account" | "local"; error?: string }> {
  const w = word.toLowerCase();
  if (supabase && userId) {
    const { error: wpErr } = await supabase.from("word_progress").upsert(
      { user_id: userId, word: w, familiarity: "unfamiliar" },
      { onConflict: "user_id,word" }
    );
    if (wpErr) { const e = saveLocalWordCard(w); notifyCardsChanged(); return { entry: e, savedTo: "local", error: `认人档案保存失败（${wpErr.message}），已先存本机。` }; }
    const { data, error } = await supabase.from("review_items").upsert(
      { user_id: userId, item_type: "word", item_key: w, step: 0, due_at: new Date().toISOString() },
      { onConflict: "user_id,item_type,item_key" }
    ).select("item_key,step,due_at,created_at").single();
    if (error) { const e = saveLocalWordCard(w); notifyCardsChanged(); return { entry: e, savedTo: "local", error: `加入复习失败（${error.message}），已先存本机。` }; }
    notifyCardsChanged();
    return {
      entry: { word: w, addedAt: (data as any)?.created_at ?? new Date().toISOString(), step: (data as any)?.step ?? 0, dueAt: (data as any)?.due_at ?? new Date().toISOString() },
      savedTo: "account",
    };
  }
  const entry = saveLocalWordCard(w);
  notifyCardsChanged();
  return { entry, savedTo: "local" };
}

/** Answer one review card: advance the Ebbinghaus step (correct → +1,
 * wrong → −1, floor 0) and move the next due date. Updates the local
 * copy and, when logged in, the Supabase review_items row. */
export async function answerWordCard(
  word: string,
  step: number,
  correct: boolean,
  userId: string | null
): Promise<{ step: number; dueAt: string; savedTo: "account" | "local"; error?: string }> {
  const w = word.toLowerCase();
  const { step: nextStep, dueAt } = nextReviewDate(new Date(), step, correct);
  try {
    const cur = loadLocalWordCards();
    const i = cur.findIndex((e) => e.word === w);
    if (i >= 0) {
      cur[i] = { ...cur[i], step: nextStep, dueAt: dueAt.toISOString() };
      localStorage.setItem(WORD_CARDS_LOCAL_KEY, JSON.stringify(cur));
    }
  } catch { /* noop */ }
  if (supabase && userId) {
    const { error } = await supabase.from("review_items").upsert(
      { user_id: userId, item_type: "word", item_key: w, step: nextStep, due_at: dueAt.toISOString() },
      { onConflict: "user_id,item_type,item_key" }
    );
    if (error) return { step: nextStep, dueAt: dueAt.toISOString(), savedTo: "local", error: `复习结果保存到账号失败（${error.message}），已先存本机。` };
    return { step: nextStep, dueAt: dueAt.toISOString(), savedTo: "account" };
  }
  return { step: nextStep, dueAt: dueAt.toISOString(), savedTo: "local" };
}
