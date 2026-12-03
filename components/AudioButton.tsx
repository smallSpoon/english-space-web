"use client";

import { useRef, useState } from "react";
import { speakText } from "../lib/speak";

// Playback that prefers the built-in recording (Supabase Storage URL)
// and falls back to the device voice — always labelled so the user can
// tell which one they are hearing. Built-in audio exists only for
// sentences the daily pipeline has synthesised; everything older still
// falls back (see README "音频现状").
//
// 点开发音、再点停止、再点发音（2026-12-03 用户要求）：同一个按钮就是
// 开关——播着的时候点一下立刻停（不等播完），停了再点从头再播。
// 长句和全文朗读都走这个按钮，所以一处改、全站都生效。以前设备语音
// 那条路没有停：点一下只是重新从头读（speakText 内部先 cancel 再读），
// 读完才停，太吵；现在点一下就是停。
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
  // 当前在播的是哪一路（内置录音 / 设备语音 / 没在播）：停的时候两路
  // 都要停；录音出错时，只有还在播录音才改状态，不动设备语音那路。
  const modeRef = useRef<"audio" | "tts" | null>(null);
  // 设备语音的 onend 在个别浏览器上不可靠，用一个宽裕的定时器当
  // 兜底（播完还没收到 onend 就把“播放中”收掉）；停、自然结束、
  // 再点时都先清掉它，免得它事后乱改状态。
  const timerRef = useRef<number | null>(null);
  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // 立刻停（不等播完）：两路都停，录音回到开头（再点从头播，不续播）。
  const stopPlayback = () => {
    clearTimer();
    modeRef.current = null;
    try {
      const el = audioRef.current;
      if (el) { el.pause(); el.currentTime = 0; }
    } catch { /* noop */ }
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
    setPlaying(false);
  };

  // 设备语音那路：onend 到了就收掉“播放中”；onend 万一没来，
  // 宽裕的定时器兜底。开始前先清掉旧的定时器。
  const startTTS = () => {
    clearTimer();
    modeRef.current = "tts";
    const ok = speakText(text, rate, () => {
      clearTimer();
      modeRef.current = null;
      setPlaying(false);
    });
    if (!ok) {
      modeRef.current = null;
      setPlaying(false);
      setNote("这次没能播放出声音（设备语音不可用）。");
      return;
    }
    setPlaying(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (modeRef.current === "tts") {
        modeRef.current = null;
        setPlaying(false);
      }
    }, Math.max(2000, text.length * 120));
  };

  const toggle = () => {
    if (playing) { stopPlayback(); return; }
    if (src) {
      const el = audioRef.current;
      if (!el) { startTTS(); return; }
      modeRef.current = "audio";
      el.playbackRate = 1;
      el.play().then(() => {
        if (!el.paused) setPlaying(true);
      }).catch(() => {
        setNote("内置录音播放失败，已退回设备语音。");
        startTTS();
      });
      return;
    }
    startTTS();
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      {src && <audio ref={audioRef} src={src} preload="none" onEnded={() => { if (modeRef.current === "audio") { modeRef.current = null; setPlaying(false); } }} onError={() => { if (modeRef.current === "audio") { modeRef.current = null; setPlaying(false); setNote("内置录音播放失败，已退回设备语音。"); } }} />}
      <button onClick={toggle} className="rounded-full border px-3 py-1 text-sm bg-white hover:bg-[#F7F3EB]" aria-label={playing ? "停止" : label}>
        {playing ? "⏹ 停止" : label}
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
