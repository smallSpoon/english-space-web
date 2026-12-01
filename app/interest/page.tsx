import { INTEREST_MATERIALS, AO3_WORKS, INTEREST_BOOKS, MATERIAL_FULL_ZH, AO3_NOTES, SOCRATIC } from "../../lib/content";
import { ArticleReader, PlainReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

function Ao3Meta({ work }: { work: any }) {
  if (!work) return null;
  return (
    <div className="mt-2 text-sm text-gray-600 space-y-1">
      <p>作者：{work.author} · 评级：{work.rating} · 状态：{work.status}</p>
      <p>字数：{work.totalWords} · 章节：{work.chapters} · 同人圈：{work.fandom}</p>
      <p>配对：{work.ship}</p>
      <p>警告：{work.warnings}</p>
      <p>标签：{(work.tags ?? []).join(" / ")}</p>
      <p className="text-xs text-gray-400">{work.excerptNote}</p>
      <p>
        <a href={work.workUrl} target="_blank" rel="noreferrer" className="underline">
          去 AO3 读完整版原文 →
        </a>
        <span className="text-xs text-gray-400">（完整版只走原文入口，本页不转载全文）</span>
      </p>
    </div>
  );
}

export default function InterestPage() {
  const stories = INTEREST_MATERIALS.filter((m: any) => m.cat === "story");
  const nonfic = INTEREST_MATERIALS.filter((m: any) => m.cat !== "story");
  const ao3ById = new Map(AO3_WORKS.map((w: any) => [w.id, w]));

  return (
    <div>
      <h1 className="text-2xl font-bold">兴趣阅读</h1>
      <p className="mt-2 text-gray-700">
        两大类：故事类（BL 小说，AO3 作者免费发布作品）与非虚构和商业写作（理财类非虚构 + 商业写作范文）。
        排版与分级阅读同一套规则：正文干净、按钮隐形、重点词浅金色不加粗、点亮红色、语法分色与翻译是隐形入口、句末小点选中整句加浅色块分色。
        故事类只放自写中文导读 + 英文原文短节选，完整版走 AO3 原文入口，绝不转载全文。
      </p>

      <div className="mt-3">
        <SourceCredit compact />
      </div>

      <h2 className="text-xl font-bold mt-6">故事类 · AO3 作品精选（作者免费发布）</h2>
      <p className="text-sm text-gray-500 mt-1">
        共 {stories.length} 篇。每篇导读为原空间自写中文导读（单段，约 200 字：讲故事讲什么、主角、看点、为什么值得读、难度），正文字数以原文件为准——《In Another Life》196 字、《Slow Show》206 字、《All the Young Dudes》236 字（第三篇略超 200 字，原样保留，未改写压缩）。
      </p>
      <div className="space-y-6 mt-3">
        {stories.map((m: any) => {
          const work = ao3ById.get(m.id) ?? m.ao3;
          const introLen = (m.intro ?? "").length;
          return (
            <article key={m.id} className="rounded border bg-white p-4">
              <h3 className="font-bold text-lg">{m.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{m.kind} · 难度 {m.level}</p>
              <p className="text-sm mt-2 leading-7">{m.intro}</p>
              <p className="text-xs text-gray-400 mt-1">中文导读（原样，{introLen} 字）</p>
              <Ao3Meta work={work} />
              <p className="text-sm text-gray-500 mt-3">{m.excerptNote}</p>
              <p className="text-sm text-gray-500">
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
              <div className="flex gap-2 mt-3">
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
            </article>
          );
        })}
      </div>

      <h2 className="text-xl font-bold mt-8">非虚构和商业写作 · 理财类非虚构 + 商业写作范文</h2>
      <p className="text-sm text-gray-500 mt-1">共 {nonfic.length} 篇：公版《巴比伦最富有的人》节选 1 篇、原创理财短文 2 篇、商业写作范文 1 篇。每篇附来源与全文翻译（默认隐藏）。</p>
      <div className="space-y-6 mt-3">
        {nonfic.map((m: any) => {
          const fullZh: string[] = MATERIAL_FULL_ZH[m.id] ?? [];
          return (
            <article key={m.id} className="rounded border bg-white p-4">
              <h3 className="font-bold text-lg">{m.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{m.kind} · 难度 {m.level}</p>
              <p className="text-sm mt-2 text-gray-700">{m.intro}</p>
              <p className="text-sm text-gray-500 mt-1">来源：{m.source}</p>
              {m.gist && <p className="text-sm mt-2 text-gray-700">{m.gist}</p>}
              <div className="mt-3 space-y-4">
                {(m.paragraphs ?? []).map((para: string, i: number) => (
                  <PlainReader
                    key={i}
                    text={para}
                    words={(m.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
                    cardNote={fullZh[i] ? `本段翻译：${fullZh[i]}` : undefined}
                  />
                ))}
              </div>
              <div className="flex gap-2 mt-3">
                <AudioButton text={(m.paragraphs ?? []).join(" ")} label="🔊 全文朗读" />
              </div>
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
            </article>
          );
        })}
      </div>

      <h2 className="text-xl font-bold mt-8">书单 · {INTEREST_BOOKS.length} 本</h2>
      <p className="text-sm text-gray-500 mt-1">只附书目信息与购买/借阅入口，不转载受版权保护的全文。</p>
      <div className="space-y-4 mt-3">
        {INTEREST_BOOKS.map((b: any, i: number) => (
          <article key={i} className="rounded border bg-white p-4">
            <h3 className="font-bold">{b.title}</h3>
            <p className="text-sm text-gray-600 mt-1">
              {b.author} · {b.publisher} · {b.year} · 难度 {b.level} · {b.rights}
            </p>
            <p className="text-sm mt-2">{b.intro}</p>
            {b.tip && <p className="text-sm mt-1 text-gray-600">读法：{b.tip}</p>}
            <div className="flex flex-wrap gap-3 mt-2 text-sm">
              {(b.links ?? []).map((l: any, j: number) => (
                <a key={j} href={l.url} target="_blank" rel="noreferrer" className="underline">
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
