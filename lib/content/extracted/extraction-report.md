# 英语学习空间内容提取报告

- 提取时间：2026-12-01
- 原空间：`ying-yu-xue-xi-kong-jian`（Muse Space）
- 输出目录：`~/workspace/english-space-web/lib/content/extracted/`
- 方法说明：本子代理的工具箱里没有任务所述的 `artifact.list_actions / artifact.invoke_action / artifact.inspect`（加载 artifact 命名空间后仅有 restore / share / unshare 三个函数），因此改为等价的底层提取，二者内容同一来源、已逐项核对一致：
  - 静态正文：直接读取原空间源码 `~/workspace/ts-spaces/ying-yu-xue-xi-kong-jian/client/src/*.ts` 的数据模块（bun 执行导出，原样转 JSON，无改写）；
  - 动态/用户数据：直接读取原空间 `app.db`（SQLite），其表结构与 `server/src/actions.ts` 中 `listreview / getdailycontent / listwords / listoutputs / listmistakes` 的实现一一对应；`review_items` 的 75 个 item_key 与静态 `buildReviewCatalog()` 的 75 项逐键核对完全一致，证明 action 返回与静态目录同源；
  - `getdailycontent` 的行为按 `server/src/actions.ts` 源码逐字复现：取请求日期当天或此前最近一期，无内容则 `items: []`。
- 未改动 `~/workspace/english-space-web` 的任何页面/组件代码，只新增了 `lib/content/extracted/` 下的文件。

## 提取结果总览

| 类别 | 目标数 | 实际拿到数 | 是否完整 | 输出文件 |
|---|---|---|---|---|
| 长难句 | 21 句 | **21 句**（7 天 × 3 句） | ✅ 完整 | `extracted-long-sentences.json` |
| 每日三篇 | 42 组 | **42 组**（6 级 × 7 天），126 篇短文 | ✅ 完整 | `extracted-daily-three.json` |
| 写作打卡 | 7 篇 | **7 篇** | ✅ 完整 | `extracted-writing.json` |
| 写作范文句数 | 38 句 | **39 句**（见缺口说明 ①） | ⚠️ 计数口径差 1 句，正文无缺失 | 同上 |
| 雅思词 | 58 词 | **58 词** | ✅ 完整，但来源是独立空间（见缺口说明 ②） | `extracted-ielts.json` |
| 分级阅读文章 | 未定量 | **7 篇**（坡道 1：2 篇；坡道 2：3 篇；坡道 3：2 篇）+ RAZ 29 级 / 牛津阅读树 20 级对照表 | ✅ 完整 | `extracted-reading.json` |
| 兴趣阅读 | AO3 3 篇导读+节选 | **3 篇**（导读 + 开头短节选 5/7/7 句）+ 非虚构 4 篇 + 书单 7 本 | ✅ 完整（按版权规则只放节选） | 同上 |
| 每日定时生成 | 2026-12-01 起各日期 | 库里仅有 **2026-12-01 一期**（4 条）；12-02 至 12-07 请求会回落返回 12-01 同期内容 | ⚠️ 仅 1 期真实生成（见缺口说明 ③） | `extracted-daily-generated.json` |
| 复习目录（listreview） | — | **75 项**（long 28 / grammar 16 / writing 31） | ✅ 与静态目录逐键一致 | `raw/review-catalog.json`、`raw/db-yingyu.json` |
| 发音（附加） | — | **48 音标 + 自然拼读 7 阶段 + 455 词音标** | ✅ 完整（任务清单外附加） | `extracted-pronunciation.json` |

## 各类详情

### 1. 长难句 — 21/21 ✅
- 每句含 `text / translation / grammar（backbone 一词一谓主干）/ analysis（parts 逐项拆解）/ socratic 追问 / targetWord / day`，另按天分组保留 `days` 原结构及 `LONG_STYLE` 文风注解（21 条）。
- 附 `review_items_long` 28 项：21 句 + 7 个目标词复习项（含完整 prompt/answer/source_label/source_json），与 `listreview` 返回一致。
- 来源：`client/src/long-data.ts`（LONG_DAYS）、`client/src/sentence-notes.ts`（LONG_STYLE）、`app.db review_items`。

### 2. 每日三篇 — 42/42 ✅
- 6 级（A1–C2）× 7 天，每组 8 个目标词、3 篇短文，共 126 篇；每篇含 `ladder` 时态/句式梯度标注与 `forms` 逐词 `[本篇实际形式, 语法点, 为什么用这个形式]`，及逐句大白话翻译 `sentenceZh`。
- 另含每组的仿写、写一段、运用、参考讲法（`imitate / para / apply / ref`）。
- 来源：`client/src/daily-data.ts`（DAILY、LEVELS）、`client/src/daily-ladder.ts`（LADDER_PASSAGES，42 键全）、`client/src/daily-sentence-zh.ts`（DAILY_ZH，42 键全）。
- 校验：42 个包的 ladder 与逐句翻译键全部对齐；引号内句号按原空间切分规则亦算句界（如 A2-2 第 2 篇引语拆成两句），与源文件注释的校验规则一致，无错位。

### 3. 写作打卡 + 范文 — 7/7 篇 ✅，范文句数口径差 1 句
- 7 篇打卡（A1、A2、B1、B2、B1、C1、C2 各 1 篇），每篇含题目、任务、必用词（4–5 个，附音标）、苏格拉底追问、五步支架、参考范文、范文全文翻译（SAMPLE_ZH）、批改要点。
- 附 `review_items_writing` 31 项（必用词复习项）。
- ① 缺口说明：任务目标称“范文 38 句”；按“引号内句号亦算句界”的切分法统计，7 篇范文共 **39 句**（Day1:5、Day2:6、Day3:6、Day4:5、Day5:5、Day6:5、Day7:7）。1 句之差是切分口径差异（Day 3 书信体问候语等），范文正文已原样保存、未做任何增删；如按其他切分法计数请以文件内原文为准。

### 4. 雅思 58 词 — 58/58 ✅（来源特别说明）
- ② 缺口说明：**雅思 58 词不在 `ying-yu-xue-xi-kong-jian` 空间内**——该空间源码全文 grep `ielts / 雅思` 无任何结果。它属于独立空间 `ya-si-dan-ci-kong-jian`，本文件即从该空间的 `app.db` 的 `words` 表完整提取（58 行，全字段），文件内 `meta.warning` 已标注真实来源，迁移时请勿误标为英语空间内容。
- 每词含：UK/US 音标、中英文释义、词性、前缀/词根/后缀、词源、记忆法、词族、搭配、同义词、反义词、**2 句例句（英文 + 中文翻译 + 语境标注 + 词形）**、主题、频段。
- 主题分布：研究与方法 16、经济与社会 17、结构与过程 25。全部 58 词 UK/US 音标齐全，无缺失。

### 5. 阅读 — 分级阅读 7 篇 + 兴趣阅读 7 篇 ✅
- 分级阅读：7 篇文章（每篇含逐句分色段 + 单句翻译 + 整篇翻译 + 重点词 + 语法点 + 理解题），RAZ 29 级对照表、牛津阅读树 20 级对照表、139 条通用释义、句子卡补充讲解（RAMP_NOTES）。
- 兴趣阅读：7 篇材料——故事类 AO3 3 篇 + 非虚构/商业写作 4 篇（《巴比伦最富有的人》节选、理财 2 篇、商业写作范文 1 篇），附书单 7 本及非虚构 4 篇的全文翻译（MATERIAL_FULL_ZH）。
- AO3 三篇（只放导读 + 短节选，完整版走原文入口）：
  - 《In Another Life》作者 LittleLuxray，https://archiveofourown.org/works/5096105 ，Teen And Up，已完结，22,995 词，1/1 章；节选开头 5 句。
  - 《Slow Show》作者 mia_ugly，https://archiveofourown.org/works/20395261?show_comments=true&view_full_work=true ，Explicit，已完结，95,505 词，12 章；节选第 1 章开头 7 句。
  - 《All the Young Dudes》作者 MsKingBean89，https://archiveofourown.org/works/10057010 ，Mature，已完结（2017–2018），526,969 词，188/188 章；节选第 1 章开头 7 句。
  - 每篇的节选范围、作者、评级、标签、字数、章节、警告、作品链接均已原样保存于 `ao3_works` 与材料全文中；未转载任何全文。

### 6. 每日定时生成（getdailycontent）— 仅 2026-12-01 一期 ⚠️
- ③ 缺口说明：`app.db daily_content` 表里只有 **2026-12-01 一期 4 条**：ramp（坡道 2）、daily3（C2）、long、writing（A2）。按 action 的回落语义模拟请求：
  - `2026-12-01` → 返回当期 4 条（`fallback: false`）；
  - `2026-12-02` 至 `2026-12-07` → 均回落返回 **2026-12-01 的同一期内容**（`returned_date: 2026-12-01`，`fallback: true`），不是这些日期新生成的内容；
  - `2026-12-01` 之前请求 → 返回空（`items: []`）。
- 即：**12-02 起的每日 07:30 定时生成内容在库里不存在**（当日内容尚未生成或生成任务未写入库）。迁移后如需补齐，需重新跑每日生成任务；不要把 12-01 的内容当成 12-02 至 12-07 的内容展示。

### 7. 用户个人数据（仅样本参考，未当公共内容搬）
- `listwords`：认人档案词 6 个（earn、generous、giant、came、struggle、disruption），全量在 `raw/db-yingyu.json` 的 `word_friends` 中。
- `listoutputs`：费曼输出 0 条（空表）。
- `listmistakes`：错题 4 条（听力 2、阅读 2；1 条已解决、3 条待处理），全量在 `raw/db-yingyu.json` 的 `mistakes` 中；个人错题未混入任何公共内容文件。
- `progress`：11 条课程完成标记（未展开为内容）。

### 8. 附加：发音数据（任务清单外）
- `extracted-pronunciation.json`：48 个国际音标完整数据（舌位/气流/分步说明/最小对立对/例词）、自然拼读 7 阶段、455 个单词的英/美音标对照。

## 未搬运 / 待确认的缺口清单

1. **音频文件未搬运**：原空间 `client/src/assets/audio/` 有 1,888 个 mp3，另有 `assets/phonemes/` 音素音频，全空间共 9,680 个 mp3。记忆中“1936 个音频”与磁盘实际数（1,888）不一致，且音频需另行迁移（不在本次文本提取范围内）；`WORD_AUDIO / SOUND_AUDIO` 的词—音频映射未导出，如需请后续单独处理。
2. **2026-12-02 至 2026-12-07 的每日生成内容缺失**（见 §6③）：库里无这些日期的新内容，只有 12-01 一期的回落返回。
3. **范文句数口径差**：38（任务目标）vs 39（引号敏感切分统计），正文无缺失（见 §3①）。
4. **雅思词来源是独立空间**（见 §4②）：英语空间内无雅思内容，`extracted-ielts.json` 的 `meta` 已标注。
5. **复习目录中的语法点 16 项**：已随 `raw/review-catalog.json`（`kind=grammar` 的 16 项，含 prompt/answer/title/source_label）完整导出，未单独成文件；如需可从 raw 文件拆分。
6. **App.tsx 内嵌的其他零散文本**（如框架地图文案、听说篇课文、评估页文案）不在本次六类目标内，未提取；如迁移需要可后续补充。

## 文件清单

```
lib/content/extracted/
├── extracted-long-sentences.json   # 长难句 21 句 + 复习项 28
├── extracted-daily-three.json      # 每日三篇 42 组 / 126 篇
├── extracted-writing.json          # 写作打卡 7 篇 + 范文及全译 + 复习项 31
├── extracted-ielts.json            # 雅思 58 词（来源：独立雅思空间）
├── extracted-reading.json          # 分级阅读 7 篇 + 兴趣阅读 7 篇 + 书单 7 本
├── extracted-daily-generated.json  # getdailycontent 各日期返回（仅 12-01 真实一期）
├── extracted-pronunciation.json    # 附加：48 音标 + 自然拼读 + 455 词音标
├── extraction-report.md            # 本报告
└── raw/                            # 逐字源数据（审计用）
    ├── long-days.json  daily-packs.json  daily-ladder-passages.json
    ├── daily-sentence-zh.json  daily-levels.json
    ├── writing-days.json  writing-sample-zh.json
    ├── reading-materials.json  reading-books.json  reading-material-full-zh.json
    ├── ramp-articles.json  ramp-raz-levels.json  ramp-ort-levels.json  ramp-common-gloss.json
    ├── review-catalog.json  notes-ramp.json  notes-ao3.json  notes-long-style.json
    ├── pron-sounds.json  pron-ipa-layers.json  pron-phonics-stages.json  pron-tongue.json
    ├── word-ipa.json
    ├── db-yingyu.json              # app.db 全表：review_items 75 / daily_content 4 / word_friends 6 / outputs 0 / mistakes 4 / progress 11
    └── db-yasi-words.json          # 雅思空间 words 表 58 行
```

## 校验

- 全部 JSON 均通过解析校验；关键计数复核通过：长难句 21、每日三篇 42 组/126 篇、写作 7 篇、雅思 58 词、分级阅读 7 篇、兴趣阅读 7 篇、复习目录 75 项（与数据库逐键一致）、每日生成仅 12-01 一期。
- 所有正文均为原样复制，未编造、未改写、未补全；缺口均已如实记录在上。
