import Link from "next/link";
import { LONG_SENTENCES } from "../../lib/data";
import SpeakButton from "../../components/SpeakButton";

export default function GrammarPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">语法篇 · 一词一谓</h1>
      <p className="mt-2 text-gray-700">一句话先找一词一谓，再挂修饰。每日长难句：每天 3 句，三句共用一个目标词，语法分析与翻译默认隐藏、点开对照。</p>
      <h2 className="text-lg font-bold mt-6">示例长难句</h2>
      <div className="mt-3 space-y-4">
        {LONG_SENTENCES.map((s, i) => (
          <article key={i} className="rounded border bg-white p-4">
            <p>{s.text}</p>
            <div className="flex gap-2 mt-3"><SpeakButton text={s.text} label="🔊 点读整句" /></div>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-bold">先自己拆，再点开对照 ↓</summary>
              <p className="mt-2">翻译：{s.translation}</p>
              <p className="mt-1">语法：{s.grammar}</p>
            </details>
          </article>
        ))}
      </div>
      <p className="mt-4 text-sm"><Link href="/sentences" className="underline">去长难句页 →</Link></p>
    </div>
  );
}
