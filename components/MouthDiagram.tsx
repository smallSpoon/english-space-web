"use client";

import { useEffect, useRef, useState } from "react";
import { speakPhoneme } from "../lib/speak";

/**
 * Interactive SVG oral-cavity diagram (code-drawn, NOT a real photo/video).
 * Clean rewrite (2026-12-03, user principle: no more layered patches —
 * one coherent model, reset instead of stacking special cases).
 *
 * THE MODEL — one progress value drives every articulator:
 * - `arrive` 0..1: 0 = 准备 (neutral), 1 = 发声 (target), back toward 0 =
 *   收尾 (relaxed). Tongue, lips, jaw and teeth all read it; nothing has
 *   its own private flag.
 * - Tongue pose comes from the sound's own preset (neutral -> target,
 *   then a slide to presetTo when the sound has one: diphthong end or
 *   retroflex for /tr/ /dr/).
 * - Lips + jaw + teeth come from the sound's own data through ONE
 *   function (lipTarget): lipOpen (0 shut / 1 small / 2 open) sets the
 *   jaw; the lip target follows the articulation — bilabial-closed lips
 *   meet each other, round + shut lips leave a small round hole,
 *   labiodental (labial + friction) lower lip meets the upper teeth,
 *   otherwise the lower lip rides the jaw. Lip rounding is a smooth
 *   number (0 flat / 1 natural / 2 round), never a step.
 * - The diagram RESTS at the 发声 pose when the popup opens: the motion
 *   plays once (准备 -> 发声) and then holds, so the articulation is
 *   what you see — e.g. /m/ the two lip blobs visibly touch and stay
 *   touching. "再播一次" replays the motion; 收尾 is a manual step.
 *
 * View: sagittal (side) section, face to the left. Rotate/zoom are view
 * transforms only — they do not change the articulation data.
 */

type Pt = [number, number];
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const lerpPreset = (a: any, b: any, t: number) => ({
  tip: lerp(a.tip, b.tip, t),
  blade: lerp(a.blade, b.blade, t),
  dorsum: lerp(a.dorsum, b.dorsum, t),
});
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const AIRFLOW_LABEL: Record<string, string> = {
  vowel: "元音气流：声带震动，气流经口腔自由通过",
  burst: "塞音：先完全堵住气流，再突然松开爆破",
  friction: "擦音：留一条窄缝，气流挤过摩擦成声",
  nasal: "鼻音：口腔堵住，软腭下垂，气流改走鼻腔",
  approx: "近音：发音器官靠近但不堵住，气流从旁边通过",
};

// Jaw drop by lipOpen (0 shut / 1 small / 2 open). Rest jaw is 2.
// Range is deliberately wide (-18..16) so the teeth visibly move.
const JAW_BY_OPEN: Record<number, number> = { 0: -18, 1: 0, 2: 16 };
const JAW_REST = 2;

// Diphthong lip-rounding end values (audit-verified): the round target
// slides from the sound's own lipRound to this during 发声.
const DIPH_ROUND_END: Record<string, number> = {
  "ɔɪ": 0, "əʊ": 2, "aʊ": 2, "ʊə": 1, "eɪ": 0, "aɪ": 0,
};

// Lip shape from roundness: 0 = spread flat, 1 = natural, 2 = puckered.
const shapeFor = (r: number): { rx: number; ry: number } => {
  if (r <= 1) return { rx: 9 + (5 - 9) * r, ry: 2.5 + (5 - 2.5) * r };
  const t = r - 1;
  return { rx: 5 + (6.5 - 5) * t, ry: 5 + (6.5 - 5) * t };
};

type LipTarget = { cx: number; cy: number; jaw: number };
// Lower-lip target + jaw for this sound (before the arrive interpolation).
// Bilabial-closed: lips meet each other (6px overlap — one joined blob).
// Round + shut (/uː/ /w/): a small round hole stays open (8px gap).
// Labiodental (/f/ /v/: labial + friction): lower lip meets upper teeth.
// Otherwise the lower lip rides the jaw.
function lipTarget(sound: any): LipTarget {
  const open = sound.lipOpen ?? 1;
  const round = sound.lipRound ?? 1;
  if (open === 0 && round !== 2) return { cx: 30, cy: 104, jaw: JAW_BY_OPEN[0] };
  if (open === 0 && round === 2) return { cx: 30, cy: 121, jaw: JAW_BY_OPEN[0] };
  if (sound.preset === "labial" && sound.airflow === "friction") return { cx: 39, cy: 106, jaw: -4 };
  const jaw = JAW_BY_OPEN[open] ?? 0;
  return { cx: 30, cy: 130 + jaw, jaw };
}

export default function MouthDiagram({ sound, presets, autoPlay = false }: { sound: any; presets: Record<string, any>; autoPlay?: boolean }) {
  const target = presets[sound.preset] ?? presets.neutral;
  const neutral = presets.neutral;
  // Slide target: the sound's own presetTo — diphthong end vowel, or
  // retroflex for /tr/ /dr/. One rule for both, no per-kind special case.
  const endPreset = sound.presetTo ? presets[sound.presetTo] : null;

  const [step, setStep] = useState(0); // 0 准备 / 1 发声 / 2 收尾
  const [slide, setSlide] = useState(0); // slide progress during 发声
  const [blend, setBlend] = useState(0); // 0..1 neutral -> target
  const [relax, setRelax] = useState(0); // 0..1 target -> relaxed
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [rot, setRot] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [speakNote, setSpeakNote] = useState("");
  const timers = useRef<number[]>([]);
  const intervals = useRef<number[]>([]);

  // 发声阶段的停留时长按该音自己的气流类型定（不是所有音一个数）：
  // 塞音爆破短、擦音/鼻音/元音长、双元音最长（要滑完）。
  const holdMs = endPreset ? 1200 : sound.airflow === "burst" ? 600 : sound.airflow === "approx" ? 700 : sound.airflow === "nasal" ? 900 : sound.airflow === "friction" ? 900 : 1000;
  const prepMs = sound.airflow === "burst" ? 150 : 300; // 塞音准备短，贴合爆破时机

  const clearAll = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    intervals.current.forEach((t) => window.clearInterval(t));
    timers.current = [];
    intervals.current = [];
  };
  useEffect(() => () => { clearAll(); }, []);

  // 在 duration 内把一个 0..1 的进度从 from 播到 to，每 50ms 一帧。
  const animate = (setter: (v: number) => void, from: number, to: number, duration: number) => {
    const start = Date.now();
    const id = window.setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / duration);
      setter(from + (to - from) * p);
      if (p >= 1) window.clearInterval(id);
    }, 50);
    intervals.current.push(id);
  };

  // 时间线：准备 -> 发声，然后停在发声姿态慢慢看（不自动松回张开的
  // 样子——松回去就看不见发音时的嘴型了）。读音由点卡片的手势里已经
  // 触发（父组件 openSound 先读该音标本身），这里只播动画，不再重复
  // 发音——动画与那一声读音同步开始。
  const runTimeline = (fromStep = 0) => {
    clearAll();
    setPaused(false);
    setPlaying(true);
    if (fromStep === 0) {
      setStep(0); setBlend(0); setRelax(0); setSlide(0);
      timers.current.push(window.setTimeout(() => {
        setStep(1);
        animate(setBlend, 0, 1, sound.airflow === "burst" ? 200 : 400);
        if (endPreset) animate(setSlide, 0, 1, holdMs);
        timers.current.push(window.setTimeout(() => { setPlaying(false); }, 400 + holdMs));
      }, prepMs));
    } else if (fromStep === 1) {
      // 从发声阶段继续：摆到位后停住。
      animate(setBlend, blend, 1, 300);
      if (endPreset) animate(setSlide, slide, 1, Math.max(300, holdMs - 300));
      timers.current.push(window.setTimeout(() => { setPlaying(false); }, endPreset ? holdMs : 350));
    } else {
      setPlaying(false);
    }
  };

  // 打开弹层就自动开始，不用再点播放；换一个音标（sound.id 变）重新播。
  // 父组件用 key={sound.id} 挂载，换音 = 重新挂载，同样自动播。
  useEffect(() => {
    if (autoPlay) runTimeline(0);
    return () => { clearAll(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound.id, autoPlay]);

  const pause = () => { clearAll(); setPaused(true); setPlaying(false); };
  const resume = () => {
    setPaused(false);
    if (step === 2) { setPlaying(false); return; } // 已在收尾，继续 = 停着
    setPlaying(true);
    runTimeline(step);
  };

  // “再播一次”：是用户手势，先读该音标本身，再从头播动画，两者同步开始。
  const replay = () => {
    const r = speakPhoneme(sound.id);
    setSpeakNote(r.note);
    runTimeline(0);
  };

  // 手动点步骤：暂停自动播放，跳到该步的定格姿态。发声定格 = 滑完的
  // 姿态（和自动播完停住的样子一致）；收尾定格 = 放松回落。
  const jumpToStep = (i: number) => {
    clearAll();
    setPaused(true);
    setPlaying(false);
    setStep(i);
    setBlend(i === 1 ? 1 : 0);
    setRelax(i === 2 ? 1 : 0);
    setSlide(i === 1 && endPreset ? 1 : 0);
  };

  const onSpeak = () => {
    const r = speakPhoneme(sound.id);
    setSpeakNote(r.note);
  };

  const relaxed = {
    tip: [target.tip[0], target.tip[1] + 6] as Pt,
    blade: [target.blade[0], target.blade[1] + 8] as Pt,
    dorsum: [target.dorsum[0], target.dorsum[1] + 10] as Pt,
  };

  // 舌头姿态：准备=中立位；发声=中立→目标插值（有滑动目标再滑向终点）；
  // 收尾=目标→放松插值。舌位坐标全部来自该音自己的 preset。
  let pose = neutral;
  if (step === 1) {
    const arrived = lerpPreset(neutral, target, blend);
    pose = endPreset ? lerpPreset(arrived, endPreset, slide) : arrived;
  } else if (step === 2) {
    pose = lerpPreset(target, relaxed, relax);
  }

  // 嘴唇/下巴/牙齿：全部由同一个 arrive 进度驱动——
  // 准备 0 → 发声 blend → 收尾 1-relax。没有谁单独的开关。
  const arrive = step === 0 ? 0 : step === 1 ? blend : 1 - relax;
  const tgt = lipTarget(sound);
  // 唇圆度：双元音发声时从起点滑向终点值，其余音就是自己的值。
  const roundEnd = DIPH_ROUND_END[sound.id] ?? (sound.lipRound ?? 1);
  const roundNow = (sound.lipRound ?? 1) + (roundEnd - (sound.lipRound ?? 1)) * slide;
  const restShape = shapeFor(1);
  const targetShape = shapeFor(roundNow);
  const lipShape = {
    rx: restShape.rx + (targetShape.rx - restShape.rx) * arrive,
    ry: restShape.ry + (targetShape.ry - restShape.ry) * arrive,
  };
  const jawNow = JAW_REST + (tgt.jaw - JAW_REST) * arrive;
  const lowerLip = {
    cx: 30 + (tgt.cx - 30) * arrive,
    cy: 130 + JAW_REST + (tgt.cy - (130 + JAW_REST)) * arrive,
    rx: lipShape.rx,
    ry: lipShape.ry,
  };
  const roundWord = Math.round(roundNow) === 2 ? "收圆" : Math.round(roundNow) === 1 ? "自然" : "扁";
  // 软腭：只有发声阶段按该音的数据来（鼻音才下垂走鼻腔）。
  const velumDown = step === 1 && sound.velum === "down";
  // 声带：只有发声阶段、且该音是浊音时才震动；准备/收尾不震动。
  const voicingNow = step === 1 && sound.voicing;
  // 擦音气流箭头的起点：声门音 /h/ 的发音点在画布外（x=182），箭头改从
  // 声门附近沿口腔画向嘴唇；其余音从发音点起画。
  const isGlottal = (sound.point?.[0] ?? 0) > 160;
  // /l/ 是边音：气流从舌头两侧走，画两支小箭头夹住舌头。
  const isLateral = sound.id === "l";

  const stepLabel = ["准备：舌头回到中立位，摆好嘴型", "发声：舌头到达目标位置，气流通过", "收尾：舌头放松回落，准备下一个音"][step];

  return (
    <div>
      <div className="overflow-hidden rounded border bg-[#fffdf5]">
        <div style={{ transform: `rotate(${rot}deg) scale(${zoom})`, transformOrigin: "50% 55%", transition: "transform 0.3s" }}>
          <svg viewBox="0 0 200 180" className="w-full max-w-sm mx-auto block" role="img" aria-label={`/${sound.id}/ 口腔透视图`}>
            <defs>
              <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#2563eb" />
              </marker>
              <marker id="arrN" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#059669" />
              </marker>
            </defs>
            {/* head outline */}
            <path d="M28 62 C 55 28, 125 20, 160 42 C 185 58, 192 92, 186 122 C 180 152, 158 172, 128 175 L 62 175 C 42 158, 26 122, 28 92 Z"
              fill="#fdf6e3" stroke="#d8c9a3" strokeWidth="1.5" />
            {/* nasal passage */}
            <path d="M150 72 C 165 55, 178 48, 186 44" fill="none" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
            <text x="168" y="34" fontSize="8" fill="#64748b">鼻腔</text>
            {/* oral cavity */}
            <path d="M34 96 Q 90 66, 148 74 L 178 108 Q 186 138, 172 158 L 60 162 Q 38 140, 34 118 Z" fill="#ffffff" stroke="#e5d9b8" />
            {/* hard palate */}
            <path d="M36 94 Q 90 64, 146 72" fill="none" stroke="#b45309" strokeWidth="2" />
            <text x="86" y="58" fontSize="8" fill="#b45309">硬腭</text>
            {/* soft palate flap: up = raised (oral), down = lowered (nasal open) */}
            {velumDown ? (
              <path d="M146 72 Q 156 82, 154 96" fill="none" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />
            ) : (
              <path d="M146 72 Q 158 70, 166 76" fill="none" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />
            )}
            <text x="150" y="66" fontSize="8" fill="#b45309">软腭{velumDown ? "下垂" : "抬起"}</text>
            {/* teeth: upper fixed, lower rides the jaw */}
            <rect x="36" y="94" width="16" height="10" rx="2" fill="#fff" stroke="#94a3b8" />
            <rect x="36" y={126 + jawNow} width="16" height="10" rx="2" fill="#fff" stroke="#94a3b8" />
            <text x="30" y="88" fontSize="8" fill="#64748b">牙齿</text>
            {/* lips: upper fixed in place, shape follows rounding; lower
                rises/falls with arrive — closed lips visibly meet. */}
            <ellipse cx="30" cy="100" rx={lipShape.rx} ry={lipShape.ry} fill="#f3c1b8" stroke="#d69a8f" />
            <ellipse cx={lowerLip.cx} cy={lowerLip.cy} rx={lowerLip.rx} ry={lowerLip.ry} fill="#f3c1b8" stroke="#d69a8f" />
            <text x="8" y="118" fontSize="8" fill="#64748b">唇{roundWord}</text>
            {/* tongue: base -> dorsum -> blade -> tip, then underside back */}
            <path
              d={`M 176 160 C 160 156, ${pose.dorsum[0]} ${pose.dorsum[1] + 14}, ${pose.blade[0]} ${pose.blade[1] + 8} L ${pose.tip[0]} ${pose.tip[1]} Q ${pose.blade[0] - 4} ${pose.blade[1] - 6}, ${pose.dorsum[0]} ${pose.dorsum[1]} Q 168 128, 176 160 Z`}
              fill="#f2a49b" stroke="#c96a5e" strokeWidth="1.5"
              style={{ transition: "d 0.4s" }}
            />
            <circle cx={pose.tip[0]} cy={pose.tip[1]} r="3" fill="#c9a227" />
            <text x={pose.tip[0] - 22} y={pose.tip[1] - 6} fontSize="8" fill="#8a6d00">舌尖</text>
            <text x={pose.dorsum[0] - 6} y={pose.dorsum[1] + 26} fontSize="8" fill="#8a6d00">舌根/舌面</text>
            {/* articulation point: only highlighted while sounding */}
            <circle cx={sound.point[0]} cy={sound.point[1]} r={step === 1 ? 5 : 4} fill="none" stroke="#dc2626" strokeWidth="2" opacity={step === 1 ? 1 : 0.45} />
            <circle cx={sound.point[0]} cy={sound.point[1]} r="1.5" fill="#dc2626" opacity={step === 1 ? 1 : 0.45} />
            <text x={sound.point[0] - 10} y={sound.point[1] - 10} fontSize="8" fill="#dc2626">发音点</text>
            {/* airflow arrows: only during 发声 (step 1), fading in as the
                tongue arrives; nothing flows while preparing or finishing. */}
            {step === 1 && sound.airflow === "nasal" && (
              <path d="M176 140 C 172 110, 160 84, 168 52" fill="none" stroke="#059669" strokeWidth="2" strokeDasharray="5 3" markerEnd="url(#arrN)" opacity={0.4 + 0.6 * blend} />
            )}
            {step === 1 && sound.airflow === "vowel" && (
              <path d="M178 142 C 140 140, 90 132, 44 112" fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="5 3" markerEnd="url(#arr)" opacity={0.4 + 0.6 * blend} />
            )}
            {step === 1 && sound.airflow === "burst" && (
              <path d={`M ${sound.point[0] + 26} ${sound.point[1] + 18} L ${sound.point[0] + 4} ${sound.point[1] + 2}`} stroke="#2563eb" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arr)" opacity={0.4 + 0.6 * blend} />
            )}
            {step === 1 && sound.airflow === "friction" && isGlottal && (
              <path d="M 172 144 C 140 142, 90 134, 48 114" fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="5 3" markerEnd="url(#arr)" opacity={0.4 + 0.6 * blend} />
            )}
            {step === 1 && sound.airflow === "approx" && isLateral && (
              <g opacity={0.4 + 0.6 * blend}>
                <path d={`M ${pose.tip[0] - 8} ${pose.tip[1] - 12} Q ${pose.tip[0] + 10} ${pose.tip[1] - 16}, ${pose.tip[0] + 24} ${pose.tip[1] - 10}`} fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arr)" />
                <path d={`M ${pose.blade[0] - 6} ${pose.blade[1] + 16} Q ${pose.blade[0] + 12} ${pose.blade[1] + 20}, ${pose.blade[0] + 26} ${pose.blade[1] + 14}`} fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arr)" />
              </g>
            )}
            {step === 1 && (sound.airflow === "friction" || sound.airflow === "approx") && !isGlottal && !isLateral && (
              <path d={`M ${sound.point[0] + 30} ${sound.point[1] + 6} q 6 -6, 12 0 q 6 6, 12 0`} fill="none" stroke="#2563eb" strokeWidth="2" markerEnd="url(#arr)" opacity={0.4 + 0.6 * blend} />
            )}
            <text x="118" y="172" fontSize="8" fill="#2563eb">气流：{sound.airflow}{step === 1 ? "（发声中）" : "（未发声）"}</text>
            {/* vocal folds: vibrate only while sounding and only if voiced */}
            <g>
              <line x1="172" y1="146" x2="186" y2="142" stroke={voicingNow ? "#dc2626" : "#94a3b8"} strokeWidth="2" />
              <line x1="172" y1="152" x2="186" y2="156" stroke={voicingNow ? "#dc2626" : "#94a3b8"} strokeWidth="2" />
              {voicingNow && (
                <path d="M168 140 q 3 4, 0 8 q -3 4, 0 8" fill="none" stroke="#dc2626" strokeWidth="1.5" />
              )}
            </g>
            <text x="150" y="168" fontSize="8" fill={voicingNow ? "#dc2626" : "#64748b"}>
              声带{step === 1 ? (sound.voicing ? "震动" : "不震动") : "静息"}
            </text>
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-2 text-xs items-center">
        <button onClick={replay} className="rounded-full border px-3 py-1 bg-white">↻ 再播一次（读音标 + 重播动画）</button>
        {paused ? (
          <button onClick={resume} className="rounded-full border px-3 py-1 bg-white">▶ 继续</button>
        ) : (
          <button onClick={pause} className="rounded-full border px-3 py-1 bg-white" disabled={!playing && step === 0}>⏸ 暂停</button>
        )}
        <button onClick={onSpeak} className="rounded-full border px-3 py-1 bg-white">🔊 点图读 /{sound.id}/ 本身</button>
        <label className="flex items-center gap-1">
          旋转
          <input type="range" min={-30} max={30} value={rot} onChange={(e) => setRot(Number(e.target.value))} className="w-16" />
          {rot}°
        </label>
        <label className="flex items-center gap-1">
          缩放
          <input type="range" min={1} max={1.8} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-16" />
          {zoom.toFixed(1)}×
        </label>
        <button onClick={() => { setRot(0); setZoom(1); }} className="text-gray-400 underline underline-offset-2">复位视图</button>
      </div>
      <div className="flex gap-1 mt-2 text-xs flex-wrap">
        {["准备", "发声", "收尾"].map((s, i) => (
          <button
            key={s}
            onClick={() => jumpToStep(i)}
            className={`rounded-full border px-3 py-1 ${step === i ? "bg-black text-white" : "bg-white"}`}
          >
            {i + 1} · {s}
          </button>
        ))}
        <span className="self-center text-gray-500 ml-1">{stepLabel}{playing ? " · 播放中…" : paused ? " · 已暂停。" : step === 1 ? " · 停在发声姿态，可以慢慢看。" : step === 2 ? " · 收尾姿态（放松）。" : ""}</span>
      </div>
      <p className="mt-1 text-[11px] leading-4 text-gray-400">代码画的 SVG 侧面剖面示意（脸朝左），非真人照片；准备/收尾姿态与滑动终点为按音类给出的通用示意。</p>

      <div className="mt-2 text-xs space-y-0.5">
        <p><span className="text-gray-500">舌位标注：</span>{sound.pointLabel}</p>
        <p><span className="text-gray-500">唇形：</span>{roundWord}（唇圆 {sound.lipRound} · 唇开 {sound.lipOpen}）；<span className="text-gray-500">软腭：</span>{velumDown ? "下垂，气流走鼻腔" : "抬起，气流走口腔"}；<span className="text-gray-500">声带：</span>{sound.voicing ? "震动（浊音）" : "不震动（清音）"}</p>
        <p><span className="text-gray-500">气流走向：</span>{AIRFLOW_LABEL[sound.airflow] ?? sound.airflow}</p>
        {endPreset && <p className="text-xs text-gray-500">滑动：发声阶段舌头从起点滑向终点（终点按音类给出的通用示意：{sound.presetTo}），动画里可看到舌头移动。</p>}
        <p><span className="text-gray-500">发音步骤：</span>{(sound.steps ?? []).map((s: string, i: number) => `${i + 1}. ${s}`).join(" ")}</p>
        {speakNote && <p className="text-xs text-gray-500" role="status">{speakNote}当前仍是浏览器语音，音高/音质与原空间内置录音不完全一致，内置录音待迁移。</p>}
      </div>
    </div>
  );
}
