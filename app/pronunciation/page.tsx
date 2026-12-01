"use client";

import { useEffect, useMemo, useState } from "react";
import { PRON_SOUNDS, PRON_LAYERS, PHONICS_STAGES, TONGUE_PRESETS, WORD_IPA, PRON_STAGES, SOCRATIC, LESSON_LINKS, COMMON_GLOSS } from "../../lib/content";
import MouthDiagram from "../../components/MouthDiagram";
import { speakPhoneme, speakText } from "../../lib/speak";
import { HiddenDetails } from "../../components/reader";
import LessonList from "../../components/LessonList";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

const KIND_ORDER = ["单元音", "双元音", "辅音"];

/** 自然拼读卡片里的 /…/：先从 show 里取，没有再从 note 里取（都是已提取的原文标注）。 */
function phonicsIpa(it: any): string | null {
  const m = String(it.show ?? "").match(/\/([^/]+)\//) ?? String(it.note ?? "").match(/\/([^/]+)\//);
  return m ? m[1] : null;
}
/** 例词的意思：只用已提取数据——COMMON_GLOSS（139 词），其次 note 里跟在例词后面的中文（如 "apple 苹果"）；都没有就如实写暂无释义。 */
function exampleMeaning(it: any): string | null {
  const w = String(it.speak ?? "").toLowerCase().split(" ")[0];
  const g = (COMMON_GLOSS as Record<string, any>)[w];
  if (g?.zh) return g.zh;
  const rest = String(it.note ?? "").replace(new RegExp(`^${w}\\s*`, "i"), "").trim();
  return /[\u4e00-\u9fa5]/.test(rest) ? rest : null;
}

export default function PronunciationPage() {
  // 弹层模式：初始界面就是 48 音标网格（一行 6 个），点任意卡片才弹出
  // 口腔图 + 相关单词；关掉回到干净网格。口腔图绝不默认铺在页面上。
  const [selected, setSelected] = useState<string | null>(null);
  const [speakNote, setSpeakNote] = useState("");
  const [ipaQuery, setIpaQuery] = useState("");
  const [phonicsOpen, setPhonicsOpen] = useState<string | null>(null);
  // 自然拼读：点中的卡片（阶段 + 序号）与本次读了什么的说明。
  const [phSelected, setPhSelected] = useState<{ stage: string; idx: number } | null>(null);
  const [phPlayNote, setPhPlayNote] = useState("");

  // 点自然拼读卡片：有单音近似读法就读组合音本身（/…/），没有（如 /kw/、/ks/
  // 是两个音拼成）就直接读例词，并如实说明——不硬编一个单音读法。
  const onPhonicsCard = (st: any, idx: number, it: any) => {
    const ipa = phonicsIpa(it);
    let played = "";
    if (ipa) {
      const r = speakPhoneme(ipa);
      if (r.ok) played = `正在读组合音 /${ipa}/ 本身（浏览器语音近似）。`;
    }
    if (!played) {
      speakText(it.speak);
      played = ipa
        ? `/${ipa}/ 由两个音拼成，浏览器语音没有它的单音近似读法，这次直接读例词 ${it.speak}。`
        : `这次读的是例词 ${it.speak}。`;
    }
    setPhSelected({ stage: st.id, idx });
    setPhPlayNote(played);
  };

  // 点详情里的例词：读的是例词本身（不是组合音），状态文字必须跟着
  // 改——之前点例词 apple 后仍显示“正在读组合音 /æ/ 本身”。
  const onExampleWord = (word: string) => {
    speakText(word);
    setPhPlayNote(String(word).includes(" ") ? `正在读整句：${word}` : `正在读例词 ${word}。`);
  };

  const onSpeakSymbol = (id: string) => {
    const r = speakPhoneme(id);
    setSpeakNote(r.note);
  };

  // 点卡片：先读该音标本身，再弹出它的口腔图 + 相关单词。
  const openSound = (id: string) => {
    onSpeakSymbol(id);
    setSelected(id);
  };
  const selectedSound = selected ? PRON_SOUNDS.find((x: any) => x.id === selected) : null;

  // Esc 关弹层。
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const ipaResults = useMemo(() => {
    const q = ipaQuery.trim().toLowerCase();
    const entries = Object.entries(WORD_IPA);
    if (!q) return entries.slice(0, 20);
    return entries.filter(([w, v]: [string, any]) => w.toLowerCase().includes(q) || String(v[0] ?? "").includes(q)).slice(0, 50);
  }, [ipaQuery]);

  return (
    <div>
      <h1 className="text-2xl font-bold">发音篇 · 48 个国际音标 + 口腔图</h1>
      <p className="mt-2 text-gray-700">
        第四篇 · 发音：先有系统，再谈口音。发音不是天赋，是三个层次的系统：音（音标与拼读决定单个词）、重音（决定词的骨架）、节奏（连读与弱读决定整句话）。哪一层出问题，听感就坏在哪一层——先定位，再练。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="mt-4 rounded border-2 border-[#9A7414] bg-[#F5ECD2] p-4">
        <p className="text-xs font-bold tracking-widest text-[#9A7414]">先讲本质 · 底层逻辑</p>
        <p className="mt-1 text-sm leading-relaxed">
          发音篇的本质：语言先是声音，后是文字。发音连着两头：往下连单词篇——认人先听清名字，声音认错词就认错；往上连听说——句子在声音里也有主干，就是重读词，和一词一谓在文字里找谓语是同一种抓骨架的本事。先从下面的系统模块从 0 到 1 建好声音系统（音标线 + 拼读线），再走后面的重音与句子层路线图。
        </p>
      </div>
      <p className="mt-3 text-gray-700">
        点一个音标就读一个音标，像日语五十音一样。分国际音标和自然拼读两条线。
        点任意音标卡片，会弹出它的口腔图和相关单词：代码画的交互式 SVG 人体口腔 360 度透视图（可旋转/缩放、分步骤动画），标出舌头摆放位置、气流走向、舌头如何动起来、软腭与声带，附对错对比与最小对立对；不是传统张开嘴巴的示意图，也不是真人照片/视频。弹层打开就自动播放准备 → 发声 → 收尾的动画（与点卡片时读的那一声同步），可以暂停/继续，也可以再播一次；关掉弹层动画停止，回到干净的音标网格。
      </p>
      <p className="mt-2 text-sm rounded border bg-white px-3 py-2">
        内置录音待迁移（原空间音频文件数待核对：提取报告称 9,680 个，与此前记忆 1,936 个不一致，未搬运）。
        当前仍是浏览器 SpeechSynthesis 先行：点大音标字母/口腔图读的是该音标本身（TTS 近似音节，不是例词），但无法保证 TTS 的音高/音质与原空间内置录音完全一致，内置录音待迁移、未声称已验证。
        /iː/ 请读平稳肯定的长音；bed 的 /e/ 以本页 /e/ 卡片的图音为准（舌面中部抬起、嘴半开），TTS 近似读法不能替代内置录音复核。
        {speakNote && <><br /><span role="status">{speakNote}</span></>}
      </p>

      {PRON_LAYERS.map((layer: any) => (
        <section key={layer.name} className="mt-6">
          <h2 className="text-lg font-bold">{layer.name}</h2>
          <p className="text-sm text-gray-600 mt-1">{layer.hint}</p>
          {/* 初始界面：48 音标网格卡片，一行 6 个，点按即读 + 弹口腔图。
              网格本身保持干净——口腔图只在弹层里，不铺在页面上。 */}
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-3">
            {layer.ids.map((id: string) => {
              const s = PRON_SOUNDS.find((x: any) => x.id === id);
              if (!s) return null;
              return (
                <article key={id} id={`sound-${id}`}>
                  <button
                    onClick={() => openSound(id)}
                    className="w-full rounded border bg-white p-3 text-center hover:bg-[#F7F3EB]"
                    title={`点按读 /${id}/ 本身，弹出口腔图与相关单词`}
                    aria-label={`音标 /${id}/，${s.name}，点按读音标并打开口腔图`}
                  >
                    <span className="block text-2xl leading-none">/{id}/</span>
                    <span className="mt-1.5 block text-xs font-bold">{s.name}</span>
                    <span className="mt-0.5 block text-[11px] text-gray-500">{s.kind} · {(s.words ?? []).slice(0, 2).map((w: any) => w.w).join(" / ")}</span>
                  </button>
                </article>
              );
            })}
          </div>
          {(layer.socratic ?? []).length > 0 && (
            <HiddenDetails label="追问（点开）">
              <ul className="text-sm list-disc pl-5 space-y-1">
                {layer.socratic.map((q: string, i: number) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </HiddenDetails>
          )}
        </section>
      ))}

      <section className="mt-8">
        <h2 className="text-lg font-bold">系统发音路线图 · 3 段 8 课（先问后讲）</h2>
        <p className="mt-1 text-sm text-gray-600">地基先听见区别 → 单词层重音是骨架 → 句子层美式连读的真相。每课先追问、再讲逻辑、最后输出。</p>
        <div className="mt-3">
          <LessonList stages={PRON_STAGES} pillar="pronunciation" socratic={SOCRATIC} links={LESSON_LINKS} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">其余音标（按音类）</h2>
        <p className="text-sm text-gray-500 mt-1">上面按 5 层分组展示全部 48 音；下方按音类快速点读。</p>
        {KIND_ORDER.map((kind) => (
          <div key={kind} className="mt-3">
            <p className="text-sm font-bold">{kind}</p>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {PRON_SOUNDS.filter((s: any) => s.kind === kind).map((s: any) => (
                <button
                  key={s.id}
                  onClick={() => openSound(s.id)}
                  className="rounded border bg-white px-2 py-1 text-sm"
                >
                  /{s.id}/
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="text-sm text-gray-500 mt-2">共 {PRON_SOUNDS.length} 个音标：单元音 12、双元音 8、辅音 28。塞音/擦音/鼻音/流音等分组按每音标自身的气流（airflow）字段划分，见各卡片口腔图里的气流标注。</p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">自然拼读 · 7 个阶段</h2>
        <p className="text-sm text-gray-600 mt-1">和上面 48 音标网格同款：每阶段一张卡片网格，点卡片就读该字母/字母组合的音，下面弹出它的例词——点例词能听读音、看意思和音标。组合读音以卡片标注的 /…/ 为准；note 里写了“也可读”“看词”的，按词而定，不硬给唯一读音。</p>
        <div className="space-y-3 mt-3">
          {PHONICS_STAGES.map((st: any) => {
            const open = phonicsOpen === st.id;
            const ph = phSelected;
            const selIdx = ph && ph.stage === st.id ? ph.idx : null;
            const sel = selIdx !== null ? (st.items ?? [])[selIdx] : null;
            return (
              <article key={st.id} className="rounded border bg-white p-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold">{st.name}</h3>
                  <span className="text-xs text-gray-500">{st.cefr}</span>
                  <span className="text-xs rounded-full bg-[#F5ECD2] text-[#9A7414] px-2.5 py-0.5">{(st.items ?? []).length} 张卡片</span>
                  <button onClick={() => setPhonicsOpen(open ? null : st.id)} className="text-xs rounded-full border px-3 py-1 bg-white ml-auto">
                    {open ? "收起讲法 ↑" : "展开讲法 ↓"}
                  </button>
                </div>
                <p className="text-sm mt-1 text-gray-700">{st.rule}</p>
                {/* 卡片网格：不藏在展开区里，7 个阶段全部直接可见，点按即读。 */}
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-3">
                  {(st.items ?? []).map((it: any, i: number) => {
                    const isSel = selIdx === i;
                    const long = String(it.show ?? "").length > 12;
                    return (
                      <button
                        key={i}
                        onClick={() => onPhonicsCard(st, i, it)}
                        className={`rounded border p-3 text-center ${long ? "col-span-3" : ""} ${isSel ? "bg-[#C8432B] text-white" : "bg-white hover:bg-[#F7F3EB]"}`}
                        title={`${it.show}：${it.note ?? ""}。点按读该组合的音`}
                        aria-label={`自然拼读 ${it.show}，${it.note ?? ""}`}
                      >
                        <span className="block text-lg leading-snug">{it.show}</span>
                        <span className={`mt-1 block text-[11px] ${isSel ? "text-white/80" : "text-gray-500"}`}>{it.note}</span>
                      </button>
                    );
                  })}
                </div>
                {sel && (
                  <div className="mt-3 rounded border bg-[#FDFBF7] p-3 text-sm" role="status">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-lg font-bold">{sel.show}</span>
                      {phonicsIpa(sel) && <span className="text-gray-500">/{phonicsIpa(sel)}/</span>}
                      <button onClick={() => setPhSelected(null)} className="ml-auto rounded-full border px-3 py-1 text-xs bg-white" aria-label="收起这张卡片的详情">收起 ✕</button>
                    </div>
                    {phPlayNote && <p className="mt-1 text-xs text-gray-500">{phPlayNote}</p>}
                    <p className="mt-2"><span className="text-gray-500">组合说明：</span>{sel.note}</p>
                    <div className="mt-2 flex gap-3 items-center flex-wrap">
                      <span className="text-gray-500">例词：</span>
                      <button onClick={() => onExampleWord(sel.speak)} className="hover:bg-[#f7e9b8] rounded-sm px-1 font-bold" title={`听 ${sel.speak} 的读音`}>{sel.speak} 🔊</button>
                      {(WORD_IPA as Record<string, any>)[String(sel.speak ?? "").toLowerCase().split(" ")[0]]?.[0] && (
                        <span className="text-gray-600">{(WORD_IPA as Record<string, any>)[String(sel.speak ?? "").toLowerCase().split(" ")[0]][0]}</span>
                      )}
                      {exampleMeaning(sel) ? (
                        <span className="text-gray-600">{exampleMeaning(sel)}</span>
                      ) : (
                        <span className="text-gray-500">暂无释义（只用已提取数据，不现编意思）</span>
                      )}
                      <button onClick={() => onExampleWord(sel.speak)} className="rounded-full border px-3 py-1 text-xs bg-white">🔊 再听一遍例词</button>
                    </div>
                    <p className="mt-1 text-xs text-gray-400">点卡片读的是组合音本身；上面“例词”点一下就读这个词。{String(sel.speak ?? "").includes(" ") ? "这张卡片是整句，读的是整句。" : ""}</p>
                  </div>
                )}
                {open && (
                  <div className="mt-3 text-sm space-y-2 border-t pt-3">
                    {(st.lessons ?? []).map((l: any) => (
                      <div key={l.key}>
                        <p><span className="font-bold">{l.title}：</span>{l.logic}</p>
                        {(SOCRATIC[l.key] ?? []).length > 0 && (
                          <ul className="mt-1 list-disc pl-5 space-y-1 text-gray-600">
                            {SOCRATIC[l.key].map((q: string, i: number) => (
                              <li key={i}>追问：{q}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                    <p className="text-gray-500">{st.practiceTitle}</p>
                    {st.selfTest && <p className="text-gray-600">自测：{st.selfTest}</p>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">455 词音标对照</h2>
        <p className="text-sm text-gray-500 mt-1">输入单词或音标片段搜索；点词可听例词读音（浏览器语音）。</p>
        <input className="rounded border px-3 py-2 text-sm w-72 mt-2" placeholder="搜索单词或音标，如 accurate / æ…" value={ipaQuery} onChange={(e) => setIpaQuery(e.target.value)} />
        <div className="mt-2 space-y-1 text-sm">
          {ipaResults.map(([w, v]: [string, any]) => (
            <p key={w} className="rounded border bg-white px-3 py-1.5 flex gap-3 items-center flex-wrap">
              <button onClick={() => speakText(w)} className="hover:bg-[#f7e9b8] rounded-sm px-1">{w}</button>
              <span className="text-gray-600">{v[0]}</span>
              <span className="text-gray-400">主元音 {v[1]}</span>
            </p>
          ))}
          {ipaResults.length === 0 && <p className="text-gray-500">没有匹配的词。</p>}
        </div>
      </section>
      {/* 音标弹层：点任意音标卡片后弹出，关掉回到网格。 */}
      {selectedSound && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={`/${selectedSound.id}/ 口腔图与相关单词`}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setSelected(null)} aria-hidden="true" />
          <div className="relative w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-t-xl sm:rounded-xl border bg-white p-4 sm:p-5 shadow-2xl" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
            <div className="flex items-start gap-3 flex-wrap">
              <button
                onClick={() => onSpeakSymbol(selectedSound.id)}
                className="text-3xl leading-none px-1 rounded-sm hover:bg-[#f7e9b8]"
                title={`点按读 /${selectedSound.id}/ 本身（浏览器语音近似），不是例词`}
                aria-label={`读音标 /${selectedSound.id}/ 本身`}
              >
                /{selectedSound.id}/
              </button>
              <div className="flex-1 min-w-40">
                <p className="font-bold">{selectedSound.name}</p>
                <p className="text-xs text-gray-500">{selectedSound.kind}</p>
                <p className="text-sm mt-1">{selectedSound.pointLabel}</p>
              </div>
              <button onClick={() => setSelected(null)} className="ml-auto rounded-full border px-3 py-1 text-xs bg-white" aria-label="关闭弹层，回到音标网格">
                收起 ✕
              </button>
            </div>
            <div className="mt-2 flex gap-2 text-xs">
              <button onClick={() => onSpeakSymbol(selectedSound.id)} className="rounded-full border px-3 py-1 bg-white">🔊 读该音标本身</button>
              <span className="self-center text-gray-400">点图本身同样读该音标，不是例词。</span>
            </div>
            <div className="mt-3 border-t pt-3">
              {/* 打开弹层即自动播准备→发声→收尾（与点卡片时读的那一声同步）；
                  换一个音标就重新挂载、重新自动播；关掉弹层即卸载、动画停止。 */}
              <MouthDiagram key={selectedSound.id} sound={selectedSound} presets={TONGUE_PRESETS} autoPlay />
              <div className="mt-3 text-sm space-y-1">
                <p><span className="text-gray-500">读错会怎样：</span>{selectedSound.wrong}</p>
                <p><span className="text-gray-500">读对是这样：</span>{selectedSound.right}</p>
                {selectedSound.pair && (
                  <p>
                    <span className="text-gray-500">最小对立对：</span>
                    {selectedSound.pair.a} {selectedSound.pair.aIpa} — {selectedSound.pair.b} {selectedSound.pair.bIpa}（{selectedSound.pair.note}）
                  </p>
                )}
              </div>
            </div>
            <div className="mt-4 border-t pt-3">
              <p className="font-bold text-sm">相关单词 · 点单词听读音</p>
              <div className="mt-2 space-y-1">
                {(selectedSound.words ?? []).map((w: any, i: number) => {
                  const ipa = (WORD_IPA as Record<string, any>)[String(w.w ?? "").toLowerCase()]?.[0] as string | undefined;
                  return (
                    <p key={i} className="rounded border bg-white px-3 py-2 flex gap-3 items-center flex-wrap text-sm">
                      <button onClick={() => speakText(w.w)} className="hover:bg-[#f7e9b8] rounded-sm px-1 font-bold" title={`听 ${w.w} 的读音`}>{w.w} 🔊</button>
                      {ipa && <span className="text-gray-600">{ipa}</span>}
                      {w.zh && <span className="text-gray-600">{w.zh}</span>}
                    </p>
                  );
                })}
                {(selectedSound.words ?? []).length === 0 && (
                  <p className="text-sm text-gray-500">这个音标暂无已提取的例词。</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      <FeynmanBox refKey="pronunciation" label="发音篇" pillar="pronunciation" />
    </div>
  );
}
