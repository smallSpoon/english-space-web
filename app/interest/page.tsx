import { INTEREST_MATERIALS, AO3_WORKS, INTEREST_BOOKS, MATERIAL_FULL_ZH, AO3_NOTES, SOCRATIC } from "../../lib/content";
import { ArticleReader, PlainReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

function Ao3Meta({ work }: { work: any }) {
  if (!work) return null;
  const rows: [string, string][] = [
    ["作者", work.author],
    ["评级", work.rating],
    ["状态", work.status],
    ["字数", work.totalWords],
    ["章节", work.chapters],
    ["同人圈", work.fandom],
    ["配对", work.ship],
    ["警告", work.warnings],
  ];
  return (
    <div className="mt-6 rounded-xl border border-[#e7decb] bg-[#f7f3eb]/70 px-5 py-4">
      <dl className="space-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[3.5rem_1fr] gap-3 text-sm leading-6">
            <dt className="read-eyebrow pt-0.5 normal-case tracking-[0.14em]">{label}</dt>
            <dd className="text-[#4a564f]">{value}</dd>
          </div>
        ))}
      </dl>
      {(work.tags ?? []).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#e7decb] pt-3">
          {(work.tags ?? []).map((t: string, i: number) => (
            <span key={i} className="rounded-full bg-[#f5ecd2] px-2.5 py-0.5 text-xs text-[#9a7414]">
              {t}
            </span>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs leading-relaxed text-gray-400">{work.excerptNote}</p>
      <p className="mt-2 text-sm">
        <a href={work.workUrl} target="_blank" rel="noreferrer" className="ext-link">
          去 AO3 读完整版原文 →
        </a>
        <span className="text-xs text-gray-400">（完整版只走原文入口，本页不转载全文）</span>
      </p>
    </div>
  );
}

function SectionHead({ eyebrow, title, note }: { eyebrow: string; title: string; note?: string }) {
  return (
    <div className="mx-auto max-w-[44rem] text-center">
      <p className="read-eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-[22px] leading-snug sm:text-2xl">{title}</h2>
      {note && <p className="read-meta mt-3">{note}</p>}
      <hr className="read-rule mt-6" />
    </div>
  );
}

export default function InterestPage() {
  const stories = INTEREST_MATERIALS.filter((m: any) => m.cat === "story");
  const nonfic = INTEREST_MATERIALS.filter((m: any) => m.cat !== "story");
  const ao3ById = new Map(AO3_WORKS.map((w: any) => [w.id, w]));

  return (
    <div className="reading-page">
      <header className="mx-auto max-w-[44rem] text-center">
        <p className="read-eyebrow">兴趣阅读 · Reading for Pleasure</p>
        <h1 className="mt-3 text-3xl leading-snug">兴趣阅读</h1>
        <p className="guide-zh mt-4 text-left">
          两大类：故事类（BL 小说，AO3 作者免费发布作品）与非虚构和商业写作（理财类非虚构 + 商业写作范文）。
          排版与分级阅读同一套规则：正文干净、按钮隐形、重点词浅金色不加粗、点亮红色、语法分色与翻译是隐形入口、句末小点选中整句加浅色块分色。
          故事类只放自写中文导读 + 英文原文短节选，完整版走 AO3 原文入口，绝不转载全文。
        </p>
      </header>

      <div className="mt-5 flex justify-center">
        <SourceCredit compact />
      </div>

      <div className="mt-12">
        <SectionHead
          eyebrow="故事类 · AO3 作品精选"
          title="AO3 作品精选（作者免费发布）"
          note={`共 ${stories.length} 篇。每篇导读为原空间自写中文导读（单段，约 200 字：讲故事讲什么、主角、看点、为什么值得读、难度），正文字数以原文件为准——《In Another Life》196 字、《Slow Show》206 字、《All the Young Dudes》236 字（第三篇略超 200 字，原样保留，未改写压缩）。`}
        />
      </div>
      <div className="mt-10 space-y-12">
        {stories.map((m: any) => {
          const work = ao3ById.get(m.id) ?? m.ao3;
          const introLen = (m.intro ?? "").length;
          return (
            <article key={m.id} className="rounded-[20px] border border-[#e7decb] bg-[#fdfbf7] px-5 py-8 shadow-[0_1px_2px_rgba(20,35,30,0.04)] sm:px-10 sm:py-10">
              <header className="mx-auto max-w-[44rem] text-center">
                <p className="read-eyebrow">
                  {m.kind} · 难度 {m.level}
                </p>
                <h3 className="mt-3 font-serif text-[24px] font-bold leading-snug sm:text-[27px]">{m.title}</h3>
              </header>
              <div className="mx-auto mt-7 max-w-[44rem]">
                <p className="read-eyebrow">中文导读 · {introLen} 字</p>
                <div className="mt-3 rounded-r-xl border-l-[3px] border-[#9a7414]/60 bg-[#f7f3eb] px-5 py-4">
                  <p className="guide-zh">{m.intro}</p>
                </div>
                <Ao3Meta work={work} />
              </div>
              <hr className="read-rule mx-auto mt-7 max-w-[44rem]" />
              <div className="mx-auto mt-6 max-w-[44rem]">
                <p className="read-eyebrow">英文节选 · {m.sentences?.length ?? 0} 句</p>
                <p className="read-meta mt-2">
                  {m.excerptNote}
                  <br />
                  节选 {m.sentences?.length ?? 0} 句 · 全文 {work?.totalWords ?? ""} · 来源：{m.source}
                </p>
                <div className="mt-5">
                  <ArticleReader
                    sentences={m.sentences ?? []}
                    words={(m.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
                    sentenceNotes={AO3_NOTES[m.id]}
                    grammar={m.grammar}
                    quiz={m.quiz}
                    note="点句末小点选中整句；点浅金色重点词看词卡，单词卡与正文同词点击同步。"
                  />
                </div>
                <div className="mt-7 flex gap-2 border-t border-[#e7decb] pt-5">
                  <AudioButton
                    text={(m.sentences ?? []).map((s: any) => s.parts.map((p: any) => p.t).join("")).join(" ")}
                    label="🔊 节选朗读"
                  />
                </div>
                <HiddenDetails label="仿写 / 追问（点开）">
                  {m.imitate && <p className="text-sm">仿写：{m.imitate}</p>}
                  {m.inquiry && <p className="text-sm mt-1">追问：{m.inquiry}</p>}
                  {m.gist && <p className="text-sm mt-1">大意：{m.gist}</p>}
                  {(SOCRATIC[m.id] ?? []).length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm font-bold">苏格拉底追问（自己先猜）：</p>
                      <ul className="text-sm list-disc pl-5 space-y-1 mt-1">
                        {SOCRATIC[m.id].map((q: string, i: number) => (
                          <li key={i}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </HiddenDetails>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-16">
        <SectionHead
          eyebrow="非虚构和商业写作"
          title="理财类非虚构 + 商业写作范文"
          note={`共 ${nonfic.length} 篇：公版《巴比伦最富有的人》节选 1 篇、原创理财短文 2 篇、商业写作范文 1 篇。每篇附来源与全文翻译（默认隐藏）。`}
        />
      </div>
      <div className="mt-10 space-y-12">
        {nonfic.map((m: any) => {
          const fullZh: string[] = MATERIAL_FULL_ZH[m.id] ?? [];
          return (
            <article key={m.id} className="rounded-[20px] border border-[#e7decb] bg-[#fdfbf7] px-5 py-8 shadow-[0_1px_2px_rgba(20,35,30,0.04)] sm:px-10 sm:py-10">
              <header className="mx-auto max-w-[44rem] text-center">
                <p className="read-eyebrow">
                  {m.kind} · 难度 {m.level}
                </p>
                <h3 className="mt-3 font-serif text-[24px] font-bold leading-snug sm:text-[27px]">{m.title}</h3>
                <p className="read-meta mt-3">来源：{m.source}</p>
              </header>
              <hr className="read-rule mx-auto mt-7 max-w-[44rem]" />
              <div className="mx-auto mt-6 max-w-[44rem]">
                <p className="guide-zh">{m.intro}</p>
                {m.gist && <p className="guide-zh mt-4 text-[#5c6b64]">{m.gist}</p>}
              </div>
              <div className="mx-auto mt-7 max-w-[44rem] space-y-7">
                {(m.paragraphs ?? []).map((para: string, i: number) => (
                  <PlainReader
                    key={i}
                    text={para}
                    words={(m.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
                    cardNote={fullZh[i] ? `本段翻译：${fullZh[i]}` : undefined}
                  />
                ))}
              </div>
              <div className="mx-auto mt-7 flex max-w-[44rem] gap-2 border-t border-[#e7decb] pt-5">
                <AudioButton text={(m.paragraphs ?? []).join(" ")} label="🔊 全文朗读" />
              </div>
              <div className="mx-auto max-w-[44rem]">
                <HiddenDetails label="全文翻译（点开）">
                  {(fullZh ?? []).map((z: string, i: number) => (
                    <p key={i} className="text-sm leading-7 mt-1">{z}</p>
                  ))}
                </HiddenDetails>
                {m.concepts && (
                  <HiddenDetails label="概念讲解（点开）">
                    <ul className="text-sm list-disc pl-5 space-y-1">
                      {m.concepts.map((c: any, i: number) => (
                        <li key={i}>{typeof c === "string" ? c : `${c.term ?? ""}：${c.explain ?? c.desc ?? ""}`}</li>
                      ))}
                    </ul>
                  </HiddenDetails>
                )}
                {m.grammar && (
                  <HiddenDetails label="语法解析（点开）">
                    <ul className="text-sm list-disc pl-5 space-y-1">
                      {m.grammar.map((g: string, i: number) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </HiddenDetails>
                )}
                {m.quiz && (
                  <HiddenDetails label="理解自测（点开）">
                    {m.quiz.map((q: any, i: number) => (
                      <div key={i} className="text-sm mt-1">
                        <p>{i + 1}. {q.q}</p>
                        <p className="text-gray-600">{(q.options ?? []).join(" / ")}</p>
                        <details className="mt-1">
                          <summary className="cursor-pointer text-gray-400">答案</summary>
                          <p className="mt-1">{q.options?.[q.answer]}{q.explain ? ` —— ${q.explain}` : ""}</p>
                        </details>
                      </div>
                    ))}
                  </HiddenDetails>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-16">
        <SectionHead
          eyebrow="书单"
          title={`书单 · ${INTEREST_BOOKS.length} 本`}
          note="只附书目信息与购买/借阅入口，不转载受版权保护的全文。"
        />
      </div>
      <div className="mx-auto mt-8 grid max-w-[44rem] gap-6">
        {INTEREST_BOOKS.map((b: any, i: number) => (
          <article key={i} className="rounded-[20px] border border-[#e7decb] bg-[#fdfbf7] px-6 py-6 shadow-[0_1px_2px_rgba(20,35,30,0.04)] sm:px-8">
            <h3 className="font-serif text-xl font-bold leading-snug">{b.title}</h3>
            <p className="read-meta mt-2">
              {b.author} · {b.publisher} · {b.year} · 难度 {b.level} · {b.rights}
            </p>
            <p className="guide-zh mt-3 text-[15px]">{b.intro}</p>
            {b.tip && <p className="mt-2 text-sm leading-7 text-gray-600">读法：{b.tip}</p>}
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              {(b.links ?? []).map((l: any, j: number) => (
                <a key={j} href={l.url} target="_blank" rel="noreferrer" className="ext-link">
                  {l.label} →
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
      <FeynmanBox refKey="interest" label="兴趣阅读" pillar="reading" />
    </div>
  );
}
