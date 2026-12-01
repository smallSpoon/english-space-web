# 英语学习空间 · 公开动态网站（骨架 v0.1.0）

把原 Muse 英语学习空间（slug: `ying-yu-xue-xi-kong-jian`）做成可公开访问、可交互、能保存数据的动态网站，给简历加分用。

技术栈（当前最高效常用的组合）：**Next.js 15（App Router）+ Vercel 部署 + Supabase（Postgres + Auth）+ Tailwind CSS**。

> 状态：第一步可部署骨架已完成，本地构建通过。**尚未部署上线**，也未接通真实账号。

## 已完成页面

| 路由 | 内容 |
|---|---|
| `/` 总纲 | 10 个模块入口 + Supabase 配置状态 |
| `/map` 框架地图 | L0–L5 六层（声音 / 词汇认人 / 一词一谓 / 时态句式 / 阅读写作 / CEFR 听说） |
| `/grammar` 语法篇 | 一词一谓 + 示例长难句（翻译/语法默认隐藏） |
| `/words` 单词篇 | 认人法，四种记忆模式（看英想中 / 看中文想英文 / 听音猜词 / 卡片翻转），示例 2 词 |
| `/writing` 写作篇 | 每日打卡说明 + 示例范文 My Morning（A1），参考答案默认隐藏 |
| `/pronunciation` 发音篇 | 48 个国际音标点按即读（像日语五十音），浏览器 SpeechSynthesis 先行 |
| `/reading` 分级阅读 | RAZ 29 级 / 牛津阅读树 20 级对照说明 + 示例文章 + 全文朗读 |
| `/daily` 每日三篇 | 同一组词三篇难度递进示例（A1 三级） |
| `/sentences` 长难句 | 每日 3 句示例，点读整句 + 慢速跟读 + 隐藏对照 |
| `/listening` 听说篇 | 示例听力 + 逐句翻译 + 全文朗读 |
| `/review` 复习·错题 | 艾宾浩斯 1/2/4/7/15/30 天，错题本两连对出本 |
| `/case-studies` 项目复盘 | 解决思路：发现问题 → 定位原因 → 方案 → 修复 → 验证 → 复盘，4 个真实案例 |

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
   建表：`profiles`、`word_progress`、`review_items`、`mistakes`、`notes`、`outputs`，含 RLS 草案（只能读写自己的行）。
3. Authentication → 启用 Email 登录。
4. Settings → API → 复制 Project URL 和 anon key，填进 `.env.local`：
   `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`。

## 部署到 Vercel

1. 把本目录推到 GitHub 新仓库（见下）。
2. 在 [vercel.com](https://vercel.com) 用 GitHub 登录 → Add New Project → 选该仓库。
3. Framework 选 Next.js，Environment Variables 填上面两个 `NEXT_PUBLIC_SUPABASE_*`。
4. Deploy。得到 `https://<项目名>.vercel.app` 公开链接。

GitHub 推送（示例）：

```bash
git init && git add . && git commit -m "English space web skeleton v0.1.0"
gh repo create english-space-web --public --source=. --push   # 需先装 gh 并登录
# 或在 github.com 新建空仓库后：git remote add origin <url> && git push -u origin main
```

## 需要用户提供的东西

- [ ] GitHub 账号（用于放代码、连 Vercel）
- [ ] Vercel 账号（可用 GitHub 登录，免费版即可）
- [ ] Supabase 账号 + 新建项目后的 Project URL 和 anon key（填 `.env.local` 和 Vercel 环境变量）
- [ ] 是否用自己的域名（可选；没有就先用 `*.vercel.app`）

**不要把真实密钥发在聊天里**，只填进 `.env.local`（已加入 `.gitignore`）和 Vercel 的环境变量设置页。

## 内容迁移（后续步骤，未完成）

原空间内容量很大，本步只放了少量真实示例，**不要把示例当成完整内容**：

- 48 音标内置录音 1,936 个 mp3 → 放 `public/audio/`，发音篇改走内置录音（当前为浏览器语音，/iː/ 需为平稳肯定的长音 i）
- 每日三篇 42 组（6 级 × 7 天）、长难句 21 句、写作打卡 7 篇、范文 38 句
- 分级阅读文章、兴趣阅读 AO3 节选（只放导读 + 节选，完整版走 AO3 原文入口）
- 雅思 58 词、单词认人档案、单词卡双向链接
- 每日 07:30 定时生成：Vercel Cron + Supabase 写库（生成任务只能写数据库，不能往客户端加音频文件，新句子点读会退回设备语音——与原空间同一边界）
- Auth 登录页、复习自测交互、错题本交互、笔记保存（表已建好，页面交互待接）

## 项目复盘 / 解决思路（`/case-studies`）

每个案例都按同一条思路链条写：**发现问题 → 定位原因（怎么查的、用什么证据）→ 提出方案 → 动手修复 → 验证结果 → 复盘收获**。4 个真实案例：

1. **/iː/ 被读成 ai / 带疑问的“疑”**：先分清是单词、音标还是映射错；播放映射链无错位；对已发布 p00 做 Praat 检测，共振峰 F1≈859→810、F2≈1162→1346，接近 ai 起点；音高曲线发现循环拼接（0.22s 周期重复）与疑问上扬（93→156Hz）。方案：只换录音本身，单次连续发声、平稳肯定的长音 i；验证共振峰 F1≈210–320、F2≈2200–2300。版权约束：IPA 官网与剑桥/牛津音频不能直接用，改用 Wikimedia Commons / Lingua Libre 真人录音。
2. **bed 的 /e/ 图音同步错**：密集轨迹检测发现旧 p02 是两段不同音高（约 110Hz 与约 200Hz）拼接，中途音高跳变；换成音高平稳 88–94Hz、共振峰 F1 515–599 / F2 1761–1950 的单次发声，替换后对发布文件本身复检。教训：换源不等于修好，换进来的文件也要逐个复检；检测器标记也要复核（DIP / FALL-STEEP 曾是误报）。
3. **整句读音机械女生 → 自然男生 Helio**：735 句此前全部无录音、靠设备女声朗读，这是根因；用标准男声 Helio（avocado_v2:MAI_03）、正常语速逐句录制内置音频（1017–1751 等，共新增 880 个 mp3，removed 0、changed 0）；old stone bridge 一句重录为 017.mp3（8.33 秒、F0 中位 93–94.6Hz）。范围收紧：没说到的保持不变，改动文件清单可查；版本不在保留列表时承认不知道，用构建记录找文件，不猜版本号。留证缺口：old stone bridge 本句句末点探针两次定位超时，未单独留帧。
4. **超过一句话的文本加全文朗读**：先盘点所有多句文本（分级阅读、每日三篇、兴趣阅读、长难句、写作篇、听说篇、范文），统一加“全文朗读”按钮，男声正常语速连读、再点停止；逐句点读保持原样。边界：每天 07:30 定时生成的新句子无预录音，点读退回设备语音。

## 构建结果

- 本地 `npm run build`（2026-12-01，Next.js 15.5.29）：`✓ Compiled successfully`，生成 14 个静态页（11 条业务路由 + _not-found 等），首屏 JS 约 103–107 kB/页；随后 `npx next start -p 3100` 冒烟测试，`/`、`/map`、`/pronunciation`、`/review`、`/words`、`/daily` 均返回 200，首页与发音篇含预期文案。注意：早期装的 Next 15.1.6 有安全漏洞提示，已升级到 15.5.29。
- 未完成项：未部署上线；未接通 Supabase 真实账号；发音为浏览器语音而非内置录音；内容仅为示例；无登录页；复习/错题为展示页，无真实交互保存。
