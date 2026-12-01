import Link from "next/link";
import { MAP_LAYERS, MAP_NODES, SOCRATIC, TOPIC_EXTRAS } from "../../lib/content";
import { SourceCredit } from "../../components/SourceCredit";
import FeynmanBox from "../../components/FeynmanBox";

const TAB_ROUTES: Record<string, string> = {
  grammar: "/grammar",
  vocab: "/words",
  writing: "/writing",
  pron: "/pronunciation",
  esl: "/esl",
};

// Framework map — the original space's 12 clickable nodes, verbatim.
// 前置/后续 = the node before/after this one in the map order (the map
// itself is the sequence); 苏格拉底追问 = the node's SOCRATIC questions
// (fallback: its coreQuestion); 费曼入口 = the node's TOPIC_EXTRAS
// (collapsed) + the map-level FeynmanBox below.
export default function MapPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">框架地图</h1>
      <p className="mt-2 text-gray-700">
        英语这门学科，整张图长这样。本质先行：英语是用有限规则组合无限句子的系统——声音是地面，单词是零件，一词一谓是骨架，时态/从句/非谓语是骨架的生长方式，阅读写作听说是在骨架上用，CEFR 是量整栋楼高度的尺。从第 0 层开始往上点，不假设你会任何东西。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>

      <div className="mt-6 space-y-6">
        {MAP_LAYERS.map((layer: any) => {
          const nodes = MAP_NODES.filter((n: any) => n.layer === layer.name);
          return (
            <section key={layer.name}>
              <h2 className="text-lg font-bold">{layer.name} · {layer.cefr}</h2>
              <p className="text-sm text-gray-600 mt-1">{layer.hint}</p>
              <div className="mt-3 space-y-4">
                {nodes.map((n: any) => {
                  const idx = MAP_NODES.findIndex((x: any) => x.id === n.id);
                  const prev = idx > 0 ? MAP_NODES[idx - 1] : null;
                  const next = idx < MAP_NODES.length - 1 ? MAP_NODES[idx + 1] : null;
                  const qs: string[] = SOCRATIC[n.id] ?? [];
                  const extra = TOPIC_EXTRAS[n.id];
                  return (
                    <article key={n.id} id={n.id} className="rounded border bg-white p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#F5ECD2] px-2.5 py-0.5 text-[11px] font-bold text-[#9A7414]">{n.layer}</span>
                        <span className="rounded-full bg-[#EFE9DC] px-2.5 py-0.5 text-[11px] font-bold">{n.cefr}</span>
                      </div>
                      <h3 className="mt-2 font-bold text-lg">{n.title}</h3>
                      <p className="mt-1 text-sm text-gray-600">
                        前置：{prev ? `${prev.title}` : "无（这是起点）"} · 后续：{next ? `${next.title}` : "无（已到顶层）"}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed">
                        <span className="font-bold">核心问题：</span>{n.coreQuestion}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed">
                        <span className="font-bold">关键方法：</span>{n.keyMethod}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-gray-600">
                        <span className="font-bold text-gray-700">对应课程：</span>{n.course}
                      </p>
                      <details className="mt-3 text-sm">
                        <summary className="cursor-pointer text-gray-400">先讲本质 · 大白话（点开）</summary>
                        <div className="mt-2 space-y-2 leading-relaxed">
                          <p><span className="font-bold">本质：</span>{n.essence}</p>
                          <p>{n.plain}</p>
                          <p><span className="font-bold">例子：</span><span className="en">{n.exampleEn}</span> —— {n.exampleZh}</p>
                          <p><span className="font-bold">易错点：</span>{n.mistake}</p>
                          <p><span className="font-bold">练习：</span>{n.practice}</p>
                          <p><span className="font-bold">自测：</span>{n.selfTest}</p>
                          <p><span className="font-bold">它和前面什么连上了：</span>{n.connects}</p>
                        </div>
                      </details>
                      <details className="mt-2 text-sm">
                        <summary className="cursor-pointer text-gray-400">苏格拉底追问（点开，自己先猜）</summary>
                        <ul className="mt-2 list-disc pl-5 space-y-1">
                          {qs.length > 0 ? qs.map((q, i) => <li key={i}>{q}</li>) : <li>{n.coreQuestion}</li>}
                        </ul>
                      </details>
                      {extra && (
                        <div className="mt-2 space-y-2 text-sm">
                          <details>
                            <summary className="cursor-pointer text-gray-400">费曼输出 · 实际运用（先自己讲完再点开）</summary>
                            <ul className="mt-2 list-disc pl-5 space-y-1 text-gray-600">
                              {(extra.apply ?? []).map((a: string) => <li key={a}>{a}</li>)}
                            </ul>
                          </details>
                          <details>
                            <summary className="cursor-pointer text-[#9A7414]">费曼输出 · 参考学习答案（默认隐藏，点开对照）</summary>
                            <p className="mt-2 text-gray-600 leading-relaxed">{extra.reference}</p>
                          </details>
                        </div>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(n.linked ?? []).map((l: any) => (
                          <Link key={l.tab} href={TAB_ROUTES[l.tab] ?? "/"} className="rounded-full bg-black px-4 py-2 text-xs font-bold text-white">
                            去{l.label}深学这一站 →
                          </Link>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <p className="mt-6 text-sm text-gray-600">
        地图共 6 层 12 个节点（第 0 层地基 2 节点 · 第 1 层骨架 1 节点 · 第 2 层谓语长大 2 节点 · 第 3 层句子长大 3 节点 · 第 4 层用起来 3 节点 · 第 5 层标尺与远方 1 节点），全部已搬运。
        每课末尾都标了它和前面什么连上了；每站都有苏格拉底追问与费曼输出入口。
      </p>
      <FeynmanBox refKey="map" label="框架地图" pillar="esl" idKey="m-cefr" />
    </div>
  );
}
