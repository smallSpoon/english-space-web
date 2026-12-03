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
// （2026-12-03 用户要求：三个音效再增强）爆炸再加一层：低音炮
// （正弦 70→28Hz）+ 碎片噪声更响更久 + 脆响更脆，炸得更实。
function playBoom(ac: AudioContext, t0: number, base: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(base, t0);
  osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.32);
  const g = ac.createGain();
  g.gain.setValueAtTime(1.0, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.42);

  // 低音炮：更低的正弦下坠，胸口能感觉到的那一下。
  const sub = ac.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(70, t0);
  sub.frequency.exponentialRampToValueAtTime(28, t0 + 0.38);
  const sg = ac.createGain();
  sg.gain.setValueAtTime(0.7, t0);
  sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
  sub.connect(sg).connect(ac.destination);
  sub.start(t0);
  sub.stop(t0 + 0.42);

  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 900;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.75, t0);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
  src.connect(lp).connect(ng).connect(ac.destination);
  src.start(t0);
  src.stop(t0 + 0.37);

  // 开头的脆响：一点高频碎裂噪声，炸开那一下更脆。
  const crack = ac.createBufferSource();
  crack.buffer = getNoise(ac);
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 1200;
  const cg = ac.createGain();
  cg.gain.setValueAtTime(0.5, t0);
  cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
  crack.connect(hp).connect(cg).connect(ac.destination);
  crack.start(t0);
  crack.stop(t0 + 0.11);
}

// 撞一下的咚声（无头飞机方式）：低频正弦下坠 + 一点闷响噪声，短促有力。
// （2026-12-03 用户要求：三个音效再增强）咚声更重：主音更响，
// 再加开头一下短促的撞击脆响，每撞一下都结结实实。
function playThud(ac: AudioContext, t0: number, base: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(base, t0);
  osc.frequency.exponentialRampToValueAtTime(45, t0 + 0.11);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.8, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.17);

  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 320;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.35, t0);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
  src.connect(bp).connect(ng).connect(ac.destination);
  src.start(t0);
  src.stop(t0 + 0.08);

  // 撞击脆响：撞上的那一下先“啪”一声，再“咚”。
  const snap = ac.createBufferSource();
  snap.buffer = getNoise(ac);
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 900;
  const sng = ac.createGain();
  sng.gain.setValueAtTime(0.4, t0);
  sng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
  snap.connect(hp).connect(sng).connect(ac.destination);
  snap.start(t0);
  snap.stop(t0 + 0.06);
}

// 唰的风声（无头飞机方式）：白噪声过带通滤波器、频率从 f0 扫到 f1，先轻后响。
// （2026-12-03 用户要求：三个音效再增强）风声更猛：扫得更宽、
// 响得更足，再加一层高八度的风声，空气感更强。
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
  g.gain.exponentialRampToValueAtTime(0.65, t0 + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp).connect(g).connect(ac.destination);
  src.start(t0);
  src.stop(t0 + dur);

  // 第二层风声：高八度、轻一点，唰起来更有空气撕开的感觉。
  const src2 = ac.createBufferSource();
  src2.buffer = getNoise(ac);
  src2.loop = true;
  const bp2 = ac.createBiquadFilter();
  bp2.type = "bandpass";
  bp2.Q.value = 1.0;
  bp2.frequency.setValueAtTime(f0 * 2, t0);
  bp2.frequency.exponentialRampToValueAtTime(f1 * 2, t0 + dur * 0.85);
  const g2 = ac.createGain();
  g2.gain.setValueAtTime(0.0001, t0);
  g2.gain.exponentialRampToValueAtTime(0.3, t0 + dur * 0.4);
  g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src2.connect(bp2).connect(g2).connect(ac.destination);
  src2.start(t0);
  src2.stop(t0 + dur);
}

// 俯冲哨音（无头飞机方式）：正弦从高往低掉，像飞机俯冲。
// （2026-12-03 用户要求：三个音效再增强）哨音更响、掉得更狠：
// 起音更高、落音更低，俯冲感更强。
function playWhistle(ac: AudioContext, t0: number, dur: number, f0: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(f0, t0);
  osc.frequency.exponentialRampToValueAtTime(180, t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.28, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

// 苍蝇嗡嗡声（苍蝇方式专用）：锯齿波嗡嗡声；音高每 20–50ms 随机
// 跳一次（更躁），翅膀扑腾更快（约 55Hz）；声像用 1.6Hz 正弦来回
// 扫，多绕一圈，左耳→右耳→左耳，像苍蝇绕着脑袋飞；四只苍蝇
// 一起打架（音高各偏一点），嗡嗡声更乱更躁。
// （2026-12-03 用户要求：三个音效再增强）嗡嗡声更躁：再加第三只
// 苍蝇（三只打架）、音量更大、音高跳得更 wild、翅膀扑腾更快、
// 绕圈转得更快，耳边嗡嗡嗡停不下来。
function flyBuzz(ac: AudioContext, t0: number, dur: number, baseFreq: number): void {
  const osc = ac.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(baseFreq, t0);
  let t = t0 + 0.03;
  while (t < t0 + dur) {
    osc.frequency.setValueAtTime(baseFreq * (0.7 + Math.random() * 0.7), t);
    t += 0.03 + Math.random() * 0.04;
  }
  // 第二只苍蝇：音高偏高 3%，跟第一只打架、嗡嗡声更躁。
  const osc2 = ac.createOscillator();
  osc2.type = "sawtooth";
  osc2.frequency.value = baseFreq * 1.03;
  // 第三只苍蝇：音高偏低 4%，三只一起打架、更乱更躁。
  const osc3 = ac.createOscillator();
  osc3.type = "sawtooth";
  osc3.frequency.value = baseFreq * 0.96;
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1100; // 滤掉刺耳的高频毛刺
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.1);
  g.gain.setValueAtTime(0.35, t0 + dur * 0.75);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const trem = ac.createOscillator();
  trem.frequency.value = 42; // 翅膀扑腾更快
  const tremGain = ac.createGain();
  tremGain.gain.value = 0.13;
  trem.connect(tremGain).connect(g.gain);

  const pan = typeof ac.createStereoPanner === "function" ? ac.createStereoPanner() : null;
  let panLfo: OscillatorNode | null = null;
  if (pan) {
    panLfo = ac.createOscillator();
    panLfo.frequency.value = 1.6; // 绕圈更快：声像来回扫，多绕几圈
    const panDepth = ac.createGain();
    panDepth.gain.value = 0.9;
    panLfo.connect(panDepth).connect(pan.pan);
  }
  osc.connect(lp).connect(g);
  osc2.connect(lp);
  osc3.connect(lp);
  if (pan) g.connect(pan).connect(ac.destination);
  else g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
  osc2.start(t0);
  osc2.stop(t0 + dur);
  osc3.start(t0);
  osc3.stop(t0 + dur);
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
      playWhoosh(ac, t0, dur, 350 + idx * 90, 2200 + idx * 500);
      playWhistle(ac, t0, dur, 1100 + idx * 180);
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

// 弹珠弹一下的声音（玩一玩拖词弹回原位专用）：像小孩子很用力把
// 弹珠丢下地上——清脆有力的一声“叮”，但不刺耳。基音纯正弦
// （1100Hz 起，比最早的 2000Hz 低一档、没那么尖），起音 3ms
// 轻轻带过（去毛刺），余音 0.18 秒；再加一点点 2.76 倍频的玻璃
// 泛音（音量只有基音的四分之一，有玻璃感但不脆）。
// 用户 2026-12-03 21:29：哦是弹珠哈；像小孩子很用力的弹珠丢下地上；
// 清脆感降低（21:26）。所以是弹珠的“叮”，不是软球的“啵”，也不是
// 玻璃那种又尖又脆的响。
function playMarbleTink(ac: AudioContext, t0: number, vol: number, freq: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, t0);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.2);

  // 一点点玻璃泛音：2.76 倍频，音量只有基音的四分之一。
  const harm = ac.createOscillator();
  harm.type = "sine";
  harm.frequency.setValueAtTime(freq * 2.76, t0);
  const hg = ac.createGain();
  hg.gain.setValueAtTime(vol * 0.25, t0);
  hg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
  harm.connect(hg).connect(ac.destination);
  harm.start(t0);
  harm.stop(t0 + 0.14);
}

// 弹珠回弹声（用户 2026-12-03 21:58：玩一玩长按拖词松手，词像
// 用力扔出去的弹珠——先跳到屏幕的任意其他地方两次，再跳回原地）。
// 3 下，时间卡在两次落地和回原位的点上（0.9s 的 30/60/95% 处），
// 音量与音调随跳递减。失败静默，不影响游戏。
export async function playMarbleBounce(): Promise<void> {
  try {
    await unlockAudio();
  } catch {
    return;
  }
  const ac = ctx;
  if (!ac || ac.state !== "running") return;
  try {
    const t0 = ac.currentTime;
    const dur = 0.9;
    const vols = [0.9, 0.7, 0.5];
    const freqs = [1100, 950, 800];
    const fracs = [0.3, 0.6, 0.95]; // 落到随机处 A、落到随机处 B、回原位
    fracs.forEach((f, i) => playMarbleTink(ac, t0 + dur * f, vols[i], freqs[i]));
  } catch {
    // 音效失败不影响游戏
  }
}

// 摇晃豆子（用户 2026-12-03 21:56：倒豆子时豆子在容器里哗啦哗啦的
// 声音；22:15：再强烈 5 倍）。做法：一堆极短的带通噪声碎粒（15–40ms），
// 中心频率随机 700–2600Hz、声像随机，像很多小硬物互相碰撞；密度前密
// 后疏（刚倒出来最密，落定了变稀）；后半段再加几声豆子落地的轻“笃”
// （低频短促的闷响）。音量是最初的 5 倍（碎粒峰值 0.3–0.95、
// “笃”0.5–0.8）。失败静默，不影响游戏。
export async function playBeanShake(durMs = 1400): Promise<void> {
  try {
    await unlockAudio();
  } catch {
    return;
  }
  const ac = ctx;
  if (!ac || ac.state !== "running") return;
  try {
    const dur = Math.max(0.3, durMs / 1000);
    const t0 = ac.currentTime + 0.02;
    const noise = getNoise(ac);
    // 碎粒：不规律的间隔，越往后越稀。音量 5 倍（用户 2026-12-03
    // 22:15：豆子音效再强烈 5 倍），峰值封顶 0.95 防削波。
    let t = t0;
    while (t < t0 + dur) {
      const frac = (t - t0) / dur; // 0→1
      const gap = 0.012 + Math.random() * 0.035 * (1 + frac * 1.5);
      const peak = Math.min(0.95, (0.06 + Math.random() * 0.14) * (1 - frac * 0.45) * 5);
      const src = ac.createBufferSource();
      src.buffer = noise;
      src.playbackRate.value = 0.8 + Math.random() * 0.6;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 700 + Math.random() * 1900;
      bp.Q.value = 2.5 + Math.random() * 2;
      const g = ac.createGain();
      const blen = 0.015 + Math.random() * 0.025;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + blen);
      const pan = typeof ac.createStereoPanner === "function" ? ac.createStereoPanner() : null;
      if (pan) pan.pan.value = Math.random() * 1.6 - 0.8;
      src.connect(bp).connect(g);
      if (pan) g.connect(pan).connect(ac.destination);
      else g.connect(ac.destination);
      src.start(t, Math.random() * 0.8, blen + 0.05);
      src.stop(t + blen + 0.05);
      t += gap;
    }
    // 落地轻“笃”：后半段，豆子砸到地上/豆子堆的闷响，低频短促。
    // 音量同样 5 倍（用户 2026-12-03 22:15）。
    const thuds = 6;
    for (let i = 0; i < thuds; i++) {
      const tt = t0 + dur * (0.45 + Math.random() * 0.5);
      const o = ac.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(190 + Math.random() * 60, tt);
      o.frequency.exponentialRampToValueAtTime(90, tt + 0.07);
      const og = ac.createGain();
      og.gain.setValueAtTime(0.0001, tt);
      og.gain.exponentialRampToValueAtTime((0.1 + Math.random() * 0.06) * 5, tt + 0.005);
      og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.09);
      o.connect(og).connect(ac.destination);
      o.start(tt);
      o.stop(tt + 0.12);
    }
  } catch {
    // 音效失败不影响游戏
  }
}
