import Link from "next/link";
import { isSupabaseConfigured } from "../lib/supabase";
import { SourceCredit } from "../components/SourceCredit";
import DueTodayBadge from "../components/DueTodayBadge";

const CARDS = [
  { href: "/map", title: "框架地图", desc: "L0 地基 → L5 标尺与远方，6 层 12 个节点全量：每节点有本质、大白话、例子、易错点、自测、前置/后续与苏格拉底追问。" },
  { href: "/grammar", title: "语法篇", desc: "一词一谓：句子解剖演示 3 句、谓语自测 4 题、6 层 17 课（先问后讲）、语法点 16 项、每日长难句 21 句全量。" },
  { href: "/words", title: "单词篇", desc: "认人法：认人四级 + 认人档案（原空间 6 词）+ 雅思 58 词专区（来源：雅思单词空间），可搜索筛选，登录后保存熟悉度。" },
  { href: "/writing", title: "写作篇", desc: "每日写作打卡 7 篇全量（A1–C2），范文 39 句及全文翻译默认隐藏。" },
  { href: "/pronunciation", title: "发音篇", desc: "48 个国际音标 + 口腔图（可旋转/缩放、分步骤动画）+ 自然拼读 7 阶段 + 系统发音路线图 3 段 8 课 + 455 词音标。" },
  { href: "/esl", title: "国外体系", desc: "外国人学英文：五个核心理念、CEFR 六级、4 条成长坡道、手把手四步、9 课进度、对照中国教材、嫁接、合法资源 9 条。" },
  { href: "/reading", title: "分级阅读", desc: "分级阅读 7 篇全量，RAZ 29 级、牛津阅读树 20 级对照，三个坡度，每篇配苏格拉底追问。" },
  { href: "/interest", title: "兴趣阅读", desc: "故事类 AO3 3 篇（导读+节选+追问）与非虚构/商业写作 4 篇，另附书单 7 本。" },
  { href: "/daily", title: "每日三篇", desc: "42 组全量（6 级 × 7 天，126 篇），同一词三种用法对照表。" },
  { href: "/sentences", title: "长难句", desc: "21 句全量，按天分组，语法分析与翻译默认隐藏。" },
  { href: "/listening", title: "听说篇", desc: "分级听力 6 篇全量（A1 对话 → C1 讲座）+ 理解题（答错自动进错题本）+ 整句跟读测评。" },
  { href: "/review", title: "复习·错题", desc: "艾宾浩斯 1/2/4/7/15/30 天，错题本两连对出本，CEFR 定级测试 18 题 + 学习统计，登录后真实保存。" },
  { href: "/case-studies", title: "项目复盘", desc: "怎么解决问题的思路链：发现问题 → 定位原因 → 方案 → 修复 → 验证 → 复盘，4 个真实案例。" },
];

export default function Home() {
  return (
    <div>
      <h1 className="text-3xl font-bold">英语学习空间</h1>
      <p className="mt-3 text-base leading-relaxed">
        这不是一个展示站，而是一个随时可以配套学习的系统：随时随地打开就能学（手机/电脑响应式），
        配套原英语空间体系走（B站温州浪叶轩《真·零基础英语》：语法核心一词一谓，单词认人法），
        系统学习从零基础逐层到进阶——框架地图 6 层 12 节点，每个节点有前置和后续、苏格拉底追问与费曼输出，
        每日更新（每日三篇 / 长难句 / 写作打卡 / 分级阅读），复习错题按艾宾浩斯闭环。不碎片化。
      </p>
      <div className="mt-3">
        <SourceCredit />
      </div>

      <section className="rounded border bg-white p-4 mt-4">
        <h2 className="font-bold">学习闭环 · 每天怎么用这个空间</h2>
        <ol className="mt-2 list-decimal pl-5 space-y-1 text-sm leading-relaxed text-gray-700">
          <li>早上：看<Link href="/daily" className="underline">今日更新</Link>（每日三篇 / 长难句 / 写作打卡 / 分级阅读各一篇，07:30 定时生成）。</li>
          <li>按<Link href="/map" className="underline">框架地图</Link>走：从当前层开始，每课先追问、再讲逻辑、最后费曼输出。</li>
          <li>读的时候点词存进<Link href="/words" className="underline">认人档案</Link>，词在各篇里的出现记录会帮你重复遇见。</li>
          <li>每天回<Link href="/review" className="underline">复习·错题</Link>：今日到期先自测再看答案，错题两连对才出本。</li>
        </ol>
        <div className="mt-3">
          <DueTodayBadge />
        </div>
        <p className="mt-2 text-sm text-gray-600">
          今日更新入口：<Link href="/daily" className="underline">每日三篇</Link>
          {" · "}
          <Link href="/sentences" className="underline">长难句</Link>
          {" · "}
          <Link href="/writing" className="underline">写作打卡</Link>
          {" · "}
          <Link href="/reading" className="underline">分级阅读</Link>
        </p>
      </section>

      <p className="mt-4 text-sm rounded border bg-white px-3 py-2">
        数据状态（v0.3.0）：文本内容已迁移（每日三篇 42 组、长难句 21 句、写作打卡 7 篇、雅思 58 词、分级阅读 7 篇、兴趣阅读 7 篇、48 音标、听力 6 篇、框架地图 12 节点、语法 17 课、发音 8 课、国外体系 9 课、定级测试 18 题）；
        音频待迁移（原空间音频文件数待核对：提取报告称 9,680 个，与此前记忆 1,936 个不一致，未搬运）；
        每日 07:30 定时生成管线已写、尚未上线实测（仅 2026-12-01 一期真实生成内容）。
        Supabase {isSupabaseConfigured ? "已配置" : "未配置（本地构建回落）"}；登录见 <Link href="/login" className="underline">/login</Link>。
      </p>
      <p className="mt-2 text-sm text-gray-500">
        每日定时生成：库里仅有 2026-12-01 一期（分级阅读、每日三篇 C2、长难句、写作 A2 各 1 条），12-02 至 12-07 的请求在原空间会回落返回 12-01 的同一期内容，本站不把回落内容当成当日内容展示。
      </p>
      <div className="grid sm:grid-cols-2 gap-4 mt-6">
        {CARDS.map((c) => (
          <Link key={c.href} href={c.href} className="rounded border bg-white p-4 hover:shadow">
            <div className="font-bold">{c.title}</div>
            <div className="text-sm text-gray-600 mt-1">{c.desc}</div>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-gray-500">
        搬运核对：见项目根目录 <span className="en">MIGRATION-CHECKLIST.md</span>（原空间 11 个标签页 + 今日生成 + 定级测试逐项打勾，缺项如实列出）。
        样式与配色保持原空间原样（浅金色重点词不加粗、点亮红色、干净正文、隐形按钮），只做了手机/电脑响应式适配。
      </p>
    </div>
  );
}
