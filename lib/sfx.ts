// 飞走音效（2026-12-02 用户要求）：用 Web Audio API 现场合成，不用
// 下载音频文件、没有版权和加载问题。浏览器要求音频上下文由用户手势
// 触发——双击词本身就是手势，第一次调用时创建并 resume，之后复用。
// 合成失败不抛错、不影响游戏，只是不出声。
//
// 一次飞走是四段连起来的声音（按时间顺序）：
//   1. 爆炸声（t=0）：低频下坠 + 噪声碎片，词胀大炸开那一下；
//   2. 苍蝇乱串（全程）：锯齿波嗡嗡声，音高和左右声像随机乱跳；
//   3. 唰的风声（全程）：白噪声过带通滤波器、频率从低扫到高；
//   4. 撞到东西（t=结尾）：短促低音咚 + 一点碎裂噪声，词飞出屏幕
//      撞上东西、消失那一下。
// 等级越高音越尖越亮（A1 最低沉、C2 最尖亮）：风声的起止频率、
// 苍蝇的嗡嗡音高、爆炸和撞击的低音都随等级往上走。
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

// 1. 爆炸声：正弦从 base 掉到 38Hz（0.3 秒）+ 低通噪声碎片（0.18 秒）。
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

// 2. 苍蝇乱串：锯齿波嗡嗡声；音高每 60–100ms 随机跳一次，左右声像
// 每 70–150ms 随机跳一次，翅膀扑腾（约 24Hz 颤动），飞远了渐弱。
function flyBuzz(ac: AudioContext, t0: number, dur: number, baseFreq: number): void {
  const osc = ac.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(baseFreq, t0);
  let t = t0 + 0.05;
  while (t < t0 + dur) {
    osc.frequency.setValueAtTime(baseFreq * (0.8 + Math.random() * 0.5), t);
    t += 0.05 + Math.random() * 0.05;
  }
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1200; // 滤掉刺耳的高频毛刺
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.08);
  g.gain.setValueAtTime(0.14, t0 + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const trem = ac.createOscillator();
  trem.frequency.value = 24; // 翅膀扑腾
  const tremGain = ac.createGain();
  tremGain.gain.value = 0.06;
  trem.connect(tremGain).connect(g.gain);

  // 左右乱串（不支持声像的浏览器直接走中央）
  const pan =
    typeof ac.createStereoPanner === "function" ? ac.createStereoPanner() : null;
  if (pan) {
    let pt = t0 + 0.05;
    pan.pan.setValueAtTime(0, t0);
    while (pt < t0 + dur) {
      pan.pan.setValueAtTime(Math.random() * 2 - 1, pt);
      pt += 0.07 + Math.random() * 0.08;
    }
  }
  osc.connect(lp).connect(g);
  if (pan) g.connect(pan).connect(ac.destination);
  else g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
  trem.start(t0);
  trem.stop(t0 + dur);
}

// 3. 唰的风声：白噪声过带通滤波器、频率从 f0 扫到 f1，先轻后响。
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

// 4. 撞到东西：短促低音咚（0.16 秒）+ 一点高频碎裂噪声（0.08 秒）。
function playThud(ac: AudioContext, t0: number, base: number): void {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(base, t0);
  osc.frequency.exponentialRampToValueAtTime(45, t0 + 0.12);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.5, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.18);

  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 1000;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.2, t0);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
  src.connect(hp).connect(ng).connect(ac.destination);
  src.start(t0);
  src.stop(t0 + 0.1);
}

// 一次飞走的完整音效：爆炸 + 苍蝇乱串 + 唰的风声 + 撞到东西。
// dur 跟飞走动画同长；level 决定音高（A1 最低沉、C2 最尖亮）。
export function playFlyAway(dur = 0.6, level = "B1"): void {
  const ac = audioCtx();
  if (!ac) return;
  try {
    const idx = levelIndex(level);
    const t0 = ac.currentTime;
    playBoom(ac, t0, 130 + idx * 12);
    flyBuzz(ac, t0, dur, 160 + idx * 20);
    playWhoosh(ac, t0, dur, 350 + idx * 90, 1800 + idx * 400);
    playThud(ac, t0 + Math.max(0, dur - 0.06), 110 + idx * 10);
  } catch {
    // 音效失败不影响游戏
  }
}
