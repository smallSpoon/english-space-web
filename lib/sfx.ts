// 飞走音效（2026-12-02 用户要求）：用 Web Audio API 现场合成，不用
// 下载音频文件、没有版权和加载问题。浏览器要求音频上下文由用户手势
// 触发——双击词本身就是手势，第一次调用时创建并 resume，之后复用。
// 合成失败不抛错、不影响游戏，只是不出声。
// （2026-12-03 修手机无声：iOS 上 AudioContext 新建时是 suspended，
// resume 是异步的，fire-and-forget 的 resume + 立刻按 currentTime
// 排期会被 iOS 直接丢掉。所以 unlockAudio 必须由手势里同步调，
// playFlyAway 内部也先等到 running 再排期。）
//
// 消失有三种方式（2026-12-02 用户要求），每次双击随机一种，每种
// 配自己的声音——之前四段全叠在一起不好听，拆开才干净：
//   1. 无头飞机：唰的风声 + 俯冲哨音 + 撞 4 下的咚咚声，直线横冲；
//   2. 爆炸：只有 boom 一声（低频下坠 + 噪声碎片）；
//   3. 苍蝇：嗡嗡嗡多绕一圈、左右耳边转、更惹人讨厌的嗡嗡声。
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
    return ctx;
  } catch {
    return null;
  }
}

// iOS 解锁音频（2026-12-03 修手机无声）：AudioContext 新建时是
// suspended，resume 是异步的；必须由点击手势里同步调用才真正
// 解锁，脱离手势的 resume 不生效。失败静默，不影响游戏。
export async function unlockAudio(): Promise<void> {
  try {
    const ac = audioCtx();
    if (!ac) return;
    if (ac.state === "suspended") await ac.resume();
  } catch {
    // 静默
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

// 爆炸声（boom 方式专用）：正弦从 base 掉到 38Hz（0.35 秒）+ 低通噪声碎片（0.25 秒），再加开头一声脆响；
// 音量给足，要够强烈（2026-12-02 用户要求：爆炸声再强烈一点）。
function playBoom(ac: AudioContext, t0: number, base: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(base, t0);
  osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.32);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.9, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.37);

  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 600;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.55, t0);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
  src.connect(lp).connect(ng).connect(ac.destination);
  src.start(t0);
  src.stop(t0 + 0.27);

  // 开头的脆响：一点高频碎裂噪声，炸开那一下更脆。
  const crack = ac.createBufferSource();
  crack.buffer = getNoise(ac);
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 1500;
  const cg = ac.createGain();
  cg.gain.setValueAtTime(0.3, t0);
  cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
  crack.connect(hp).connect(cg).connect(ac.destination);
  crack.start(t0);
  crack.stop(t0 + 0.08);
}

// 撞一下的咚声（无头飞机方式）：低频正弦下坠 + 一点闷响噪声，短促有力。
function playThud(ac: AudioContext, t0: number, base: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(base, t0);
  osc.frequency.exponentialRampToValueAtTime(45, t0 + 0.11);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.55, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.15);

  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 320;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.22, t0);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
  src.connect(bp).connect(ng).connect(ac.destination);
  src.start(t0);
  src.stop(t0 + 0.07);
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

// 苍蝇嗡嗡声（苍蝇方式专用）：锯齿波嗡嗡声；音高每 40–90ms 随机
// 跳一次（更躁），翅膀扑腾更快（约 30Hz）；声像用 1Hz 正弦来回
// 扫，多绕一圈，左耳→右耳→左耳，像苍蝇绕着脑袋飞；再加一个微
// 微跑调的第二只嗡嗡声，两个声音打架、更惹人讨厌。
function flyBuzz(ac: AudioContext, t0: number, dur: number, baseFreq: number): void {
  const osc = ac.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(baseFreq, t0);
  let t = t0 + 0.04;
  while (t < t0 + dur) {
    osc.frequency.setValueAtTime(baseFreq * (0.8 + Math.random() * 0.5), t);
    t += 0.04 + Math.random() * 0.05;
  }
  // 第二只苍蝇：音高偏高 3%，跟第一只打架、嗡嗡声更躁。
  const osc2 = ac.createOscillator();
  osc2.type = "sawtooth";
  osc2.frequency.value = baseFreq * 1.03;
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1100; // 滤掉刺耳的高频毛刺
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.24, t0 + 0.1);
  g.gain.setValueAtTime(0.24, t0 + dur * 0.75);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const trem = ac.createOscillator();
  trem.frequency.value = 30; // 翅膀扑腾更快
  const tremGain = ac.createGain();
  tremGain.gain.value = 0.09;
  trem.connect(tremGain).connect(g.gain);

  const pan = typeof ac.createStereoPanner === "function" ? ac.createStereoPanner() : null;
  let panLfo: OscillatorNode | null = null;
  if (pan) {
    panLfo = ac.createOscillator();
    panLfo.frequency.value = 1.0; // 绕圈：声像来回扫，多绕一圈
    const panDepth = ac.createGain();
    panDepth.gain.value = 0.9;
    panLfo.connect(panDepth).connect(pan.pan);
  }
  osc.connect(lp).connect(g);
  osc2.connect(lp);
  if (pan) g.connect(pan).connect(ac.destination);
  else g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
  osc2.start(t0);
  osc2.stop(t0 + dur);
  trem.start(t0);
  trem.stop(t0 + dur);
  if (panLfo) {
    panLfo.start(t0);
    panLfo.stop(t0 + dur);
  }
}

export type FlySoundMode = "plane" | "boom" | "fly";

// 打字机按键音（2026-12-03 用户要求：听写区每打一个字母出打字机音效）。
// 现场合成：短促的机械“嗒”——带通噪声碎响 + 低频木质闷响，0.06 秒、
// 音量克制，不盖过朗读。失败静默，不影响打字。
export async function playTypewriterKey(): Promise<void> {
  try {
    await unlockAudio();
  } catch {
    return;
  }
  const ac = ctx;
  if (!ac || ac.state !== "running") return;
  try {
    const t0 = ac.currentTime;
    // 机械碎响：白噪声过带通（约 2400Hz），0.045 秒衰完。
    const src = ac.createBufferSource();
    src.buffer = getNoise(ac);
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2400;
    bp.Q.value = 1.1;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.28, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
    src.connect(bp).connect(g).connect(ac.destination);
    src.start(t0);
    src.stop(t0 + 0.05);
    // 低频闷响：正弦 160Hz → 90Hz，0.06 秒。
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(160, t0);
    osc.frequency.exponentialRampToValueAtTime(90, t0 + 0.05);
    const og = ac.createGain();
    og.gain.setValueAtTime(0.22, t0);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
    osc.connect(og).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.07);
  } catch {
    // 静默
  }
}

// 一次飞走的音效，按消失方式各配一种声音。dur 跟飞走动画同长；
// level 决定音高（A1 最低沉、C2 最尖亮）。
export async function playFlyAway(dur = 0.6, level = "B1", mode: FlySoundMode = "boom"): Promise<void> {
  // 先等 context 真正 running 再排期：iOS 上 suspended 时按
  // currentTime 排的声音会被直接丢掉，所以绝不在 suspended 时排期。
  try {
    await unlockAudio();
  } catch {
    return;
  }
  const ac = ctx;
  if (!ac || ac.state !== "running") return;
  try {
    const idx = levelIndex(level);
    const t0 = ac.currentTime;
    if (mode === "plane") {
      playWhoosh(ac, t0, dur, 350 + idx * 90, 1800 + idx * 400);
      playWhistle(ac, t0, dur, 900 + idx * 150);
      // 撞 4 下：咚声卡在动画的撞点上（20/38/56/74% 处）。
      for (const f of [0.2, 0.38, 0.56, 0.74]) playThud(ac, t0 + dur * f, 130 + idx * 12);
    } else if (mode === "boom") {
      playBoom(ac, t0, 130 + idx * 12);
    } else {
      flyBuzz(ac, t0, dur, 160 + idx * 20);
    }
  } catch {
    // 音效失败不影响游戏
  }
}
