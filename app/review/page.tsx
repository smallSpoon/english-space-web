import { REVIEW_INTERVALS } from "../../lib/ebbinghaus";

export default function ReviewPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">复习·错题</h1>
      <p className="mt-2 text-gray-700">
        艾宾浩斯复习：第一次学习当天，之后按第 1、2、4、7、15、30 天复习。
        答对延后、答错提前。错题本：连续答对两次出本。
      </p>
      <div className="rounded border bg-white p-4 mt-4">
        <h2 className="font-bold">复习间隔</h2>
        <p className="mt-2 text-sm">{REVIEW_INTERVALS.map((d) => `第 ${d} 天`).join(" → ")}</p>
      </div>
      <div className="rounded border bg-white p-4 mt-4">
        <h2 className="font-bold">今日到期（示例）</h2>
        <p className="mt-2 text-sm text-gray-600">示例数据：0 项到期。接通 Supabase 后，这里显示 review_items 表中 due_at ≤ 今天的项目，并可做自测（先答后看答案）。</p>
      </div>
      <div className="rounded border bg-white p-4 mt-4">
        <h2 className="font-bold">错题本（示例）</h2>
        <p className="mt-2 text-sm text-gray-600">示例数据：0 条错题。错题来源：阅读理解、语法自测、单词自测、写作必用词缺失、听力题、复习错误，附原题、你的答案、正确答案、错误原因（词义/语法/粗心/没记住）与回原文链接。</p>
      </div>
      <p className="mt-4 text-sm text-gray-500">需要登录后才能保存复习进度。Auth 接通见 README。</p>
    </div>
  );
}
