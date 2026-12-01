"use client";

import { useMemo, useState } from "react";
import { PRON_SOUNDS, PRON_LAYERS, PHONICS_STAGES, TONGUE_PRESETS, WORD_IPA, PRON_STAGES, SOCRATIC, LESSON_LINKS } from "../../lib/content";
import MouthDiagram from "../../components/MouthDiagram";
import { speakPhoneme, speakText } from "../../lib/speak";
import { HiddenDetails } from "../../components/reader";
import LessonList from "../../components/LessonList";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

const KIND_ORDER = ["单元音", "双元音", "辅音"];

export default function PronunciationPage() {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [speakNote, setSpeakNote] = useState("");
  const [ipaQuery, setIpaQuery] = useState("");
  const [phonicsOpen, setPhonicsOpen] = useState<string | null>(null);

  const onSpeakSymbol = (id: string) => {
    const r = speakPhoneme(id);
    setSpeakNote(r.note);
  };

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
        口腔图是第一版骨架漏掉的部分，本次补上：每个音标卡片里有“口腔图”展开区——代码画的交互式 SVG 人体口腔 360 度透视图（可旋转/缩放、分步骤动画），标出舌头摆放位置、气流走向、舌头如何动起来、软腭与声带，附对错对比与最小对立对；不是传统张开嘴巴的示意图，也不是真人照片/视频。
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
          <div className="grid sm:grid-cols-2 gap-3 mt-3">
            {layer.ids.map((id: string) => {
              const s = PRON_SOUNDS.find((x: any) => x.id === id);
              if (!s) return null;
              const isOpen = expanded === id;
              return (
                <article key={id} id={`sound-${id}`} className="rounded border bg-white p-4">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => onSpeakSymbol(id)}
                      className="text-3xl leading-none px-1 rounded-sm hover:bg-[#f7e9b8]"
                      title={`点按读 /${id}/ 本身（浏览器语音近似）`}
                      aria-label={`读音标 /${id}/`}
                    >
                      /{id}/
                    </button>
                    <div className="flex-1">
                      <p className="font-bold text-sm">{s.name}</p>
                      <p className="text-xs text-gray-500">{s.kind} · 例词 {(s.words ?? []).map((w: any) => `${w.w}（${w.zh}）`).join("、")}</p>
                      <p className="text-sm mt-1">{s.pointLabel}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2 text-xs">
                    <button onClick={() => onSpeakSymbol(id)} className="rounded-full border px-3 py-1 bg-white">🔊 读该音标本身</button>
                    <button
                      onClick={() => speakText(s.words?.[0]?.w ?? id)}
                      className="rounded-full border px-3 py-1 bg-white"
                    >
                      听例词 {s.words?.[0]?.w ?? ""}
                    </button>
                    <button
                      onClick={() => setExpanded(isOpen ? null : id)}
                      className="rounded-full border px-3 py-1 bg-white"
                      aria-expanded={isOpen}
                    >
                      {isOpen ? "收起口腔图 ↑" : "口腔图 ↓"}
                    </button>
                  </div>
                  {isOpen && (
                    <div className="mt-3 border-t pt-3">
                      <MouthDiagram sound={s} presets={TONGUE_PRESETS} />
                      <div className="mt-3 text-sm space-y-1">
                        <p><span className="text-gray-500">读错会怎样：</span>{s.wrong}</p>
                        <p><span className="text-gray-500">读对是这样：</span>{s.right}</p>
                        {s.pair && (
                          <p>
                            <span className="text-gray-500">最小对立对：</span>
                            {s.pair.a} {s.pair.aIpa} — {s.pair.b} {s.pair.bIpa}（{s.pair.note}）
                          </p>
                        )}
                      </div>
                    </div>
                  )}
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
                  onClick={() => { onSpeakSymbol(s.id); setExpanded(s.id); document.getElementById(`sound-${s.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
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
        <div className="space-y-3 mt-3">
          {PHONICS_STAGES.map((st: any) => {
            const open = phonicsOpen === st.id;
            return (
              <article key={st.id} className="rounded border bg-white p-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold">{st.name}</h3>
                  <span className="text-xs text-gray-500">{st.cefr}</span>
                  <button onClick={() => setPhonicsOpen(open ? null : st.id)} className="text-xs rounded-full border px-3 py-1 bg-white ml-auto">
                    {open ? "收起 ↑" : "展开 ↓"}
                  </button>
                </div>
                <p className="text-sm mt-1 text-gray-700">{st.rule}</p>
                {open && (
                  <div className="mt-2 text-sm space-y-2">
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
                    <div className="flex flex-wrap gap-1.5">
                      {(st.items ?? []).slice(0, 12).map((it: any, i: number) => (
                        <button key={i} onClick={() => speakText(it.speak)} className="rounded border px-2 py-1 text-xs bg-white" title={it.note}>
                          {it.show} 🔊
                        </button>
                      ))}
                    </div>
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
      <FeynmanBox refKey="pronunciation" label="发音篇" pillar="pronunciation" />
    </div>
  );
}
