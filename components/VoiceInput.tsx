"use client";

import { useRef, useState } from "react";

// Port of the original space's MicButton / VoiceTextarea / VoiceInput
// (client/src/voice.tsx): Web Speech API speech-to-text, results are
// appended to the field and remain editable. Honest failure notes are
// shown inline; nothing is faked when recognition is unavailable.

function getCtor(): (new () => {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
}) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as never;
}

export function speechInputSupported(): boolean {
  return getCtor() !== null;
}

function appendText(old: string, add: string): string {
  const base = old.trimEnd();
  return base ? `${base} ${add}` : add;
}

export function MicButton({ onText, lang = "zh-CN" }: { onText: (t: string) => void; lang?: string }) {
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState("");
  const recRef = useRef<ReturnType<typeof getCtor> extends infer T ? T : never>(null);

  const toggle = () => {
    if (listening) {
      try { (recRef.current as unknown as { stop: () => void } | null)?.stop(); } catch { /* done */ }
      setListening(false);
      return;
    }
    const Ctor = getCtor();
    if (!Ctor) {
      setNote("此设备或浏览器不支持语音识别（需要支持 Web Speech API 的浏览器，如 Chrome / Edge），请改用打字输入。");
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = lang;
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (e) => {
        let txt = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r && r.isFinal) txt += r[0]?.transcript ?? "";
        }
        if (txt.trim()) onText(txt.trim());
      };
      rec.onerror = (e) => {
        setListening(false);
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          setNote("麦克风权限没拿到，语音输入启动失败，请改用打字输入。");
        } else if (e.error === "no-speech") {
          setNote("没有听到声音，语音识别已停下；可以再试一次，或改用打字。");
        } else {
          setNote("语音识别这次没成功（可能网络或浏览器限制），请再试一次，或改用打字输入。");
        }
      };
      rec.onend = () => setListening(false);
      recRef.current = rec as never;
      setNote("");
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setNote("语音识别启动失败，请改用打字输入。");
    }
  };

  return (
    <span className="mt-1.5 block">
      <button
        type="button"
        onClick={toggle}
        aria-label={listening ? "停止语音输入" : "语音输入：点一下开始说话，识别后自动填入，可再编辑"}
        aria-pressed={listening}
        className={`rounded-full px-3 py-1 text-xs font-bold ${listening ? "bg-[#C8432B] text-white" : "border border-gray-300 bg-white"}`}
      >
        {listening ? "⏹ 正在听…说完点这里停" : "🎙 语音输入"}
      </button>
      {note && <span className="mt-1 block text-xs leading-relaxed text-[#C8432B]">{note}</span>}
    </span>
  );
}

export function VoiceTextarea({
  value,
  onValueChange,
  ariaLabel,
  rows = 3,
  placeholder,
  className,
  lang = "zh-CN",
}: {
  value: string;
  onValueChange: (v: string) => void;
  ariaLabel: string;
  rows?: number;
  placeholder?: string;
  className?: string;
  lang?: string;
}) {
  return (
    <span className="block">
      <textarea aria-label={ariaLabel} value={value} onChange={(e) => onValueChange(e.target.value)} rows={rows} placeholder={placeholder} className={className} />
      <MicButton lang={lang} onText={(t) => onValueChange(appendText(value, t))} />
    </span>
  );
}

export function VoiceInput({
  value,
  onValueChange,
  ariaLabel,
  placeholder,
  className,
  lang = "zh-CN",
}: {
  value: string;
  onValueChange: (v: string) => void;
  ariaLabel: string;
  placeholder?: string;
  className?: string;
  lang?: string;
}) {
  return (
    <span className="block">
      <input aria-label={ariaLabel} value={value} onChange={(e) => onValueChange(e.target.value)} placeholder={placeholder} className={className} />
      <MicButton lang={lang} onText={(t) => onValueChange(appendText(value, t))} />
    </span>
  );
}
