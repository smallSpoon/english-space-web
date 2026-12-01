// Daily-three pack renderer — ONE component for both the static archive
// (42 packs, 8 target words) and the daily generated packs (5 target
// words). Same components, same fields, same hidden-by-default
// translations: the generated version is never a simplified render.
// Static packs carry extra imitate/para/apply/ref blocks; generated
// packs do not, and the block is simply omitted then.
// Pack shape (either):
//   { level, day?, date?, theme, targetWords: [{w,pos,zh,f,ph?}],
//     passages: [{index?,title,text,gist,ladder,forms,sentenceZh,
//                  sentenceAudio?}], imitate?, para?, apply?, ref? }

"use client";

import { PlainReader, HiddenDetails } from "./reader";

export function packWords(pack: any) {
  return (pack.targetWords ?? []).map((w: any) => ({
    w: w.w,
    pos: w.pos,
    zh: w.zh,
    f: w.f,
    phonetic: w.phonetic ?? w.ph,
    colloc: w.colloc,
  }));
}

export default function DailyPackView({ pack }: { pack: any }) {
  return (
    <article className="rounded border bg-white p-4">
      {/* 包头照搬原空间 daily.tsx:204：h4 宋体 18px / font-black，
          “{level} · Day {day}（{date}）— {theme}”（网站沿用中文“第 X 天”说法）。
          网站旧版漏了日期、用了 font-bold 且无宋体，7 天 × 6 级共 42 组同改。 */}
      <h2 className="font-serif-d text-lg font-black">
        {pack.level} · 第 {pack.day} 天
        {pack.date ? <span className="text-sm font-normal text-[var(--dim)]">（{pack.date}）</span> : ""} — {pack.theme}
      </h2>
      <p className="aux mt-1">
        {pack.levelDesc ?? ""} {pack.lengthNote ?? ""} · 每组 {(pack.targetWords ?? []).length} 个目标词
      </p>
      <div className="mt-3 space-y-5">
        {(pack.passages ?? []).map((ps: any, pi: number) => (
          <section key={ps.index ?? pi}>
            <h3 className="font-bold">
              第 {ps.index ?? pi + 1} 篇 · {ps.title}
              <span className="font-normal aux"> — {ps.ladder} · {ps.gist}</span>
            </h3>
            <div className="mt-2">
              <PlainReader
                text={ps.text}
                words={packWords(pack)}
                sentenceZh={ps.sentenceZh}
                sentenceAudio={ps.sentenceAudio}
                showSpeakAll
              />
            </div>
            <HiddenDetails label="逐句翻译">
              <ol className="list-decimal pl-5 space-y-1">
                {(ps.sentenceZh ?? []).map((z: string, i: number) => (
                  <li key={i}>{z}</li>
                ))}
              </ol>
            </HiddenDetails>
          </section>
        ))}
      </div>
      <HiddenDetails label="同一词三种用法对照表">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="border-b py-1 pr-2">目标词</th>
                <th className="border-b py-1 pr-2">第 1 篇</th>
                <th className="border-b py-1 pr-2">第 2 篇</th>
                <th className="border-b py-1 pr-2">第 3 篇</th>
              </tr>
            </thead>
            <tbody>
              {(pack.targetWords ?? []).map((w: any) => (
                <tr key={w.w} className="align-top">
                  <td className="py-1 pr-2">{w.w} <span className="text-gray-500">{w.pos} {w.zh}</span></td>
                  {[1, 2, 3].map((n) => {
                    const f = pack.passages[n - 1]?.forms?.[w.w];
                    return (
                      <td key={n} className="py-1 pr-2">
                        {f ? (
                          <>
                            <span className="bg-[#f7e9b8] px-0.5 rounded-sm">{f[0]}</span>
                            <br />
                            <span className="text-gray-600">{f[1]}</span>
                            <br />
                            <span className="text-gray-500">{f[2]}</span>
                          </>
                        ) : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </HiddenDetails>
      {(pack.imitate || pack.para || pack.apply || pack.ref) && (
        <HiddenDetails label="仿写 / 写一段 / 运用 / 参考讲法">
          {pack.imitate && <p className="text-sm"><span className="text-gray-500">仿写：</span>{pack.imitate}</p>}
          {pack.para && <p className="text-sm mt-1"><span className="text-gray-500">写一段：</span>{pack.para}</p>}
          {pack.apply && <p className="text-sm mt-1"><span className="text-gray-500">运用：</span>{pack.apply}</p>}
          {pack.ref && <p className="text-sm mt-1"><span className="text-gray-500">参考讲法：</span>{pack.ref}</p>}
        </HiddenDetails>
      )}
    </article>
  );
}
