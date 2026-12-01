"use client";

import { useRef, useState } from "react";
import { speakText } from "../lib/speak";

// Playback that prefers the built-in recording (Supabase Storage URL)
// and falls back to the device voice — always labelled so the user can
// tell which one they are hearing. Built-in audio exists only for
// sentences the daily pipeline has synthesised; everything older still
// falls back (see README "音频现状").
export default function AudioButton({
  src,
  text,
  label = "🔊 点读",
  rate = 0.9,
}: {
  src?: string | null;
  text: string;
  label?: string;
  rate?: number;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState("");

  const play = () => {
    if (src) {
      const el = audioRef.current;
      if (!el) return;
      if (playing) {
        el.pause();
        setPlaying(false);
        return;
      }
      el.playbackRate = 1;
      el.play().then(() => setPlaying(true)).catch(() => {
        setNote("内置录音播放失败，已退回设备语音。");
        setPlaying(false);
        speakText(text, rate);
      });
      return;
    }
    if (speakText(text, rate)) {
      setPlaying(true);
      window.setTimeout(() => setPlaying(false), Math.max(1500, text.length * 90));
    } else {
      setNote("这次没能播放出声音（设备语音不可用）。");
    }
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      {src && <audio ref={audioRef} src={src} preload="none" onEnded={() => setPlaying(false)} onError={() => setPlaying(false)} />}
      <button onClick={play} className="rounded-full border px-3 py-1 text-sm bg-white hover:bg-[#F7F3EB]" aria-label={label}>
        {playing ? "🔊 播放中…" : label}
      </button>
      {src ? (
        <span className="text-[11px] text-gray-400">内置录音</span>
      ) : (
        <span className="text-[11px] text-gray-400">设备语音（内置录音缺失）</span>
      )}
      {note && <span className="text-[11px] text-[#C8432B]">{note}</span>}
    </span>
  );
}

// Sequential full-read: plays a list of sentences in order, using the
// built-in recording where one exists and the device voice otherwise.
// Stops cleanly; the per-sentence source is labelled in the button row.
export function AudioPlaylist({
  items,
  label = "🔊 全文朗读",
}: {
  items: { src?: string | null; text: string }[];
  label?: string;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);

  const stop = () => {
    setPlaying(false);
    try { audioRef.current?.pause(); } catch { /* noop */ }
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
  };

  const playAt = (i: number) => {
    if (i >= items.length) { setPlaying(false); setIdx(0); idxRef.current = 0; return; }
    idxRef.current = i;
    setIdx(i);
    const it = items[i]!;
    if (it.src && audioRef.current) {
      const el = audioRef.current;
      el.src = it.src;
      el.playbackRate = 1;
      el.play().catch(() => playDevice(i));
      return;
    }
    playDevice(i);
  };

  const playDevice = (i: number) => {
    const it = items[i]!;
    if (!speakText(it.text, 0.9)) { setPlaying(false); return; }
    // Chain on a timer (device TTS has no reliable per-utterance end in all browsers):
    // estimate from text length, then advance.
    window.setTimeout(() => {
      if (idxRef.current === i) playAt(i + 1);
    }, Math.max(1200, it.text.length * 85));
  };

  const toggle = () => {
    if (playing) { stop(); return; }
    setPlaying(true);
    playAt(0);
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      <audio ref={audioRef} preload="none" onEnded={() => playAt(idxRef.current + 1)} onError={() => playDevice(idxRef.current)} />
      <button onClick={toggle} className="rounded-full border px-3 py-1 text-sm bg-white hover:bg-[#F7F3EB]" aria-label={label}>
        {playing ? `⏹ 停止朗读（第 ${idx + 1}/${items.length} 句）` : label}
      </button>
      <span className="text-[11px] text-gray-400">
        {items.some((i) => i.src) ? "有内置录音的句子用录音，其余用设备语音" : "全部为设备语音（内置录音缺失）"}
      </span>
    </span>
  );
}
