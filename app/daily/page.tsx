import SpeakButton from "../../components/SpeakButton";

const PACKS = [
  { level: "A1 · 第 1 级", title: "This Morning Is Special", text: "In the morning, I wake up at seven. I eat breakfast at home." },
  { level: "A1 · 第 2 级", title: "Yesterday Morning", text: "Yesterday morning, I woke up at seven. I ate breakfast at home." },
  { level: "A1 · 第 3 级", title: "This Morning Has Been Special", text: "This morning has been special because I have eaten breakfast at home before school." },
];

export default function DailyPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">每日三篇</h1>
      <p className="mt-2 text-gray-700">同一组目标单词在三篇中以不同时态和语法出现、难度依次增加：第 1 篇最简单（一般现在时、简单句），第 2 篇换时态或句式，第 3 篇再难一点（完成时、从句、被动、非谓语）。三篇末尾附“同一词三种用法”对照表。</p>
      <div className="space-y-4 mt-4">
        {PACKS.map((p, i) => (
          <article key={i} className="rounded border bg-white p-4">
            <div className="text-sm text-gray-500">{p.level}</div>
            <h2 className="font-bold">{p.title}</h2>
            <p className="mt-2">{p.text}</p>
            <div className="flex gap-2 mt-3"><SpeakButton text={p.text} label="🔊 全文朗读" /></div>
          </article>
        ))}
      </div>
      <p className="mt-4 text-sm text-gray-500">完整 42 组（6 级 × 7 天）待从原空间迁移；每日 07:30 定时生成为后续任务。</p>
    </div>
  );
}
