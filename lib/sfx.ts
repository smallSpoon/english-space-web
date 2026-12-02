// 飞走音效（2026-12-02 用户要求）：用 Web Audio API 现场合成，不用
// 下载音频文件、没有版权和加载问题。浏览器要求音频上下文由用户手势
// 触发——双击词本身就是手势，第一次调用时创建并 resume，之后复用。
// 合成失败不抛错、不影响游戏，只是不出声。
//
// 消失有三种方式（2026-12-02 用户要求），每次双击随机一种，每种
// 配自己的声音——之前四段全叠在一起不好听，拆开才干净：
//   1. 无头飞机：唰的风声 + 俯冲哨音，直线横冲；
//   2. 爆炸：只有 boom 一声（低频下坠 + 噪声碎片）；
//   3. 苍蝇：嗡嗡嗡绕圈、左右耳边转、很惹人讨厌的嗡嗡声。
// 等级越高音越尖越亮（A1 最低沉、C2 最尖亮）。
let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

function audioCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// 共用 1 秒白噪声，免得每次现造。
function getNoise(ac: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

function levelIndex(level: string): number {
  const i = LEVEL_ORDER.indexOf(level);
  return i < 0 ? 2 : i; // 未知等级按 B1
}

// 爆炸声（boom 方式专用）：正弦从 base 掉到 38Hz（0.3 秒）+ 低通噪声碎片（0.18 秒）。
function playBoom(ac: AudioContext, t0: number, base: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(base, t0);
  osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.28);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.6, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.32);

  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 800;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.4, t0);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
  src.connect(lp).connect(ng).connect(ac.destination);
  src.start(t0);
  src.stop(t0 + 0.2);
}

// 唰的风声（无头飞机方式）：白噪声过带通滤波器、频率从 f0 扫到 f1，先轻后响。
function playWhoosh(ac: AudioContext, t0: number, dur: number, f0: number, f1: number): void {
  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  src.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(f0, t0);
  bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.85);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.45, t0 + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp).connect(g).connect(ac.destination);
  src.start(t0);
  src.stop(t0 + dur);
}

// 俯冲哨音（无头飞机方式）：正弦从高往低掉，像飞机俯冲。
function playWhistle(ac: AudioContext, t0: number, dur: number, f0: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(f0, t0);
  osc.frequency.exponentialRampToValueAtTime(240, t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.12, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

// 苍蝇嗡嗡声（苍蝇方式专用）：锯齿波嗡嗡声；音高每 60–120ms 随机
// 跳一次，翅膀扑腾（约 24Hz 颤动）；声像用 0.6Hz 正弦来回扫，
// 左耳→右耳→左耳，像苍蝇绕着脑袋飞，很惹人讨厌。
function flyBuzz(ac: AudioContext, t0: number, dur: number, baseFreq: number): void {
  const osc = ac.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(baseFreq, t0);
  let t = t0 + 0.06;
  while (t < t0 + dur) {
    osc.frequency.setValueAtTime(baseFreq * (0.85 + Math.random() * 0.4), t);
    t += 0.06 + Math.random() * 0.06;
  }
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1100; // 滤掉刺耳的高频毛刺
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.1);
  g.gain.setValueAtTime(0.18, t0 + dur * 0.75);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const trem = ac.createOscillator();
  trem.frequency.value = 24; // 翅膀扑腾
  const tremGain = ac.createGain();
  tremGain.gain.value = 0.07;
  trem.connect(tremGain).connect(g.gain);

  const pan = typeof ac.createStereoPanner === "function" ? ac.createStereoPanner() : null;
  let panLfo: OscillatorNode | null = null;
  if (pan) {
    panLfo = ac.createOscillator();
    panLfo.frequency.value = 0.6; // 绕圈：声像来回扫
    const panDepth = ac.createGain();
    panDepth.gain.value = 0.9;
    panLfo.connect(panDepth).connect(pan.pan);
  }
  osc.connect(lp).connect(g);
  if (pan) g.connect(pan).connect(ac.destination);
  else g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
  trem.start(t0);
  trem.stop(t0 + dur);
  if (panLfo) {
    panLfo.start(t0);
    panLfo.stop(t0 + dur);
  }
}

export type FlySoundMode = "plane" | "boom" | "fly";

// 一次飞走的音效，按消失方式各配一种声音。dur 跟飞走动画同长；
// level 决定音高（A1 最低沉、C2 最尖亮）。
export function playFlyAway(dur = 0.6, level = "B1", mode: FlySoundMode = "boom"): void {
  const ac = audioCtx();
  if (!ac) return;
  try {
    const idx = levelIndex(level);
    const t0 = ac.currentTime;
    if (mode === "plane") {
      playWhoosh(ac, t0, dur, 350 + idx * 90, 1800 + idx * 400);
      playWhistle(ac, t0, dur, 900 + idx * 150);
    } else if (mode === "boom") {
      playBoom(ac, t0, 130 + idx * 12);
    } else {
      flyBuzz(ac, t0, dur, 160 + idx * 20);
    }
  } catch {
    // 音效失败不影响游戏
  }
}
