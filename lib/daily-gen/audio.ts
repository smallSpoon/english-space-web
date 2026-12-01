// Per-sentence audio for the daily pipeline.
// - File name is keyed by the sentence-text hash (dedup.ts), so the same
//   sentence always maps to the same file and a new sentence always gets
//   a new file — old audio is never reused for a different sentence.
// - Bucket: `audio` (must be created manually in Supabase and set to
//   public read — see README). Object key inside the bucket:
//   public/audio/YYYY-MM-DD/{kind}-{n}-{hash}.mp3
// - Synthesis: Edge TTS, en-GB-RyanNeural (male), rate +0%, pitch +0Hz
//   (see edge-tts.ts). No fallback to another TTS voice: a female or
//   wrong-voice clip would violate the male-voice rule silently.
//   If synthesis fails, the sentence is recorded as failed and the
//   acceptance step decides (one re-synthesis, then block publication).
// - Duration is computed by parsing MPEG frame headers (no ffmpeg in
//   the Vercel serverless runtime).

import type { SupabaseClient } from "@supabase/supabase-js";
import { synthesizeSpeech, TTS_VOICE } from "./edge-tts";
import { sentenceFingerprint } from "./dedup";

export const AUDIO_BUCKET = "audio";
export const AUDIO_VOICE = TTS_VOICE;

export function audioKey(dateStr: string, kind: string, n: number, text: string): string {
  return `public/audio/${dateStr}/${kind}-${n}-${sentenceFingerprint(text)}.mp3`;
}

export function publicAudioUrl(client: SupabaseClient, key: string): string {
  return client.storage.from(AUDIO_BUCKET).getPublicUrl(key).data.publicUrl;
}

async function objectExists(client: SupabaseClient, key: string): Promise<boolean> {
  const dir = key.slice(0, key.lastIndexOf("/"));
  const name = key.slice(key.lastIndexOf("/") + 1);
  const { data, error } = await client.storage.from(AUDIO_BUCKET).list(dir, { search: name });
  if (error) return false;
  return (data ?? []).some((o: any) => o.name === name);
}

/** Minimal MPEG-1/2/2.5 Layer I/II/III frame parser → duration in seconds, or null. */
export function parseMp3Duration(buf: Buffer): number | null {
  const BITRATES: Record<string, number[]> = {
    "1-3": [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0],
    "1-2": [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384, 0],
    "1-1": [0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448, 0],
    "2-3": [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0],
    "2-2": [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0],
    "2-1": [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256, 0],
  };
  const RATES: Record<number, number[]> = {
    0: [11025, 12000, 8000, 0],
    1: [0, 0, 0, 0],
    2: [22050, 24000, 16000, 0],
    3: [44100, 48000, 32000, 0],
  };
  const SAMPLES: Record<string, number> = { "1-1": 384, "1-2": 1152, "1-3": 1152, "2-1": 384, "2-2": 1152, "2-3": 576, "2.5-3": 576 };
  let frames = 0;
  let frameDuration = 0;
  let i = 0;
  while (i + 4 <= buf.length) {
    // Skip ID3v2 tag at the start.
    if (i === 0 && buf.subarray(0, 3).toString("ascii") === "ID3") {
      const size = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f);
      i = 10 + size;
      continue;
    }
    if (buf[i] !== 0xff || (buf[i + 1] & 0xe0) !== 0xe0) { i++; continue; }
    const versionBits = (buf[i + 1] >> 3) & 0x3;
    const layerBits = (buf[i + 1] >> 1) & 0x3;
    const bitrateIdx = (buf[i + 2] >> 4) & 0xf;
    const rateIdx = (buf[i + 2] >> 2) & 0x3;
    const padding = (buf[i + 2] >> 1) & 0x1;
    const version = versionBits === 3 ? "1" : versionBits === 2 ? "2" : versionBits === 0 ? "2.5" : null;
    const layer = layerBits === 3 ? "1" : layerBits === 2 ? "2" : layerBits === 1 ? "3" : null;
    if (!version || !layer || bitrateIdx === 0 || bitrateIdx === 15 || rateIdx === 3) { i++; continue; }
    const key = `${version}-${layer}`;
    const bitrate = (BITRATES[key] ?? [])[bitrateIdx];
    const rate = (RATES[versionBits] ?? [])[rateIdx];
    const samples = SAMPLES[key] ?? (layer === "1" ? 384 : 1152);
    if (!bitrate || !rate) { i++; continue; }
    const frameLen = layer === "1"
      ? Math.floor((12 * bitrate * 1000) / rate + padding) * 4
      : Math.floor((samples * bitrate * 1000) / (rate * 8) + padding);
    if (frameLen <= 0) { i++; continue; }
    frames++;
    frameDuration = samples / rate;
    i += frameLen;
  }
  if (!frames || !frameDuration) return null;
  return frames * frameDuration;
}

export type AudioResult = {
  index: number;
  text: string;
  key: string;
  url: string | null;
  /** "synthesised" | "reused" (same text already had a file) | "failed" */
  status: "synthesised" | "reused" | "failed";
  error?: string;
  durationSec?: number | null;
};

/**
 * Synthesise + upload one sentence (or reuse its existing file).
 * Returns the public URL on success. Never throws per sentence.
 */
export async function ensureSentenceAudio(
  client: SupabaseClient,
  dateStr: string,
  kind: string,
  index: number,
  text: string
): Promise<AudioResult> {
  const key = audioKey(dateStr, kind, index, text);
  try {
    if (await objectExists(client, key)) {
      return { index, text, key, url: publicAudioUrl(client, key), status: "reused" };
    }
    const mp3 = await synthesizeSpeech(text);
    if (!mp3 || mp3.length === 0) {
      return { index, text, key, url: null, status: "failed", error: "synthesis returned empty audio" };
    }
    const durationSec = parseMp3Duration(mp3);
    const { error } = await client.storage.from(AUDIO_BUCKET).upload(key, mp3, {
      contentType: "audio/mpeg",
      upsert: false,
    });
    if (error) {
      // Another run may have created it in the meantime — re-check.
      if (await objectExists(client, key)) {
        return { index, text, key, url: publicAudioUrl(client, key), status: "reused" };
      }
      return { index, text, key, url: null, status: "failed", error: `storage upload failed: ${error.message}` };
    }
    return { index, text, key, url: publicAudioUrl(client, key), status: "synthesised", durationSec };
  } catch (e: any) {
    return { index, text, key, url: null, status: "failed", error: e?.message ?? String(e) };
  }
}

export async function ensureItemAudio(
  client: SupabaseClient,
  dateStr: string,
  kind: string,
  texts: string[]
): Promise<AudioResult[]> {
  const out: AudioResult[] = [];
  for (let i = 0; i < texts.length; i++) {
    out.push(await ensureSentenceAudio(client, dateStr, kind, i, texts[i]!));
  }
  return out;
}
