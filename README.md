# 英语学习空间 · 公开动态网站（v0.3.0）

把原 Muse 英语学习空间（slug: `ying-yu-xue-xi-kong-jian`）做成可公开访问、可交互、能保存数据的动态网站，给简历加分用。

技术栈：**Next.js 15（App Router）+ Vercel 部署 + Supabase（Postgres + Auth）+ Tailwind CSS**。

> 状态：v0.3.0。文本内容已全量迁移、登录与真实保存已接通（代码路径已写，见下“未核实项”）；每日 07:30 定时生成管线代码已写完并接通页面，未上线实测。
> 公开链接：https://english-space-web.vercel.app · GitHub：https://github.com/smallSpoon/english-space-web
> 搬运核对表：[`MIGRATION-CHECKLIST.md`](MIGRATION-CHECKLIST.md)（逐项：原空间模块 / 网站路由 / 状态 / 缺口）

## 来源 · 体系出处

本站语法框架来自 **B 站温州浪叶轩《真·零基础英语》**：语法核心一词一谓，单词认人法。

- 主合集《真·零基础英语》：https://www.bilibili.com/video/BV11tBLYWEch
- 认人法视频《记单词就是“认人”》：https://www.bilibili.com/video/BV1erJizfEbv

首页、框架地图、语法篇、单词篇、写作篇、发音篇、分级阅读、每日三篇、长难句、听说篇、复习·错题、兴趣阅读、国外体系各页均有来源标注，页脚每页都有可点击的来源行。名字是浪叶轩，不要写错。

## 已完成页面（13 个模块 + 登录）

| 路由 | 内容 | 状态 |
|---|---|---|
| `/` 总纲 | 定位（随时配套、系统学习、不是展示站）+ 学习闭环 + 今日到期 + 13 张模块卡 | v0.3.0 |
| `/map` 框架地图 | 6 层 12 节点全量字段（前置/后续、苏格拉底追问、费曼入口） | 已迁移 |
| `/grammar` 语法篇 | 一词一谓 + 17 课 + 语法点 16 项 + 长难句 21 句全量 + 费曼输出框 | 已迁移 |
| `/words` 单词篇 | 认人法 4 种模式 + 认人档案 6 词 + 雅思 58 词专区（搜索/主题筛选）+ 熟悉度保存 | 已迁移（自测词库仍 2 示例词，见缺口） |
| `/writing` 写作篇 | 写作打卡 7 篇全量 + 范文 39 句 + 全文翻译（默认隐藏）+ 费曼输出框 | 已迁移 |
| `/pronunciation` 发音篇 | 48 音标点按即读 + 口腔图（SVG 透视、可旋转/缩放、分步骤动画）+ 系统发音路线 3 段 8 课 + 自然拼读 7 阶段 + 455 词音标 | 已迁移（录音待迁移） |
| `/esl` 国外体系 | 5 理念 + CEFR 六级 + 成长路径 4 坡道 9 课 + 对照/嫁接/资源 | 已迁移 |
| `/reading` 分级阅读 | 分级阅读 7 篇全量 + RAZ 29 级 / 牛津树 20 级对照表 | 已迁移 |
| `/interest` 兴趣阅读 | 故事类 AO3 3 篇（导读+节选）+ 非虚构/商业写作 4 篇 + 书单 7 本 | 已迁移 |
| `/daily` 每日三篇 | 42 组全量（6 级 × 7 天，126 篇）+ 同一词三种用法对照表 + 今日生成区 | 已迁移 |
| `/sentences` 长难句 | 21 句全量，按天分组 | 已迁移 |
| `/listening` 听说篇 | 6 篇分级听力（A1–C1）+ 逐句翻译 + 测验 + 跟读/影子工作室 | 已迁移（录音待迁移） |
| `/review` 复习·错题 | 艾宾浩斯自测 + 错题本（两连对出本）+ 定级测试 18 题 + 学习统计，登录后真实写 Supabase | 已接通 |
| `/login` 登录 | 邮箱+密码注册/登录，登录后建/更新 profiles | 新增 |
| `/case-studies` 项目复盘 | 4 个真实案例 | 未动（按要求不修改） |

## 内容迁移数量（逐项核对，2026-12-01）

| 类别 | 目标 | 实际 | 说明 |
|---|---|---|---|
| 每日三篇 | 42 组 | **42 组 / 126 篇** | 6 级 × 7 天，含梯度标注、逐词形式标注、逐句翻译 |
| 长难句 | 21 句 | **21 句** | 7 天 × 3 句，含主干/拆解/翻译/追问/目标词 |
| 写作打卡 | 7 篇 | **7 篇** | A1–C2 |
| 写作范文句数 | 38 句 | **39 句** | 切分口径差 1 句（引号内句号亦算句界），正文无缺失 |
| 雅思词 | 58 词 | **58 词** | 来源：独立空间 ya-si-dan-ci-kong-jian，页面已标注来源 |
| 分级阅读 | 7 篇 | **7 篇** | 坡道 1：2 篇；坡道 2：3 篇；坡道 3：2 篇 + RAZ/ORT 对照表 |
| 兴趣阅读 AO3 | 3 篇 | **3 篇** | 导读 + 开头短节选 5/7/7 句，完整版只给 AO3 原文链接 |
| 兴趣阅读非虚构 | 4 篇 | **4 篇** | 巴比伦公版节选 + 理财原创 2 篇 + 商业写作范文 1 篇 |
| 书单 | 7 本 | **7 本** | 只附购买/借阅入口 |
| 48 音标 | 48 | **48** | 含舌位/气流/步骤/对错对比/最小对立对 |
| 自然拼读 | 7 阶段 | **7 阶段** | 附加 |
| 455 词音标 | 455 | **455 词** | 附加，可搜索 |
| 每日定时生成 | 2026-12-01 起 | **仅 2026-12-01 一期真实** | 12-02 至 12-07 均为回落，不当当日内容展示 |
| 复习目录 | — | **75 项** | 长难句 28 / 语法 16 / 写作 31，可一键加入个人账号 |

AO3 导读字数（原样，未改写）：《In Another Life》196 字、《Slow Show》206 字、《All the Young Dudes》236 字（第三篇略超约 200 字，原样保留）。

## 登录与保存（Supabase Auth Email + 表）

表见 `supabase/schema.sql`：`profiles` / `word_progress` / `review_items` / `mistakes` / `notes` / `outputs`（表已在 Supabase 建好，假设已建）。

- `/login`：注册+登录（邮箱+密码，signUp / signInWithPassword），登录后建/更新 profiles 行；Nav 显示登录状态（已登录显示邮箱+退出，未登录显示“登录”）。
- `/review`：登录后从 `review_items` 拉取今日到期（due_at ≤ 今天），自测答对/答错按艾宾浩斯 1/2/4/7/15/30 更新 step/due_at（`lib/ebbinghaus.ts`）；首次使用可一键加入 75 项复习目录。错题本：`mistakes` 表列表 + 新增（来源/原题/你的答案/正确答案/原因词义/语法/粗心/没记住）+ 连续答对两次出本。未登录显示提示并引导去 `/login`。
- `/words`：单词熟悉度存 `word_progress`（unfamiliar/familiar/mastered），登录后可标记；未登录用 localStorage 仅本地保存并明确标注“仅本机”。
- `/grammar`、`/writing`：各一个费曼输出框（大白话 + 例子 + 易错 + 连接四段模板 + 实际运用 + 参考学习答案 + 四点自检 /4 分），登录后存 `notes`（kind=feynman）与 `outputs` 表，并列出已保存的输出；实际运用与参考答案默认折叠、点开才显示。未登录提示登录。
- 所有保存操作失败时显示真实错误信息，不静默假装成功。

### Auth / Email 未核实项（重要）

- **Email 是否已启用未核实**：本仓库作者无 Supabase Dashboard 访问权限，无法核实。需在 Supabase Dashboard → Authentication → Providers 确认 Email 已启用，如未启用请手动开启，否则登录会失败。`supabase/schema.sql` 顶部已追加同样注释。
- **真实写入未实测**：本地无真实 Supabase 密钥（`.env.local` 不存在，构建时以未配置回落为准），本地构建与冒烟只验证页面返回 200 与代码路径；注册/登录、单词进度、复习、错题、笔记、费曼输出是否真的写进 Supabase，需上线后用真实账号实测（见下“上线后验证清单”）。不要把本地结果说成已实测写入成功。

### 上线后验证清单（父代理/用户在 Vercel 部署后做）

1. 打开 https://english-space-web.vercel.app/login 注册一个真实账号，确认能登录、Nav 显示邮箱；检查 Supabase `profiles` 表多了一行。
2. `/words` 标记一个雅思词为“已掌握”，刷新后仍显示，检查 `word_progress` 表。
3. `/review` 点“加入今日复习目录”，做一次自测答对/答错，检查 `review_items` 的 step/due_at 是否按 1/2/4/7/15/30 变化；新增一条错题、连答对两次，检查 `mistakes` 出本（删除）。
4. `/grammar` 与 `/writing` 各保存一条费曼输出（含实际运用与参考答案），检查 `notes`（kind=feynman）与 `outputs` 表，并确认列表里实际运用/参考答案默认折叠。
5. 确认 Supabase Dashboard → Authentication → Providers 里 Email 已启用；如登录报 provider 相关错误，先按此排查。
6. 在手机上验证：选中整句时句子卡与色块同框、重点词点亮同步、口腔图旋转/缩放正常。
7. 每日管线（上线后）：Vercel 设 `CRON_SECRET`、`SUPABASE_SERVICE_ROLE_KEY`；Supabase 建 `audio` bucket 并设公开读；在 `supabase/schema.sql` 中新表（`progress`、`daily_content`、`content_history`、`daily_jobs`）已执行；手动触发一次 `GET /api/cron/daily?key=<CRON_SECRET>&dry=1` 看生成与校验是否通过，再触发一次真实运行（不带 dry），检查 `daily_content` 是否新增当日 4 行、`content_history` 是否新增指纹、`daily_jobs` 是否为 ok、`/daily` 顶部“今日生成”是否出现且点读为内置男声录音；连续几天检查是否每天不一样、无重复指纹。
8. 音频抽查：从 Storage 下载一两句当日合成的 mp3，用 `scripts/tts-verify.mts` 测 F0 中位是否落在 80–180 Hz（男声范围），并听一下是否为自然男声、语速正常。

## 排版规则（已定好的原则，本次逐项落实）

- 正文干净、符合文字阅读习惯；翻译/语法/整篇翻译/仿写等都是隐形入口（灰色小字 `<details>`），默认只看到干净文章。
- 重点词和谓语有可见标记，但不加粗、正常字重，浅金色 `#f7e9b8`（未点前浅金色/浅黄色），点亮时红色（`#dc2626` 红底白字）；文章里的重点词与旁边单词卡/词组列表里的同一个词视觉完全统一、点击同步（同一 `activeWord` 状态）。
- 点句末小点选中整句：原文整句同步套浅色块底（`#fdf6d8`，`box-decoration-break: clone` 跨行不断块），字号、行高、字重与正文完全一样；色块内主语金、谓语红底白字、宾语和表语蓝、从句浅紫、修饰浅绿，与句子卡分色同一套颜色。
- 费曼输出的实际运用和参考学习答案默认隐藏，点开才显示。
- 不用大面积深色块压迫阅读；视觉只改了这一点，其他已定好的排版未动。

### 排版落实情况（2026-12-02 更新）

- **主谓宾自动切分**：已落实。原空间的一词一谓规则识别器已原样移植（`lib/plain-segment.ts`，`analyzePlainSentence`）：有 parts/role 切分的材料（分级阅读 7 篇、AO3 节选）直接用切分；纯文本材料（每日三篇、长难句、写作范文、非虚构）选中整句时由识别器实时算主干，找不到主干时只加浅色块、不硬凑分色，句子卡内有小字说明。未在手机上截到选中句加句子卡同框画面，待用户在手机上验证。
- **单词点读弹窗**：点单词显示意思/词性/音标/读音以单词卡面板实现（正文下方 + 词组列表同步），不是悬浮弹窗；符合“点一下才显示”的要求。

## 发音篇口腔图（本次补上）

- 第一版骨架只做了 48 音标点按即读，口腔图是漏了、还没搬，不是故意删的。本次补上。
- 实现：代码画的交互式 SVG 人体口腔 360 度透视图（侧面剖面，脸朝左），不是真人照片/视频。每个音标卡片有“口腔图”展开区：步骤动画（准备→发声→收尾，播放时自动走完）、可旋转（-30°～+30°）/缩放（1×～1.8×）、舌位标注、气流箭头、软腭/声带状态、对错对比、最小对立对。
- 数据来源：`extracted-pronunciation.json`，先读后用，未编造音标参数。
  - 逐音标数据：舌位预设（tip/blade/dorsum 坐标）、唇形（lipRound/lipOpen）、软腭（velum up/down）、声带（voicing）、气流类型（airflow）、发音点坐标与标注、发音步骤、对错对比、最小对立对。覆盖 48/48 音标。
  - 按音类给的通用描述：中立“准备”姿态、放松“收尾”姿态、双元音滑动终点（滑向 ɪ 用 frontNearHigh、滑向 ʊ 用 backNearHigh、滑向 ə 用 centralMid）；辅音分组（塞音/擦音/鼻音/流音）按每音标自身的 airflow 字段划分。
- 图音同步：点大音标字母或口腔图里的“点图读”按钮，读该音标本身（不是例词）。现状与局限：当前仍是浏览器 SpeechSynthesis 先行，TTS 无法直接读国际音标字母，用的是一一对应的近似音节（如 /iː/ 读拉长的 "eee"、慢速平稳）；/iː/ 按平稳肯定的长音读，bed 的 /e/ 图上舌位与步骤以提取数据为准，但 TTS 的音高/音质与原空间内置录音不完全一致，内置录音待迁移，不要声称已用内置录音验证。48 音标点按即读保留，像日语五十音一样点就能读。

## 每日 07:30 定时生成管线（v0.3.0 新增代码，未上线实测）

每天 07:30（Asia/Shanghai）生成新文章（分级阅读、每日三篇、长难句、写作打卡各一篇），逐句合成男声录音，验收通过才发布。成功不通知用户，只有失败才留记录。同一时间还写一条兴趣阅读章节记录（`kind='interest'`）：只记当天读哪本、第几章（按日期算，见 `lib/interest-daily.ts`），不生成文本、不合成音频；兴趣阅读页本身按日期算当天章节，管线没跑过也能显示。

### 配置

- Cron：`vercel.json`，`"30 23 * * *"`（UTC）= 每天 07:30 Asia/Shanghai（23:30 UTC 前一日）。Vercel Cron 每日一次是否在 Hobby 免费额度内，以 Vercel 当时套餐为准（不确定，不瞎写）。
- 路由：`app/api/cron/daily/route.ts`（GET，Node runtime，`maxDuration = 300`）。鉴权：`Authorization: Bearer CRON_SECRET` 或 `?key=CRON_SECRET`。
- 手动触发（供上线后验证）：`GET /api/cron/daily?key=<CRON_SECRET>&date=YYYY-MM-DD`（`date` 默认为当天上海日期）；`&dry=1` 只生成 + 校验，不合成音频、不写库。
- 读取：`GET /api/daily/today`（最新已发布一期，无需密钥）；`GET /api/daily/jobs?key=<CRON_SECRET>`（最近 14 次运行日志）。
- 页面：`/daily` 顶部“今日生成”区（`components/TodayGenerated.tsx`），用现有 `ArticleReader` / `DailyPackView` / `PlainReader` 渲染，与静态页同一套组件。

### 环境变量（Vercel 设置页填，不要写进代码或聊天）

| 变量 | 必需 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 是 | 已设（All Environments） |
| `SUPABASE_SERVICE_ROLE_KEY` | 是 | 仅服务端用（cron 写库 + Storage 上传）；泄露可绕过 RLS，务必只放 Vercel 服务端环境变量 |
| `CRON_SECRET` | 是 | 任意长随机字符串，cron 路由与 jobs 接口的鉴权口令 |
| `OPENAI_API_KEY` | 否 | 不设则只用手写题库生成；设了才启用 LLM 分支（见下） |
| `OPENAI_MODEL` | 否 | 默认 `gpt-4o-mini` |
| `OPENAI_BASE_URL` | 否 | 默认 `https://api.openai.com/v1` |

### Storage（需手动做）

Supabase Dashboard → Storage → 新建 bucket `audio`，设为公开读（public）。对象路径：`public/audio/YYYY-MM-DD/{kind}-{n}-{hash}.mp3`（`{hash}` 为句子文本哈希前 16 位，同句复用文件、新句新文件，旧音频不复用于不同句子）。bucket 未建或未公开时，上传失败会记入 `daily_jobs`，当日内容不发布。

### 生成流程

1. 生成（`lib/daily-gen/generate.ts`）：有 `OPENAI_API_KEY` 时先试 LLM（`lib/daily-gen/llm.ts`，JSON 模式，每种最多 2 次尝试，每次都要过 `validateGenerated()` 与去重检查）；LLM 失败或未配置时用手写题库（`lib/daily-gen/pools.ts`：分级阅读 7 / 每日三篇 7 / 长难句 7 / 写作 7，共 28 项；本地实测 `validateGenerated()` 28/28 通过）。
2. 录音（`lib/daily-gen/audio.ts`）：逐句 Edge-TTS 合成 → 上传 Storage。见下“TTS 服务与声线”。
3. 验收（`lib/daily-gen/verify.ts`）：见下“每日生成验收标准”。通过才写库发布。
4. 写库：`daily_content`（每种一行，`payload` 含音频 URL，`used_topics/used_words`，状态 published）+ `content_history`（每句指纹一行）+ `daily_jobs`（本次运行日志）。失败的种类不发布，上一期继续展示。

### TTS 服务与声线

- 服务：**Microsoft Edge read-aloud（Edge TTS）**，免费、无需密钥——用的是 Edge 浏览器同款合成端点，不是官方公开 API，端点或条款可能变化、重度使用可能被限流。代码是自研最小 WebSocket 客户端（`lib/daily-gen/edge-tts.ts`，用 `ws` + 按需代理），不依赖 `edge-tts` npm 包。合成内容全部为本站原创文本，不用任何版权受限音频。
- 声线：**`en-GB-RyanNeural`（男声）**，rate `+0%`（自然语速），pitch `+0Hz`。
- 端点迁移（2026 年 10 月）：旧端点 `speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1` 已全量 403，新端点 `api.msedgeservices.com/tts/cognitiveservices/websocket/v1`（同 trusted token）+ `Sec-MS-GEC` 握手头（SHA-256（5 分钟取整的 Windows file time ‖ token），大写十六进制；`Sec-MS-GEC-Version: 2-144.0.3717.0`；UA 含 `Edg/144.0.3717.0`）。代码先试新端点、再回落旧端点。
- 如改用其他 TTS 服务：用户需提供对应密钥——Azure 语音需 `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION`；OpenAI 语音需 `OPENAI_API_KEY`（已列）。当前 Edge-TTS 分支不需要这些。
- **未实测（诚实）**：沙箱内两个端点加 `Sec-MS-GEC` 后仍返回 HTTP 403（2026-12-02 实测；沙箱出口走 HTTP 代理，可能是代理导致，未证明）。本地合成未跑通。首次线上 cron 运行才是真测试；若线上也 403，任务记失败、当日不发布，不静默换声线。

### 备选 TTS 实测结果（为什么没选它们）

- Google 翻译 TTS（`translate.google.com/translate_tts`）：本地可出声（200，mp3，3.55 秒），但实测基频中位约 213 Hz（女声范围），不符合男声 80–180 Hz 要求，不用。
- StreamElements TTS：`https://api.streamelements.com/k/v2/speech` 返回 404，不可用。

## 去重规则（每日生成每天不一样）

实现位置：`lib/daily-gen/dedup.ts`（规则）+ `lib/daily-gen/generate.ts`（选用）+ `lib/daily-gen/verify.ts`（发布前复核）。规则写进脚本注释与本节，README 与代码一致。

- 生成前查库去重：候选内容先对全部历史做三项检查——① 主题不能与任何已发布主题相同（含静态存档）；② 目标词：**按模块分别**与该模块已生成历史比对，不与静态存档比、不跨模块比、不与当日其他模块比；③ 句子指纹不能与任何已发布句子相同（含静态存档）。指纹 = 文本小写、去标点去空白后的 SHA-256（前 16 位）。任一重复即丢弃候选、换下一个候选重试，最多 **10 次**（`MAX_RETRIES = 10`）；耗尽则记 `pool exhausted`，该种当日不发布，绝不悄悄发布重复内容。
- 为什么目标词要按模块分开比（2026-12-02 实测后定的范围，如实记录）：静态存档已有 399 个核心词（sun、rain、help、bridge、memory……），要求生成词避开全部静态词会让任何有限题库第一天就无法发布（长难句题库按设计复用课程本身的 7 个目标词）；各模块之间也共享核心词（memory、silence、hurry 在多个模块出现），且原空间的教学法本来就是当天单词跨模块重复（长难句与写作打卡重复运用当天单词）。全局比对经本地模拟验证只能撑 6 天，按模块比对才是题库设计的 7 天。主题与句子指纹仍是全局比对，所以没有任何一篇文章或句子会重复。
- 同一天内：四个模块的目标词可以重复（原空间教学法），主题与句子指纹仍须不同；`generateDay` 先对“当天开始前”的快照选齐四种、再统一标记已用。
- 轮换表（`lib/daily-gen/pools.ts`）：CEFR 等级按日轮换 `LEVEL_ROTATION = [A1, A2, B1, B2, C1, C2, A1]`；时态按日轮换 `TENSE_ROTATION`（7 种：一般现在时+简单句 / 一般过去时+并列句 / 现在进行时+从句 / 现在完成时+从句 / 一般过去时+从句 / 现在完成时+被动 / 混合时态+从句）；候选顺序从 `daysSinceEpoch(日期) % 池长` 开始，连续几天走遍池子而不是每天重复第一天。
- 已用清单存在数据库：`daily_content.used_topics / used_words`（每种一行）+ `content_history`（每句指纹一行，`fingerprint` 唯一；无公开读策略，仅 service-role 读写）。去重基线还包括静态存档（42 组每日三篇、21 句长难句、7 篇分级阅读、7 篇写作打卡、2026-12-01 真实一期），生成器永远不会重复站内已有的主题与句子。
- 题库覆盖期：每种 7 项，按去重规则可用 **7 天**（本地逻辑模拟：2026-12-02 至 12-08 每天 4 种齐全，第 8 天起 `pool exhausted`）。第 8 天起需补充题库或启用 LLM 分支（`OPENAI_API_KEY`）每天写新词，否则当日不发布并记日志——这是设计上限，不是故障。
- 录音去重：音频文件名含句子文本哈希（见上），同句复用文件、新句合成新音频，不复用旧音频文件给不同句子。
- **未实测**：本地无法跑通真实每日生成去重全链路（无真实库、无真实定时触发）；多日不重复需上线后连续几天验证并留证（看 `daily_jobs` 与 `content_history` 是否逐日新增、无重复指纹）。上述 7 天模拟只是本地逻辑模拟（无真实库/TTS/定时），不是线上实测。

## 每日生成验收标准（验收通过才发布）

实现位置：`lib/daily-gen/validate.ts`（字段校验）+ `lib/daily-gen/verify.ts`（验收总装）。验收在管线末尾静默运行，逐项如下：

| # | 验收项 | 要求 | 不通过时 |
|---|---|---|---|
| 1 | 逐词数据 | 每个目标词有意思 / 词性 / 音标（`ph` 必填）/ 认人特征 | 生成失败，不发布，记日志 |
| 2 | 逐句数据 | 每句有翻译；分级阅读每句有主谓宾切分（`parts` 拼回原文、含主语与谓语） | 生成失败，不发布，记日志 |
| 3 | 句子卡 | 选中句能出翻译 + 语法结构 + 重点词（与现有组件输入结构一致） | 生成失败，不发布，记日志 |
| 4 | 语法分色 | 切分角色齐全（主/谓/宾/从句/修饰），与现有分色同一套颜色 | 生成失败，不发布，记日志 |
| 5 | 翻译隐藏 | 单句翻译与整篇翻译默认隐藏、点开才显示（`<details>`） | 生成失败，不发布，记日志 |
| 6 | 全文翻译 + 全文朗读 | 超过一句话的文本有全文翻译入口与全文朗读按钮 | 生成失败，不发布，记日志 |
| 7 | 长难句 | 每句有语法分析（主干）+ 翻译，默认隐藏 | 生成失败，不发布，记日志 |
| 8 | 写作打卡 | 必用词 5 个 + 音标 + 参考范文（范文 + 全文翻译默认隐藏） | 生成失败，不发布，记日志 |
| 9 | 去重 | 主题 / 目标词 / 句子指纹与全部历史比对无重复 | 丢弃候选重抽，最多 10 次；耗尽不发布 |
| 10 | 音频存在 | 每句在 Storage 里有文件 | 自动重新合成补录 1 次；再失败不发布 |
| 11 | 音频时长 | 每句 MP3 时长 > 0 且在 0.3–120 秒合理范围（帧头解析，无 ffmpeg） | 自动重新合成补录 1 次；再失败不发布 |
| 12 | 男声 | 声线为 `en-GB-RyanNeural`（微软文档男声），rate/pitch +0 | 声线不对即不发布，不换女声顶替 |

- 生成模板复用现有组件（`ArticleReader` / `PlainReader` / `DailyPackView` / `AudioButton` / `HiddenDetails`），不另写简化版渲染。生成数据结构与现有页面组件输入结构一致（见 `lib/daily-gen/types.ts`），缺任一字段即视为生成失败。
- 音频补录规则：缺失或异常的音频自动重新合成补录，**最多重试 1 次**，成功后继续、不通知用户；连续失败才写失败日志，并阻止发布当日内容（保留上一期内容展示）。
- 男声 F0 范围依据：成年男性说话基频常规范围约 80–180 Hz（女性约 165–255 Hz），这是语音学常规参考范围。Vercel serverless 运行时没有 ffmpeg 解码器，cron 内无法自动测 F0，因此自动门控以声线元数据为准（`en-GB-RyanNeural` 男声），F0 以抽查脚本实测为准：`scripts/tts-verify.mts`（下载 mp3 → ffprobe/自相关法测 F0，中位须落在 80–180 Hz），结果记入运行日志。不要把 F0 说成 cron 内已自动测量。
- 日志位置：`daily_jobs` 表（每次运行一行：`ok` / `partial` / `failed` + `detail` JSON，含轮换、重试记录、失败原因）；读接口 `GET /api/daily/jobs?key=<CRON_SECRET>`。成功不通知用户。
- **未实测**：本地无法跑通真实验收全链路（无真实 TTS 成功样本、无 Storage、无定时触发）；需上线后验证第一期新文章功能是否完整（逐项打勾：点词、句子卡、语法分色、翻译隐藏、全文翻译/朗读、长难句分析、写作打卡、男声录音）。

## 音频现状（诚实版）

- 历史录音未搬运：原空间音频文件数口径不一致（提取报告称全空间共 9,680 个 mp3，与此前记忆 1,936 个不一致），一个文件都未搬运。页面点读当前优先用内置录音 URL（有则用），缺录音时退回设备语音并明确标注“设备语音（内置录音缺失）”，不假装是内置录音。
- 每日新文章的录音由上述 07:30 管线逐句合成（Edge-TTS 男声），不是历史录音的复用。
- 发音篇 48 音标仍为浏览器语音先行，图音同步未逐音标核实（/iː/ 长音、bed 的 /e/ 已知有问题，待内置录音复核）。

## 本地运行

```bash
cd english-space-web
npm install
cp .env.example .env.local   # 填 Supabase 的 URL 和 anon key（没有也可先跑示例内容）
npm run dev                  # http://localhost:3000
npm run build                # 生产构建（必须通过）
npm start
```

## Supabase 建表

1. 在 [supabase.com](https://supabase.com) 新建项目（免费版即可）。
2. Dashboard → SQL Editor → 粘贴 `supabase/schema.sql` → Run。
   建表：`profiles`、`word_progress`、`review_items`、`mistakes`、`notes`、`outputs`，含 RLS 草案（只能读写自己的行）。另有每日管线表 `progress`、`daily_content`、`content_history`、`daily_jobs`（`daily_content` 仅公开读已发布行；后两者无公开策略，仅 service-role 读写）。
3. Storage → 新建 bucket `audio` → 设为公开读（每日管线录音用，见上）。
4. Authentication → Providers → 确认 Email 已启用（手动开启，未核实，见上）。
5. Settings → API → 复制 Project URL 和 anon key，填进 `.env.local`：
   `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`。另在 Vercel 环境变量里加 `SUPABASE_SERVICE_ROLE_KEY` 与 `CRON_SECRET`（仅服务端，见上）。

## 部署到 Vercel

Vercel 已部署，GitHub 推送后自动部署。环境变量 `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` 已设。

**不要把真实密钥发在聊天里**，只填进 `.env.local`（已加入 `.gitignore`）和 Vercel 的环境变量设置页。

## 未完成清单（v0.3.0，如实记录）

- [ ] 音频未搬运：原空间音频文件数待核对——提取报告称全空间共 9,680 个 mp3（`client/src/assets/audio/` 1,888 个 + 音素音频等），与此前记忆 1,936 个不一致；口径差异未解决，一个音频文件都未搬运。发音/点读当前全部走浏览器语音（每日新文章除外，走管线合成的内置录音）。
- [ ] 每日 07:30 定时生成未上线实测：管线代码已写完（cron + 生成 + 去重 + 录音 + 验收 + 路由 + 今日生成区），但本地无法跑通真实全链路；Edge-TTS 在沙箱内 403 未证明可用；多日去重未连续验证。首次线上 cron 运行才是真测试，手动触发见上。
- [ ] Email 是否已启用未核实（见上）；真实写入未实测（见上线后验证清单）。
- [ ] `/words` 自测词库仍只有 2 个示例词（原词库未在提取中）；单词卡“回到原文”只链到模块页，未定位到具体句子。
- [ ] AO3 章节标题缺失（目录接口 HTTP 429，未编造）。
- [ ] 48 音标内置录音逐个核实未做（/iː/、bed 的 /e/ 等图音同步待内置录音复核）。

## 构建结果

- 本地 `npm run build`（2026-12-02，Next.js 15.5.29）：待本次填写；随后 `npx next start` 冒烟测试各路由返回码，见子代理汇报。
- 未完成项见上清单。

## 项目复盘 / 解决思路（`/case-studies`）

每个案例都按同一条思路链条写：**发现问题 → 定位原因（怎么查的、用什么证据）→ 提出方案 → 动手修复 → 验证结果 → 复盘收获**。4 个真实案例：

1. **/iː/ 被读成 ai / 带疑问的“疑”**：先分清是单词、音标还是映射错；播放映射链无错位；对已发布 p00 做 Praat 检测，共振峰 F1≈859→810、F2≈1162→1346，接近 ai 起点；音高曲线发现循环拼接（0.22s 周期重复）与疑问上扬（93→156Hz）。方案：只换录音本身，单次连续发声、平稳肯定的长音 i；验证共振峰 F1≈210–320、F2≈2200–2300。版权约束：IPA 官网与剑桥/牛津音频不能直接用，改用 Wikimedia Commons / Lingua Libre 真人录音。
2. **bed 的 /e/ 图音同步错**：密集轨迹检测发现旧 p02 是两段不同音高（约 110Hz 与约 200Hz）拼接，中途音高跳变；换成音高平稳 88–94Hz、共振峰 F1 515–599 / F2 1761–1950 的单次发声，替换后对发布文件本身复检。教训：换源不等于修好，换进来的文件也要逐个复检；检测器标记也要复核（DIP / FALL-STEEP 曾是误报）。
3. **整句读音机械女生 → 自然男生 Helio**：735 句此前全部无录音、靠设备女声朗读，这是根因；用标准男声 Helio（avocado_v2:MAI_03）、正常语速逐句录制内置音频（1017–1751 等，共新增 880 个 mp3，removed 0、changed 0）；old stone bridge 一句重录为 017.mp3（8.33 秒、F0 中位 93–94.6Hz）。范围收紧：没说到的保持不变，改动文件清单可查；版本不在保留列表时承认不知道，用构建记录找文件，不猜版本号。留证缺口：old stone bridge 本句句末点探针两次定位超时，未单独留帧。
4. **超过一句话的文本加全文朗读**：先盘点所有多句文本（分级阅读、每日三篇、兴趣阅读、长难句、写作篇、听说篇、范文），统一加“全文朗读”按钮，男声正常语速连读、再点停止；逐句点读保持原样。边界：每天 07:30 定时生成的新句子无预录音，点读退回设备语音。
