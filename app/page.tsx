import Link from "next/link";
import { isSupabaseConfigured } from "../lib/supabase";

const CARDS = [
  { href: "/map", title: "框架地图", desc: "L0 地基 → L5 标尺与远方，6 层 12 个节点，可点击。" },
  { href: "/grammar", title: "语法篇", desc: "一词一谓，每日长难句，三句共用一个目标词。" },
  { href: "/words", title: "单词篇", desc: "认人法：单词本身的特征，不是学习者的特质。" },
  { href: "/writing", title: "写作篇", desc: "每日写作打卡，必用词 + 音标，7 篇按 A1–C2 分层。" },
  { href: "/pronunciation", title: "发音篇", desc: "48 个国际音标 + 自然拼读，点按即读。" },
  { href: "/reading", title: "分级阅读", desc: "RAZ 29 级、牛津阅读树 20 级对照，三个坡度。" },
  { href: "/daily", title: "每日三篇", desc: "同一组词三篇难度递进，同一词三种用法对照表。" },
  { href: "/sentences", title: "长难句", desc: "每日 3 句长难句，语法分析与翻译默认隐藏。" },
  { href: "/listening", title: "听说篇", desc: "听力理解 + 跟读评估，全文朗读。" },
  { href: "/review", title: "复习·错题", desc: "艾宾浩斯 1/2/4/7/15/30 天，错题本两连对出本。" },
  { href: "/case-studies", title: "项目复盘", desc: "怎么解决问题的思路链：发现问题 → 定位原因 → 方案 → 修复 → 验证 → 复盘，4 个真实案例。" },
];

export default function Home() {
  return (
    <div>
      <h1 className="text-3xl font-bold">英语学习空间</h1>
      <p className="mt-2 text-gray-700">
        按 B 站浪叶轩的体系：语法核心是一词一谓，单词用认人法。
        先问后讲再输出：苏格拉底式追问 + 费曼输出，讲不清处标回头补。
      </p>
      <p className="mt-2 text-sm rounded border bg-white px-3 py-2">
        数据状态：Supabase {isSupabaseConfigured ? "已配置（.env.local）" : "未配置 — 当前用示例内容展示，登录与保存功能待接通，见 README。"}
      </p>
      <div className="grid sm:grid-cols-2 gap-4 mt-6">
        {CARDS.map((c) => (
          <Link key={c.href} href={c.href} className="rounded border bg-white p-4 hover:shadow">
            <div className="font-bold">{c.title}</div>
            <div className="text-sm text-gray-600 mt-1">{c.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
