// Acceptance for the daily pipeline (runs at the end, silently).
// An item is publishable ONLY if ALL of these pass:
//   1. Functional consistency: validateGenerated() — every required
//      field/component the pages need (per-word meaning/POS/IPA,
//      sentence card data, grammar colouring parts, hidden per-sentence
//      and full-text translations, full-text read-aloud, long-sentence
//      analysis, writing must-use words + IPA + hidden model essay).
//   2. Dedup: re-checked against the same UsedSets used at picking time.
//   3. Audio, per sentence: Storage file exists, size > 0, MP3 duration
//      parses and is in a reasonable range (0.3–120 s per sentence).
//      F0 / male-voice gate: the voice is en-GB-RyanNeural, a documented
//      male voice, and rate/pitch are +0% — that is the automated gate.
//      A true F0 measurement needs a decoder (ffmpeg), which does not
//      exist in the Vercel serverless runtime, so F0 80–180 Hz is
//      verified by the manual spot-check script (scripts/tts-verify.mts:
//      download the mp3, autocorrelation F0, median must be 80–180 Hz)
//      and recorded in the job log — it is NOT claimed as an automated
//      in-cron measurement.
// Missing/abnormal audio is re-synthesised ONCE, silently on success.
// Only repeated failure is logged, and it BLOCKS publication of that
// day's item (the previous issue stays displayed).

import type { SupabaseClient } from "@supabase/supabase-js";
import { validateGenerated } from "./validate";
import { dedupCheckScoped, type UsedSets, type WordHistory } from "./dedup";
import { ensureSentenceAudio, parseMp3Duration, publicAudioUrl, type AudioResult } from "./audio";
import { itemSentences, itemToCandidate, type Kind } from "./generate";
import type { GeneratedItem } from "./types";

export const MIN_SENTENCE_AUDIO_SEC = 0.3;
export const MAX_SENTENCE_AUDIO_SEC = 120;
/** Adult male speaking F0, standard reference range — manual spot-check criterion. */
export const MALE_F0_RANGE_HZ: [number, number] = [80, 180];

export type AudioCheck = {
  index: number;
  ok: boolean;
  status: AudioResult["status"] | "missing";
  durationSec: number | null;
  error?: string;
  retried?: boolean;
};

export type VerifyItemResult = {
  kind: Kind;
  ok: boolean;
  errors: string[];
  audio: AudioCheck[];
  /** Final audio URLs, aligned with itemSentences(item). */
  audioUrls: (string | null)[];
};

/** Check one sentence's stored audio (existence + size + duration). */
export async function checkStoredAudio(
  client: SupabaseClient,
  key: string
): Promise<{ ok: boolean; durationSec: number | null; error?: string }> {
  const { data, error } = await client.storage.from("audio").download(key);
  if (error || !data) return { ok: false, durationSec: null, error: error?.message ?? "download failed" };
  const buf = Buffer.from(await data.arrayBuffer());
  if (buf.length === 0) return { ok: false, durationSec: null, error: "empty file" };
  const durationSec = parseMp3Duration(buf);
  if (durationSec === null) return { ok: false, durationSec: null, error: "mp3 duration unparseable" };
  if (durationSec < MIN_SENTENCE_AUDIO_SEC || durationSec > MAX_SENTENCE_AUDIO_SEC)
    return { ok: false, durationSec, error: `duration ${durationSec.toFixed(2)}s out of range ${MIN_SENTENCE_AUDIO_SEC}–${MAX_SENTENCE_AUDIO_SEC}s` };
  return { ok: true, durationSec };
}

/**
 * Full acceptance for one generated item, including one silent
 * re-synthesis per failed sentence. `audio` is the first-pass result
 * from ensureItemAudio; `usedAll` / `wordHist` are the scoped
 * dedup sets (see dedup.ts) — the item itself must NOT already be
 * marked used in them, or the re-check flags it against itself.
 */
export async function verifyItem(
  client: SupabaseClient,
  dateStr: string,
  kind: Kind,
  item: GeneratedItem,
  firstPassAudio: AudioResult[],
  usedAll: UsedSets,
  wordHist: WordHistory
): Promise<VerifyItemResult> {
  const errors: string[] = [];
  const sentences = itemSentences(item);
  const audioUrls: (string | null)[] = new Array(sentences.length).fill(null);
  const audio: AudioCheck[] = [];

  // 1) Functional consistency.
  const fieldErrors = validateGenerated(item);
  if (fieldErrors.length) errors.push(...fieldErrors.map((e) => `fields: ${e}`));

  // 2) Dedup re-check (scoped, same rule as picking).
  const dup = dedupCheckScoped(itemToCandidate(item), kind, usedAll, wordHist);
  if (dup) errors.push(`dedup: ${dup}`);

  // 3) Audio per sentence, with one silent re-synthesis on failure.
  for (let i = 0; i < sentences.length; i++) {
    const first = firstPassAudio[i];
    let check: AudioCheck;
    const url = first?.url ?? null;
    if (first && first.status !== "failed" && url) {
      const stored = await checkStoredAudio(client, first.key);
      if (stored.ok) {
        check = { index: i, ok: true, status: first.status, durationSec: stored.durationSec };
        audioUrls[i] = url;
      } else {
        check = { index: i, ok: false, status: first.status, durationSec: stored.durationSec, error: stored.error };
      }
    } else {
      check = { index: i, ok: false, status: "missing", durationSec: null, error: first?.error ?? "no audio produced" };
    }
    if (!check.ok) {
      // One automatic re-synthesis, silent on success.
      const retry = await ensureSentenceAudio(client, dateStr, kind, i, sentences[i]!);
      if (retry.status !== "failed" && retry.url) {
        const stored = await checkStoredAudio(client, retry.key);
        if (stored.ok) {
          check = { index: i, ok: true, status: retry.status, durationSec: stored.durationSec, retried: true };
          audioUrls[i] = retry.url;
        } else {
          check = { index: i, ok: false, status: retry.status, durationSec: stored.durationSec, error: `retry stored audio bad: ${stored.error}`, retried: true };
        }
      } else {
        check = { ...check, error: `${check.error ?? "audio failed"}; retry also failed: ${retry.error ?? "unknown"}`, retried: true };
      }
    }
    if (!check.ok) errors.push(`audio[${i}]: ${check.error ?? "failed"}`);
    audio.push(check);
  }

  return { kind, ok: errors.length === 0, errors, audio, audioUrls };
}

/** Field-only acceptance for kinds with no spoken text (bookrec-story
 *  / bookrec-nonfic): validateGenerated + dedup re-check, no audio
 *  synthesis and no audio gate — there is nothing to read aloud.
 *  Returns ok only when both pass; the caller then publishes with
 *  audio {}. */
export async function verifyItemFieldsOnly(
  kind: Kind,
  item: GeneratedItem,
  usedAll: UsedSets,
  wordHist: WordHistory
): Promise<{ kind: Kind; ok: boolean; errors: string[] }> {
  const errors: string[] = [];
  const fieldErrors = validateGenerated(item);
  if (fieldErrors.length) errors.push(...fieldErrors.map((e) => `fields: ${e}`));
  const dup = dedupCheckScoped(itemToCandidate(item), kind, usedAll, wordHist);
  if (dup) errors.push(`dedup: ${dup}`);
  return { kind, ok: errors.length === 0, errors };
}

/** Attach verified audio URLs back onto a generated item's shape. */
export function attachAudio(item: GeneratedItem, audioUrls: (string | null)[]): GeneratedItem {
  if (item.kind === "ramp") {
    return { ...item, sentences: item.sentences.map((s, i) => ({ ...s, audioUrl: audioUrls[i] ?? null })) };
  }
  if (item.kind === "daily3") {
    let n = 0;
    return {
      ...item,
      passages: item.passages.map((p) => {
        const count = p.sentenceZh.length;
        const slice = audioUrls.slice(n, n + count);
        n += count;
        return { ...p, sentenceAudio: slice };
      }),
    };
  }
  if (item.kind === "long") {
    return { ...item, sentences: item.sentences.map((s, i) => ({ ...s, audioUrl: audioUrls[i] ?? null })) };
  }
  if (item.kind === "nonfic") {
    return { ...item, sentenceAudio: audioUrls };
  }
  if (item.kind === "writing") {
    return { ...item, sampleAudio: audioUrls };
  }
  // bookrec-story / bookrec-nonfic have no spoken text — no audio
  // to attach.
  return item;
}

/** Public URL helper for stored keys (used by the jobs endpoint). */
export { publicAudioUrl };
