import { INTEREST_MATERIALS, AO3_WORKS, INTEREST_BOOKS, MATERIAL_FULL_ZH, AO3_NOTES, SOCRATIC } from "../../lib/content";
import { ArticleReader, PlainReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

function wordCountOfSentences(sentences: any[]): number {
  return (sentences ?? [])
    .flatMap((s: any) => s.parts.map((p: any) => p.t))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

function wordCountOfParagraphs(paragraphs: string[]): number {
  return (paragraphs ?? []).join(" ").split(/\s+/).filter(Boolean).length;
}

/* AO3 作品信息面板：照搬原空间 reading.tsx（dl 两栏、13px、红底白字入口按钮） */
function Ao3Meta({ work }: { work: any }) {
  if (!work) return null;
  return (
    <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
      <p className="text-xs font-black tracking-wide text-[var(--dim)]">AO3 作品信息（据 AO3 作品页与 Fanlore / AO3Wiki 交叉核对，2026-12-01）</p>
      <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-[13px] leading-relaxed sm:grid-cols-2">
        <div><dt className="inline font-bold">作者：</dt><dd className="inline">{work.author}</dd></div>
        <div><dt className="inline font-bold">评级：</dt><dd className="inline">{work.rating}</dd></div>
        <div><dt className="inline font-bold">状态：</dt><dd className="inline">{work.status} · {work.chapters}</dd></div>
        <div><dt className="inline font-bold">字数：</dt><dd className="inline">{work.totalWords}</dd></div>
        <div><dt className="inline font-bold">原作圈：</dt><dd className="inline">{work.fandom}</dd></div>
        <div><dt className="inline font-bold">配对：</dt><dd className="inline">{work.ship}</dd></div>
        <div className="sm:col-span-2"><dt className="inline font-bold">内容警告：</dt><dd className="inline">{work.warnings}</dd></div>
        <div className="sm:col-span-2"><dt className="inline font-bold">标签：</dt><dd className="inline">{(work.tags ?? []).join(" · ")}</dd></div>
      </dl>
      <a href={work.workUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-black text-white">去 AO3 免费阅读全文 ↗</a>
      <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">全文由作者本人在 AO3 免费发布；本页正文只放原文开头节选（节选范围见正文上方标注），完整版点上方按钮去 AO3 读，读完回来打卡。</p>
    </div>
  );
}

function SectionHead({ title, note }: { title: string; note?: string }) {
  return (
    <div>
      <h3 className="font-serif-d mt-8 text-lg font-black">{title}</h3>
      {note && <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--dim)]">{note}</p>}
    </div>
  );
}

export default function InterestPage() {
  const stories = INTEREST_MATERIALS.filter((m: any) => m.cat === "story");
  const nonfic = INTEREST_MATERIALS.filter((m: any) => m.cat !== "story");
  const ao3ById = new Map(AO3_WORKS.map((w: any) => [w.id, w]));

  return (
    <div>
      {/* 页首总纲：照搬原空间 reading.tsx 的金边大框 */}
      <div className="rounded-[var(--radius)] border-2 border-[var(--gold)] bg-[var(--surface)] p-4">
        <p className="text-xs font-black tracking-[0.18em] text-[var(--gold)]">按你的兴趣选材料 · 读得下去，才读得进去</p>
        <h3 className="font-serif-d mt-1 text-xl font-black">两条线：你爱看的故事，和你正在学的理财</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          两大类：<strong className="text-[var(--text)]">故事类</strong>（BL 小说，AO3 作者免费发布作品）与<strong className="text-[var(--text)]">非虚构和商业写作</strong>（理财类非虚构 + 商业写作范文）。
          排版与分级阅读同一套规则：正文干净、按钮隐形、重点词浅金色不加粗、点亮红色、语法分色与翻译是隐形入口、句末小点选中整句加浅色块分色。
          故事类只放自写中文导读 + 英文原文短节选，完整版走 AO3 原文入口，绝不转载全文。
        </p>
      </div>

      <div className="mt-5 flex justify-center">
        <SourceCredit compact />
      </div>

      <SectionHead
        title="AO3 作品精选（作者免费发布）"
        note={`共 ${stories.length} 篇。每篇导读为原空间自写中文导读（单段，约 200 字：讲故事讲什么、主角、看点、为什么值得读、难度），正文字数以原文件为准——《In Another Life》196 字、《Slow Show》206 字、《All the Young Dudes》236 字（第三篇略超 200 字，原样保留，未改写压缩）。`}
      />
      <div className="mt-3 space-y-4">
        {stories.map((m: any) => {
          const work = ao3ById.get(m.id) ?? m.ao3;
          return (
            <article key={m.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--accent)]">{m.kind}</span>
                <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">难度 {m.level}</span>
                <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">AO3 全文 {work?.totalWords} · 本页节选约 {wordCountOfSentences(m.sentences)} 词</span>
              </div>
              <h4 className="en font-serif-d mt-2 text-lg font-black leading-snug">{m.title}</h4>
              {/* 中文导读（v10 简洁版）：照搬原空间的浅金底导读块，标签 12px 加粗金字、正文 13px */}
              <div className="mt-2 rounded-lg bg-[var(--gold-soft)] p-3">
                <p className="text-xs font-black tracking-wide text-[var(--gold)]">中文导读 · 先看这里，再读英文原文（不剧透结局）</p>
                <p className="mt-1 text-[13px] leading-relaxed">{m.intro}</p>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">来源：{m.source}</p>
              <Ao3Meta work={work} />
              <p className="mt-3 text-xs font-black tracking-wide text-[var(--dim)]">英文原文节选（AO3 原文 · 不是翻译）</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{m.excerptNote}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                节选 {m.sentences?.length ?? 0} 句 · 全文 {work?.totalWords ?? ""} · 来源：{m.source}
              </p>
              <div className="mt-3">
                <ArticleReader
                  sentences={m.sentences ?? []}
                  words={(m.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
                  sentenceNotes={AO3_NOTES[m.id]}
                  grammar={m.grammar}
                  quiz={m.quiz}
                  note="点句末小点选中整句；点浅金色重点词看词卡，单词卡与正文同词点击同步。"
                />
              </div>
              <div className="mt-3">
                <AudioButton
                  text={(m.sentences ?? []).map((s: any) => s.parts.map((p: any) => p.t).join("")).join(" ")}
                  label="🔊 节选朗读"
                />
              </div>
              <HiddenDetails label="仿写 / 追问（点开）">
                {m.imitate && <p className="text-[13px] leading-relaxed text-[var(--dim)]">仿写：{m.imitate}</p>}
                {m.inquiry && <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">追问：{m.inquiry}</p>}
                {m.gist && <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">大意：{m.gist}</p>}
                {(SOCRATIC[m.id] ?? []).length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-bold">苏格拉底追问（自己先猜）：</p>
                    <ul className="list-disc pl-5 space-y-1 text-sm">
                      {SOCRATIC[m.id].map((q: string, i: number) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </HiddenDetails>
            </article>
          );
        })}
      </div>

      <SectionHead
        title="理财类非虚构 + 商业写作范文"
        note={`共 ${nonfic.length} 篇：公版《巴比伦最富有的人》节选 1 篇、原创理财短文 2 篇、商业写作范文 1 篇。每篇附来源与全文翻译（默认隐藏）。`}
      />
      <div className="mt-3 space-y-4">
        {nonfic.map((m: any) => {
          const fullZh: string[] = MATERIAL_FULL_ZH[m.id] ?? [];
          return (
            <article key={m.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--gold)]">{m.kind}</span>
                <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">难度 {m.level}</span>
                <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">约 {wordCountOfParagraphs(m.paragraphs)} 词</span>
              </div>
              <h4 className="en font-serif-d mt-2 text-lg font-black leading-snug">{m.title}</h4>
              <div className="mt-2 rounded-lg bg-[var(--gold-soft)] p-3">
                <p className="text-xs font-black tracking-wide text-[var(--gold)]">导读 · 先看这里</p>
                <p className="mt-1 text-[13px] leading-relaxed">{m.intro}</p>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">来源：{m.source}</p>
              {m.gist && <p className="mt-2 text-[13px] leading-relaxed text-[var(--dim)]">{m.gist}</p>}
              <div className="mt-3 space-y-2.5">
                {(m.paragraphs ?? []).map((para: string, i: number) => (
                  <PlainReader
                    key={i}
                    text={para}
                    words={(m.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
                    cardNote={fullZh[i] ? `本段翻译：${fullZh[i]}` : undefined}
                  />
                ))}
              </div>
              <div className="mt-3">
                <AudioButton text={(m.paragraphs ?? []).join(" ")} label="🔊 全文朗读" />
              </div>
              <HiddenDetails label="全文翻译（点开）">
                {(fullZh ?? []).map((z: string, i: number) => (
                  <p key={i} className="mt-1 text-[13px] leading-relaxed">{z}</p>
                ))}
              </HiddenDetails>
              {m.concepts && (
                <HiddenDetails label="概念讲解（点开）">
                  <ul className="list-disc pl-5 space-y-1 text-[13px] leading-relaxed text-[var(--dim)]">
                    {m.concepts.map((c: any, i: number) => (
                      <li key={i}>{typeof c === "string" ? c : `${c.term ?? ""}：${c.explain ?? c.desc ?? ""}`}</li>
                    ))}
                  </ul>
                </HiddenDetails>
              )}
              {m.grammar && (
                <HiddenDetails label="语法解析（点开）">
                  <ul className="list-disc pl-5 space-y-1 text-[13px] leading-relaxed text-[var(--dim)]">
                    {m.grammar.map((g: string, i: number) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </HiddenDetails>
              )}
              {m.quiz && (
                <HiddenDetails label="理解自测（点开）">
                  {m.quiz.map((q: any, i: number) => (
                    <div key={i} className="mt-1 text-sm">
                      <p>{i + 1}. {q.q}</p>
                      <p className="text-[var(--dim)]">{(q.options ?? []).join(" / ")}</p>
                      <details className="mt-1">
                        <summary className="min-h-0 cursor-pointer text-xs font-bold text-[var(--dim)] underline decoration-dotted underline-offset-4">答案</summary>
                        <p className="mt-1">{q.options?.[q.answer]}{q.explain ? ` —— ${q.explain}` : ""}</p>
                      </details>
                    </div>
                  ))}
                </HiddenDetails>
              )}
            </article>
          );
        })}
      </div>

      <SectionHead
        title={`书单 · ${INTEREST_BOOKS.length} 本`}
        note="只附书目信息与购买/借阅入口，不转载受版权保护的全文。"
      />
      <div className="mt-3 space-y-3">
        {INTEREST_BOOKS.map((b: any, i: number) => (
          <article key={i} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${b.cat === "story" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--gold-soft)] text-[var(--gold)]"}`}>{b.cat === "story" ? "故事类 · BL" : "非虚构 · 理财"}</span>
              <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">难度 {b.level}（本空间估计）</span>
              <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">{b.rights}</span>
            </div>
            <p className="en font-serif-d mt-2 text-base font-bold leading-snug">{b.title}</p>
            <p className="mt-0.5 text-xs text-[var(--dim)]">作者：{b.author} · 出版社：{b.publisher} · 出版年份：{b.year}</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--dim)]">{b.intro}</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">读法建议：{b.tip}</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {(b.links ?? []).map((l: any, j: number) => (
                <a key={j} href={l.url} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
                  {l.label} →
                </a>
              ))}
            </p>
            {b.authorNote && <p className="mt-1 text-xs text-[var(--dim)]">{b.authorNote}</p>}
          </article>
        ))}
      </div>
      <FeynmanBox refKey="interest" label="兴趣阅读" pillar="reading" />
    </div>
  );
}
