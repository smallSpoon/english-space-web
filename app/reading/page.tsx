import SpeakButton from "../../components/SpeakButton";

export default function ReadingPage() {
  const text = "The old stone bridge still carries the villagers who cross the river every morning to sell vegetables in the town market.";
  return (
    <div>
      <h1 className="text-2xl font-bold">分级阅读</h1>
      <p className="mt-2 text-gray-700">RAZ 分 29 级、牛津阅读树分 20 级对照；三个坡度：自然拼读 → 分级阅读 → 广泛阅读 → 学术英语。点单词显示意思、词性、音标和读音；重点词浅金色，未点前浅黄、点亮时红。</p>
      <article className="rounded border bg-white p-4 mt-4">
        <h2 className="font-bold">示例文章 · 老石桥（A1）</h2>
        <p className="mt-2">{text}</p>
        <div className="flex gap-2 mt-3">
          <SpeakButton text={text} label="🔊 全文朗读" />
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-bold">全文翻译 / 解析答案（默认隐藏）↓</summary>
          <p className="mt-2">那座老石桥如今每天早上还承载着村民过河去镇上卖菜。</p>
        </details>
      </article>
      <p className="mt-4 text-sm text-gray-500">完整分级文章、逐句翻译、单词卡双向链接待从原空间迁移。</p>
    </div>
  );
}
