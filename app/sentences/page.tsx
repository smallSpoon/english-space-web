import { LONG_SENTENCES } from "../../lib/data";
import SpeakButton from "../../components/SpeakButton";

export default function SentencesPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">长难句</h1>
      <p className="mt-2 text-gray-700">每日 3 句长难句，三句共用一个目标词。先自己拆，再点开对照：语法分析（一词一谓主干 + 修饰/从句/非谓语）与翻译默认隐藏。</p>
      <div className="space-y-4 mt-4">
        {LONG_SENTENCES.map((s, i) => (
          <article key={i} className="rounded border bg-white p-4">
            <p>{s.text}</p>
            <div className="flex gap-2 mt-3">
              <SpeakButton text={s.text} label="🔊 点读整句" />
              <SpeakButton text={s.text} label="🐢 慢速跟读" />
            </div>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-bold">先自己拆，再点开对照 ↓</summary>
              <p className="mt-2">翻译：{s.translation}</p>
              <p className="mt-1">语法：{s.grammar}</p>
            </details>
          </article>
        ))}
      </div>
    </div>
  );
}
