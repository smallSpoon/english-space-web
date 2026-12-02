"use client";

import { useState } from "react";
import PastFold from "../../components/PastFold";

type Case = {
  id: string;
  title: string;
  problem: string;
  diagnose: string[];
  plan: string;
  fix: string;
  verify: string;
  lesson: string;
};

const CASES: Case[] = [
  {
    id: "1",
    title: "/iː/ 被读成 ai / 带疑问的“疑”",
    problem:
      "用户在发音篇点图示里的 /iː/，听到的是 ai；后来又说读成了带疑问上扬的“疑”，像在问“是你吗？”，而不是很坚定的长音 yi。例句单词 sheep 本身没错，错的是图示音标字母本身的发音。",
    diagnose: [
      "先分清错在哪一层：是例句单词错、还是音标字母错、还是图示同步错？用户澄清是图示里的音标字母本身，缩小范围到 48 个音标的录音文件与播放映射。",
      "核对播放映射链：音标卡 id=iː → playSync → speakSound → SOUND_AUDIO[\"iː\"] → assets/phonemes/p00.mp3。映射没有错位，上一版构建产物的 p00 字节与源文件 MD5 一致，排除“播错文件”的可能。",
      "对已发布的 p00 做声学检测（Praat 逐帧）：共振峰 F1≈859→810、F2≈1162→1346，不是长音 i（应约 F1 250–300、F2 2300 以上），反而接近低元音/双元音 ai 的起点，与用户听到的 ai 吻合。",
      "再查音高曲线：上一版录音是把一小段元音循环拼接延长的，F0 在 0.2–0.5s 内 108→126→119→111，约 0.22s 周期重复；中段 0.50–0.64s 响度塌到 20dB，有气口断点。另一版音高从 93Hz 上扬到 156Hz，是疑问语调——这就是“疑”的来源。",
    ],
    plan: "不换映射，只换录音本身：用单次连续发声、平稳肯定的长音 i 重录，音高不带疑问上扬、不带迟疑的“呃”开头；检测标准同时看共振峰（F1/F2 落在 /iː/ 范围）与音高曲线（平稳、无跳变、无断点），而不是只听一遍感觉。",
    fix: "把 p00 换成慢速录音里一整段连续 0.66 秒的单次发声，音高平整为恒定 125Hz（不拼接、不循环）。IPA 官网与剑桥/牛津音频因版权不能直接用，最终 37 个音换成 Wikimedia Commons / Lingua Libre 的真人 IPA 录音（CC BY-SA 3.0 / CC0），其余用单次连续发声合成并逐条核对。",
    verify:
      "复检新 p00：响度 70–76 全程无塌陷，F0 平滑、F1≈210–320、F2≈2200–2300，落在 /iː/ 范围，与 /aɪ/ 起点（F1≈800、F2≈1250）完全不同；另一轮复测 F1≈230–250、F2≈2550。留证缺口如实记录：曾有一轮只检测了候选样本、没有证据证明正确录音已替换进 p00，后续改为对替换后的 p00 本身重新跑共振峰检测留证。",
    lesson:
      "用户的一句话“读成 ai”不能直接当结论，要先定位是单词、音标还是映射错；数字证据（共振峰 + 音高曲线）比“听起来像”更可靠；循环拼接省事，但会在音高上留下周期性破绽；版权是硬约束，权威音频不能用时要说清楚、换合法来源，而不是盗链。",
  },
  {
    id: "2",
    title: "部署到网站后，1920px 宽屏处处不匹配",
    problem:
      "部署到网站后，在 1920px 宽屏下发音篇和菜单栏处处不匹配：菜单栏从两行变单行后变矮了；发音篇左侧栏贴在左边缘，右侧留白很大，越宽越不对称；吸顶容器吸不住，自由滑动时 /ʃ/、/ʒ/ 卡片被切掉上半截。",
    diagnose: [
      "菜单栏：00:56 那轮把导航从 max-w-5xl 两行改成 max-w-7xl 桌面单行，高度从原来两行约 86px 掉到单行约 53px。不是底色和层级那轮改的，那轮只改了底色和层级，高度没动。",
      "左右不对称：发音篇左侧栏在 1440px 以上用 fixed 贴左边缘，左边距 0px，右边距 240px；1920px 时右边距变成 480px，越宽越不对称。两边的模块一个贴边、一个居中，布局不可能好看。",
      "吸顶吸不住：容器自然顶约 y=225，吸顶 top 是 112px，要滚 113px 页面它才吸住，可页面最多只能滚约 81px——容器从头到尾就没吸住过，一直在正常文档流里跟着页面上下滑。调 top、调容器高都只能换一个数字，修不掉。",
      "卡片被切：/ʃ/、/ʒ/ 卡是被右侧内部滚动区的顶边（约 y=182）拦腰截断的，不是被菜单栏（底边约 y=108–115）切的；大标题上半部被遮，是页面滚动把页首推到了固定菜单栏底边下面。两处都是“页面滚动 + 内部滚动”两套滚动打架。",
    ],
    plan: "不猜数字，量出来再定：先把菜单栏高度量回去，再把左右改成对称居中，最后去掉吸顶——整页不再产生页面滚动，只让右侧内部滚动区滚动，滚停时半截的卡自动吸到整张可见。",
    fix: "菜单栏只把桌面内边距改成 lg:py-7，回到约 85px，只差原来两行 1px，仍是单行。发音篇整页收成 920px 居中块，1440px 时左右各 260px 对称，1920px 时左右各 500px。吸顶彻底去掉：根元素定高、overflow-hidden，标题是 flex-none，唯一能滚的是右侧内部滚动区，并加滚动吸附，48 张音标卡 snap-start，滚停时半截的卡自动吸到整张可见。",
    verify:
      "03:35–03:37 实测：自由滑动三屏后 /ʃ/、/ʒ/ 大号符号还是看不到，大标题上半部仍被菜单栏遮住——上一轮的修法没生效。改完再测（03:41–03:48，硬刷新）：多次自由滑动停在不同位置，/ʃ/、/ʒ/ 大号符号每次都完整；大标题完整显示；左右顶部约 y=260 对齐；三个入口切换正常。留证缺口如实记录：分组标题“辅音 · 塞擦/鼻音/近音 · 14 个音……”在多个停位上仍只剩下面一半字形、被右侧滚动区上沿半切，顶部边缘的裁切在标题处还没修干净。",
    lesson:
      "宽屏不是把桌面版放大：尺寸、吸顶、留白要按宽度分开算。吸顶能不能吸住，要算“页面能滚多少”和“要滚多少才吸住”两笔账，上一轮算式的前提全是猜的数字，两个都错了。自由滑动的落点是任意的，任何一行都可能正好卡在边缘，靠吸附才能保证停下时是整张卡，而不是半张。",
  },
  {
    id: "3",
    title: "样式不统一：各处各改各的，没有共同标准",
    problem:
      "各处样式各改各的，没有统一标准：每日三篇难易度说明丢了红色和字号；分级阅读和兴趣阅读一度被改成发明的书本式层级；其他页面页首还是发明的样式；长难句日期、主题英文、谓语加粗各改各的；音标卡中文加粗太显眼、例词没加粗。",
    diagnose: [
      "以原空间为标准逐项对照。每日三篇难易度说明，原空间 daily.tsx:238 是 11px 加粗、红色 #C8432B、浅红底 #F9E8E2 的圆角 pill，网站旧版把它塞进篇标题后面，用的是未定义的 aux 灰色 class，红色和字号全丢了。",
      "分级阅读和兴趣阅读，对照原空间 theme.css、reading.tsx、ramp.tsx、cleanread.tsx：正文应是 Georgia 15px、标题 18px 加粗衬线、导读 13px、卡片圆角 14px，发明的书本式层级把这些全改了。",
      "其他页面页首，对照原空间 App.tsx 的 SectionHead：标题 24px 加粗、12px 红色眉题、14px 金边导读，网站用的是 30px 标题加 16px 导读，发明的。",
      "音标卡，对照原空间的 .en：音标用 Georgia 正体，中文说明只是辅助，应是 11px 正常字重淡色，例词加粗。网站旧版反过来了：中文加粗太显眼，例词没加粗；音标符号还因为无衬线字体缺 IPA 字形、按字回退到别的字体，看起来歪斜变形。",
    ],
    plan: "统一标准就是原空间，照搬，不发明：逐项列出原空间的尺寸颜色，网站按表改回来；只改样式，不改内容和功能；改完用预渲染数数核对。",
    fix: "每日三篇：难易度 pill 回到每篇标题下方单独一行，42 组 × 3 篇 = 126 个，class 与原空间一字不差；词组卡、包头来源标注、全文翻译入口一并按原空间补回。分级阅读和兴趣阅读：恢复原空间排版，正文 Georgia 15px、标题 18px、导读 13px、卡片圆角 14px、外部链接红色加粗下划线、AO3 入口红底白字。长难句：日期括号改成 14px 正常字重灰色，主题英文改成红色大写，目标词卡拆成三行。音标卡：中文说明改成 11px 正常字重淡色，例词加粗，卡片等高（中文预留两行），音标符号改用 .en 正体。",
    verify:
      "构建通过；预渲染核对：红色难度 pill 126 个，“今日词组”42 个，“同一词三种用法”42 个；阅读页发明的类名 0 处；音标卡预渲染核对，/ɔː/ 卡中文 11px 正常淡色、door 加粗。留证缺口如实记录：其他页面页首尚未统一成原空间的 SectionHead，仍是发明的 30px 标题加 16px 导读；谓语加粗已按原空间恢复（重点词不加粗的规则不覆盖谓语）。这两处没统一完，写出来，不冒充全统一了。",
    lesson:
      "样式不统一的根因是没有一个共同标准，各人各改各的。标准必须是原件（原空间的尺寸颜色），不是感觉；照搬要逐项对照着搬，搬完用预渲染数数核对；没统一完的地方写出来，不冒充全统一了。",
  },
];

export default function CaseStudiesPage() {
  // 客观分析小节默认折叠，点大标题旁的“展开 ↓”才显示，再点“收起 ↑”收回；
  // 折叠样式照搬发音篇本质块（rounded-full border px-3 py-1 text-xs bg-white）。
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [aiEvalOpen, setAiEvalOpen] = useState(false);
  const [softSkillsOpen, setSoftSkillsOpen] = useState(false);
  return (
    <div>
      <h1 className="text-3xl font-bold">项目复盘 / 解决思路</h1>
      <p className="lede mt-2">
        这里讲的不是“做了什么”，而是“怎么解决问题”。复盘分七节：最核心的一段原话、隐藏的知识结构、从个人出发到框架与血肉、面对困难的做法、调试与适配、五条规矩，最后是三个案例。每个案例都按同一条链条写，数字与结论以构建记录为准，留证缺口如实写出，不冒充已验证。最后是总结，和三个默认折叠的小节：客观分析、AI 评价、隐藏的软实力。
      </p>

      <article className="rounded border bg-white p-5 mt-6">
        <h2 className="text-lg font-bold">一、复盘：难在后期的细节更改</h2>
        <p className="text-sm text-gray-700 mt-1">项目复盘 其实难在后期的细节更改，靠的是个人的判断，而判断来自于个人的审美和知识结构的完整，细节的补充，内容的取舍，做出区别于ai自动生成的作品，完完全全符合个人的使用习惯和需求，前期指令可以保留空间和余地，后期的更改指令就需要精准，清晰和明确。也就是沟通能根据专业给出精准的描述，不停的调试需要耐心和对成品的最终把控</p>
      </article>

      <article className="rounded border bg-white p-5 mt-6">
        <h2 className="text-lg font-bold">二、复盘：隐藏的知识结构</h2>
        <section className="mt-3">
          <h3 className="font-bold">隐藏的知识结构是指什么</h3>
          <p className="text-sm text-gray-700 mt-1">隐藏的知识结构，是指对项目内容的专业了解深浅程度，和项目需求的选取。也就是对内容的筛选和把控，是人的审美。此英文学习网站，就是结合个人的系统的学习思维模式和中式英文苦手的痛点，找到了匹配个人思维模式的学习教程——浪叶轩的一词一谓加认人法——搭建而成。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">知识结构不是一上来就完整的</h3>
          <p className="text-sm text-gray-700 mt-1">不是一上来就知识结构完整、丰富的。一开始只有痛点和目标：中式英文苦手的痛点，和“随时可以配套学习、系统性的学习工具”这个清晰的目标，完整的知识结构是没有的。知识结构是在做项目的过程中一层一层建起来的：先有清晰的目标和个人的学习思维模式，再找到匹配的教程——浪叶轩的一词一谓加认人法，再搭框架、再填血肉、再一轮一轮调试，知识结构才慢慢完整、丰富起来。</p>
          <p className="text-sm text-gray-700 mt-1">建起来的办法，就是不停的找、不停的学、不停地产生痛点：找匹配的教程、找资料素材、找问题；学底层逻辑、学框架、学视觉和阅读。每学一点，就产生新的痛点；每解决一个痛点，就产生新的需求——比如学会了“一词一谓抓骨架”，就想要长难句主谓宾色块；学会了分清重点和次重点，就想要把全站的点击说明删掉。知识结构就是这样，找一点、学一点、痛一点、再解决一点，一层一层建起来的。</p>
        </section>
        <section className="mt-3">
          <p className="text-sm text-gray-700 mt-1">作为非专业人士，这个系统性的英语学习动态网站，是我用嘴说的——提要求、讲问题、做判断，一轮一轮改出来的。我不懂代码、不懂设计、不教英语，能做的就是把问题说精准、靠审美和知识结构做判断、靠反复调试和耐心收口。这是我在这个项目里的做法。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">隐藏的英语学习底层结构</h3>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">一词一谓。</span>语法篇的核心：一个句子一个谓语，谓语是句子的骨架。长难句主谓宾色块（主语金、谓语红底白字、宾语蓝、从句浅紫、修饰浅绿）和听说篇“句子在声音里也有主干，就是重读词”，都是同一条逻辑——先抓骨架，再看修饰。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">认人法。</span>记单词像认人，认的是单词本身的特征：词形、发音、词根词缀、词性变化、常见搭配、易混词。多打招呼、重复遇见，单词卡、认人档案、艾宾浩斯复习（第 1、2、4、7、15、30 天）都是这条逻辑长出来的功能，不是零散加的。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">框架地图。</span>6 层 12 个节点，从零基础到进阶，每个节点有大白话解释、例子、易混点和自测。地图是骨架，语法、单词、写作、发音、阅读这些模块都挂在它上面，知识不是模块孤立的。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">发音三个层次。</span>音（音标与拼读决定单个词）、重音（决定词的骨架）、节奏（连读与弱读决定整句话）。发音篇的两条主线——48 个国际音标和自然拼读——只解决第一层“音”，重音和节奏在后面的路线图里。所以大标题后接“发音的三个层次”那一行，不是装饰，是把整篇的地图先亮出来。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">每日三篇难度递进。</span>同一组目标词在三篇里以不同词形、不同时态、不同语法、不同句法位置出现：第一篇最简单（一般现在时、简单句），第二篇换时态或句式，第三篇再难一点（完成时、从句、被动语态、非谓语）；每次出现都标时态和语法点并讲清为什么用这个形式，三篇末尾附“同一词三种用法”对照表。难度是设计出来的，不是随便找三篇文章拼在一起。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">长难句主谓宾色块。</span>21 句逐句手写分段：主语金、谓语红底白字、宾语蓝、从句浅紫、修饰浅绿，下面再配一条主干栏，只拼主语、谓语、宾语。颜色不是装饰，是把“一词一谓抓骨架”这条逻辑画在句子上。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">分级阅读坡道。</span>RAZ 分 29 级、牛津阅读树分 20 级，两体系级别对照表；三个坡度：自然拼读到分级阅读、分级阅读到广泛阅读、广泛阅读到学术英语。坡道的意思是：每一级都知道自己从哪来、往哪去，零基础的人能一级一级往上走。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">做判断时用的方法</h3>
          <p className="text-sm text-gray-700 mt-1">专业问题交给专业工具，但最终判断自己做：代码让 AI 写，/iː/ 的音高和共振峰让 Praat 检测——但“读成 ai、带疑问的‘疑’，要读成坚定平稳的长音 yi”这个判断，是我用耳朵听出来的；难易度说明的标准，是我对照原空间找出来的。工具给的是执行和证据，判断给的是方向和标准。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">为什么这就是优点</h3>
          <p className="text-sm text-gray-700 mt-1">非专业人士 + 底层结构 + 严格把控，三样合在一起才是这个项目的样子：不懂代码，就不纠结实现细节，只看“做出来对不对”；有底层结构，每个细节改动都有依据；严格把控，实测不过就再修一轮，修到亲眼看到才算过。成品和 AI 一键生成的模板不太一样，也符合我个人的使用习惯和需求——因为它从头到尾都是按我的判断长出来的。</p>
        </section>
      </article>

      <article className="rounded border bg-white p-5 mt-6">
        <h2 className="text-lg font-bold">三、复盘：从个人出发，到目标建构框架，再填充血肉</h2>
        <section className="mt-3">
          <h3 className="font-bold">出发点：从个人思维、学习习惯和弱点出发</h3>
          <p className="text-sm text-gray-700 mt-1">这个项目不是从技术出发，不是从展示出发，是从我自己的思维、学习习惯和弱点出发的。<span className="font-bold">注意力不集中</span>，所以阅读材料里重点词和谓语要有可见标记，让注意力有落点——重点词不加粗、正常字重、浅金色，点亮变红；但也不能全是无差别单词，点开词卡密密麻麻会引起畏难情绪。<span className="font-bold">学习要从底层逻辑和本质出发，知识要显式连通，不是碎片化浏览</span>，所以要有框架地图、苏格拉底追问加费曼输出、长难句主谓宾色块——每一处都在回答“它和前面什么连上了”。<span className="font-bold">发音要从 0 到 1 系统学</span>，所以要有 48 个国际音标加口腔图、自然拼读两条线，而不是零散的发音技巧。每一个功能背后，都先有一个“我这个人是怎么学的、哪里会卡住”。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">清晰的目标建构了整个框架</h3>
          <p className="text-sm text-gray-700 mt-1">目标不是模糊的“学英语”，是清晰的：<span className="font-bold">随时可以配套学习、系统性的学习工具，不是展示站</span>；从零基础到进阶、从底层逻辑到应用输出；按浪叶轩一词一谓加认人法体系，配框架地图、每日三篇、长难句、写作打卡、发音两条线、复习错题。这个清晰的目标决定了整个框架长什么样，每个模块为什么在那里：框架地图是总纲，一词一谓是语法骨架，认人法是单词方法，每日三篇、长难句、写作打卡是每天的练习，发音两条线是从 0 到 1 的声音系统，复习错题是闭环。目标一变，框架就得变；目标清楚，框架才立得住。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">框架搭好后，再一层一层填充血肉</h3>
          <p className="text-sm text-gray-700 mt-1">框架是骨架，血肉是具体内容，没有血肉，框架就是空的。血肉是按目标一层一层填进去的，不是堆上去的：42 组每日三篇、21 句长难句、7 篇写作打卡、58 个雅思词、7 篇分级阅读、6 篇听说、48 个音标加口腔图、92 张自然拼读卡、3 篇 AO3 兴趣阅读、复习错题 75 项。每一块血肉都挂在框架的某一层上：每日三篇挂在“每天练”上，长难句挂在“一词一谓”上，分级阅读挂在“坡道”上，复习错题挂在“闭环”上。每一块都能数出来，才算真的填进去了。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">对视觉和阅读的要求</h3>
          <p className="text-sm text-gray-700 mt-1">正文干净、符合文字阅读习惯；重点词不加粗、正常字重、浅金色，点亮变红；日期括号变小变灰，主题英文变红；全站删掉“点这里、点卡片”类点击说明，靠视觉让人一看就知道能点；发音篇大标题后接“发音的三个层次”那一行，大标题才不突兀。阅读材料中重点词和谓语要有可见标记，让注意力有落点，但不能全是无差别单词——点开词卡密密麻麻会引起畏难情绪。视觉要求就一条：干净、有层级、注意力有落点，不给学习增加负担。</p>
        </section>
      </article>

      <article className="rounded border bg-white p-5 mt-6">
        <h2 className="text-lg font-bold">四、复盘：面对困难时，怎么克服</h2>
        <section className="mt-3">
          <h3 className="font-bold">定位问题：说得准，才修得准</h3>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">精准描述问题。</span>不说“发音不对”，而是说“错的是第二个长音 /iː/，不是第一个短音 /ɪ/，读成了带疑问上扬的‘疑’，要读成坚定平稳的长音 yi”。位置、对象、错法、要改成的样子，四样一次说清，修起来也清楚一些。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">拿真实数据和原空间当标准对照。</span>单词卡释义覆盖率 17.4% 是算出来的，不是感觉“很多词没有释义”——全站可点单词里只有 17.4% 有释义，近七成点开是“暂无释义”，修完后回到 73.6%（按词）、90.4%（按出现次数），只出现一次的 512 个词仍如实显示暂无释义，不现编意思。有数字、有原件，改没改好，看数字就知道了。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">动手修复：只改点名处，修不好就再修一轮</h3>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">只改点名处，其他地方保持不变。</span>反复划的线是“没说到的保持不变”：每日三篇照搬只动每日三篇相关样式，内容和功能不动。改错了就恢复，并逐项列出改了什么、没改什么、恢复了什么。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">遇到困难不放弃，反复调试；实测不过就再修一轮。</span>发音篇吸顶修了一轮又一轮；每一轮都是修完再测、测完如实写过没过，修一次就宣布完成是不够的。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">收尾把控：耐心，和对成品的最终把控</h3>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">耐心。</span>调到凌晨 03:38 还在改，说的是“弄好再睡”，不是“明天再说”。一轮一轮地改、测、再改，靠的就是不赶时间、不跳步骤。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">对成品的最终把控。</span>验收标准在自己手里：本质块默认折叠、左右顶部对齐，每一项都要在真机实测里亲眼看到才算过，构建通过不等于做完了。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">判断的来源：审美、知识结构，和内容取舍</h3>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">审美和知识结构完整。</span>判断不是凭感觉：每一处改动后面都有“重点、次重点、辅助资料”的层级在撑着，分不清层级，样式再多也是乱的。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">内容取舍。</span>来源标注、缺口标注、学习方法文字保留；兴趣阅读导读回到第一次出现时的信息量，扩写版不必要的细节太多就砍掉。删什么、留什么，都是判断。</p>
          <p className="text-sm text-gray-700 mt-1"><span className="font-bold">做出符合个人使用习惯和需求的作品。</span>网站定位是随时配套学习的系统性工具，不是展示站；单词卡桌面在词旁边、手机在词的上方或下方屏内自适应，都是按自己怎么用顺手来定的。成品和 AI 一键生成的模板不太一样，因为它从头到尾都是按我的判断长出来的。</p>
        </section>
      </article>

      <article className="rounded border bg-white p-5 mt-6">
        <h2 className="text-lg font-bold">五、复盘：调试、跨平台适配与视觉设计</h2>
        <section className="mt-3">
          <h3 className="font-bold">调试的本质：先定位，再动手</h3>
          <p className="text-sm text-gray-700 mt-1">问题先复现，再分层：是部署没生效、还是代码问题、还是实测环境问题，分不清层，容易修错地方。举例：实测里看到的本质文字“发音就是肌肉运动……”，全仓库、全部 git 历史、提取数据和线上页面里一处都没有，不存在“部署缓存混了另一套文字”，是实测看错了，代码里的本质两段后来逐字核对无误。先查证据再下结论，再动手修。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">跨平台适配：桌面和手机不是同一张纸</h3>
          <p className="text-sm text-gray-700 mt-1">同一页在 1920px 桌面和手机上，尺寸、交互、遮挡关系全不一样，要按平台分开算。触屏没有悬停，48 音标悬停分组在触屏上看不到，只能直接点卡片；单词卡桌面在词旁边，手机在词的上方或下方，屏内自适应、不被边缘切掉。宽屏下菜单栏、左右留白、吸顶容器的具体数字和修复过程，见下面案例 2。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">视觉设计：先分重点，再谈样式</h3>
          <p className="text-sm text-gray-700 mt-1">视觉设计不是堆样式，是分清重点、次重点、辅助资料，再给每一级一个固定的尺寸和颜色。好的网站不需要说明才会点击。样式不统一的来龙去脉和统一回来的过程，见下面案例 3。</p>
        </section>
      </article>

      <article className="rounded border bg-white p-5 mt-6">
        <h2 className="text-lg font-bold">六、复盘：五点补充——验证、诚实、边界、方法、下一步</h2>
        <section className="mt-3">
          <h3 className="font-bold">验证闭环：四层都过，才算过</h3>
          <p className="text-sm text-gray-700 mt-1">不是改完就说好了，是四层都过才算过：<span className="font-bold">构建通过 → 预渲染核对 → 设备浏览器实测 → 手机上再验</span>。构建通过只证明代码能跑，预渲染核对只证明页面上有那个东西，设备浏览器实测才证明点得动、看得见，手机上再验才证明在真机上也没问题。举例：发音篇本质块折叠，代码本身没问题，03:19 实测看不到“展开 ↓”，不是代码错了，是那次提交 03:19:11 才推上去，Vercel 构建约 1 分钟还没好，实测看到的是上一版——测错了时间，看到的就不是新版本；等部署 Ready 后再硬刷新测，才看到它真的过了。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">诚实标注未验证、未完成：没做完的，就写没做完</h3>
          <p className="text-sm text-gray-700 mt-1">三件事还没做完，如实写在页脚和复盘里，不说成已经做完了。<span className="font-bold">一是历史音频还没迁移</span>：网站现在用的是浏览器语音，原空间的内置录音还没搬过来，页脚写的是“音频待迁移”。<span className="font-bold">二是每日 07:30 管道还没真正跑过</span>：定时生成的代码接上了，但还没在生产环境里真正跑过一轮，页脚写的是“每日 07:30 定时生成已接通（未上线实测）”。<span className="font-bold">三是登录和真实保存还没用真账号测过</span>：登录页和保存代码写好了，但还没拿真实账号注册、登录、写过一条数据。没验证就是没验证，写清楚，别人一看就知道下一步该验什么。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">AI 协作边界：AI 做执行，人做判断</h3>
          <p className="text-sm text-gray-700 mt-1">代码让 AI 写，检测让工具做，但判断在人手里。前期让 AI 有发挥余地，后期收口要靠个人的判断——沟通能根据专业给出精准的描述，比如“错的是第二个长音 /iː/，要读成坚定平稳的长音 yi”，而不是“发音不对”。不停的调试需要耐心和对成品的最终把控：实测不过就再修一轮，修完再测，测完如实写过没过。AI 给的是执行和证据，方向和标准是人的。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">可复用的方法论：六步，就是简历里要讲的解决思路</h3>
          <p className="text-sm text-gray-700 mt-1">发现问题 → 定位原因 → 提出方案 → 动手修复 → 验证结果 → 复盘收获。这六步就是本页每个案例的写法，也是简历里要讲的解决思路：先说发现了什么问题，再说怎么查的、用了什么证据，然后是方案、修复动作、验证结果，最后是复盘收获。换一个问题，还是这六步——问题可以换，链条不用换。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">下一步：三件事还没做完，不假装项目已经完美了</h3>
          <p className="text-sm text-gray-700 mt-1">下一步就三件事，按顺序是：<span className="font-bold">每日 07:30 真正跑起来</span>——在生产环境里跑通一轮定时生成，看到新一期真的出现在“今日生成”里；<span className="font-bold">历史音频迁移</span>——把原空间的内置录音搬过来，让点读不再走浏览器语音；<span className="font-bold">登录实测</span>——拿真实账号注册、登录，验证一次真实保存真的写进了数据库。三件事做完一项，勾掉一项；没做完的，继续如实标注，不假装项目已经完美了。另外还有一件：<span className="font-bold">手机端适配主流手机模型</span>——手机端发现不适配的地方很多，下一步要按主流手机模型逐项适配，每个页面都要在手机上实测，菜单、音标卡、单词卡、长难句色块、每日三篇、项目复盘折叠，都要在手机上能点、能看、不被切、不遮挡；这件事也还没做完，同样如实标注。电脑端一样：<span className="font-bold">自适应适配主流浏览器</span>——电脑端也要按主流浏览器逐项适配（Chrome、Edge、Safari、Firefox），不同浏览器下菜单、音标卡、单词卡、长难句色块、每日三篇、项目复盘折叠，都要能点、能看、不被切、不遮挡；1920px、1440px、1280px 宽屏都要实测，越宽越不对称、吸顶吸不住、卡片被切这些问题不要在电脑端再出现；这件事也还没做完，同样如实标注。</p>
        </section>
      </article>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {CASES.map((c) => (
          <article key={c.id} className="rounded border bg-white p-4">
            <PastFold title={`七、案例 ${c.id} · ${c.title}`} headingClassName="font-bold text-base">
            <section className="mt-3">
              <h3 className="font-bold">① 发现问题</h3>
              <p className="text-sm text-gray-700 mt-1">{c.problem}</p>
            </section>
            <section className="mt-3">
              <h3 className="font-bold">② 定位原因（怎么查的、用什么证据）</h3>
              <ul className="list-disc pl-5 mt-1 space-y-1 text-sm text-gray-700">
                {c.diagnose.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </section>
            <section className="mt-3">
              <h3 className="font-bold">③ 提出方案</h3>
              <p className="text-sm text-gray-700 mt-1">{c.plan}</p>
            </section>
            <section className="mt-3">
              <h3 className="font-bold">④ 动手修复</h3>
              <p className="text-sm text-gray-700 mt-1">{c.fix}</p>
            </section>
            <section className="mt-3">
              <h3 className="font-bold">⑤ 验证结果</h3>
              <p className="text-sm text-gray-700 mt-1">{c.verify}</p>
            </section>
            <section className="mt-3">
              <h3 className="font-bold">⑥ 复盘收获</h3>
              <p className="text-sm text-gray-700 mt-1">{c.lesson}</p>
            </section>
            </PastFold>
          </article>
        ))}
      </div>

      <article className="rounded border bg-white p-5 mt-6">
        <h2 className="text-lg font-bold">总结</h2>
        <p className="text-sm text-gray-700 mt-1">总结起来，这个项目就是一句话：<span className="font-bold">大胆试错，先完成再完美，先动手做出垃圾，在错误中迭代学习。</span></p>
        <section className="mt-3">
          <h3 className="font-bold">先完成，再完美</h3>
          <p className="text-sm text-gray-700 mt-1">先搭出骨架再全量迁移：骨架搭好就先推上线，让网站先能打开、能点、能用，再把 42 组每日三篇、21 句长难句、7 篇写作打卡这些血肉一层一层填进去。第一版不是成品，是一个能动手改的起点；等它立住了，再一轮一轮修。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">先动手做出垃圾，在错误中迭代</h3>
          <p className="text-sm text-gray-700 mt-1">第一版里有不少错：发音篇吸顶修了一轮又一轮，上一轮的算式前提全是猜的数字，两个都错了；每日三篇照搬原空间也修了两轮，第一版把难易度说明塞进标题里，红色和字号全丢了；单词卡释义覆盖率一开始只有 17.4%，近七成点开是“暂无释义”。这些错不是藏起来，是一个一个找出来、修掉，修完再测，测完如实写过没过。覆盖率从 17.4% 到 73.6%，就是这样一轮一轮修出来的。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">资料素材的收集很重要</h3>
          <p className="text-sm text-gray-700 mt-1">没有好的资料素材，框架就是空的，血肉填不进去。这个项目的资料素材是一块一块收集来的：浪叶轩的体系、42 组每日三篇、21 句长难句、7 篇写作打卡、58 个雅思词、7 篇分级阅读、6 篇听说、48 个音标、92 张自然拼读卡、3 篇 AO3 兴趣阅读、复习错题 75 项。每一块都要核对来源，不能编造，也不能直接抓取受版权保护的全文——能用的才用，用了的写清从哪来，缺的就如实写缺着。收集得越扎实，后面动手改的时候手里才有东西可改。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">版权的来源：只用能用的，写清从哪来</h3>
          <p className="text-sm text-gray-700 mt-1">语法框架来自 B 站温州浪叶轩《真·零基础英语》体系，一词一谓加认人法，已在首页、框架地图、语法篇注明名字，并附主合集 BV11tBLYWEch 与认人法视频 BV1erJizfEbv 的链接。兴趣阅读故事类只放 AO3 上作者免费发布的 3 篇作品的中文导读加英文节选，完整版走 AO3 原文入口，不转载受版权保护的全文；非虚构类只放公版《巴比伦最富有的人》节选、原创理财与商业写作范文，都附来源链接。书籍推荐只链合法来源，受版权保护的书保留官方购买或图书馆借阅入口，不链盗版全文。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">音频抓取上：先说清楚现在的声音从哪来</h3>
          <p className="text-sm text-gray-700 mt-1">网站上的音频目前是浏览器 SpeechSynthesis 先行，内置录音待迁移——原空间音频文件数待核对，提取报告称 9,680 个，与此前记忆的 1,936 个不一致，还没搬运。/iː/ 和 bed 的 /e/ 是用 Praat 检测过的内置录音，不是从网上随便抓的。每日新生成的句子没有预录音，点读会退回设备语音。发音篇 48 个音标点按即读，点大音标字母、口腔图读的是该音标本身，不是例词。如果以后要改用网上权威音标音频，要在合法可公开播放的前提下评估，不要直接抓取。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">错误是最好的老师</h3>
          <p className="text-sm text-gray-700 mt-1">每一轮错误都留下了东西：部署没生效，学会了推完等一分钟再测；吸顶吸不住，学会了不猜数字、先量出来再定；样式不统一，学会了拿原空间当标准逐项对照。先动手，错了再改，改了再测——这个项目就是这么走过来的，现在也还在这么走：每日 07:30、历史音频、登录实测这三件事还没做完，继续按这个办法往下做。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">手机端适配主流手机模型</h3>
          <p className="text-sm text-gray-700 mt-1">手机端发现不适配的地方很多，下一步要按主流手机模型逐项适配：iPhone 14 / 15 / 16、主流安卓 6.1–6.8 英寸，375px、390px、412px、430px 宽。每个页面都要在手机上实测，菜单、音标卡、单词卡、长难句色块、每日三篇、项目复盘折叠，都要在手机上能点、能看、不被切、不遮挡。这件事还没做完，只写下一步要做，不说成已经适配完了。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">电脑端一样自适应适配主流浏览器</h3>
          <p className="text-sm text-gray-700 mt-1">电脑端也要按主流浏览器逐项适配：Chrome、Edge、Safari、Firefox。不同浏览器下菜单、音标卡、单词卡、长难句色块、每日三篇、项目复盘折叠，都要能点、能看、不被切、不遮挡；1920px、1440px、1280px 宽屏都要实测，越宽越不对称、吸顶吸不住、卡片被切这些问题不要在电脑端再出现。这件事还没做完，只写下一步要做，不说成已经适配完了。</p>
        </section>
      </article>

      <article className="rounded border bg-white p-5 mt-6">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-lg font-bold">客观分析：个人的综合性能力与三个最主要的困难</h2>
          <button
            onClick={() => setAnalysisOpen(!analysisOpen)}
            aria-expanded={analysisOpen}
            className="ml-auto min-h-[44px] lg:min-h-0 rounded-full border px-3 py-1 text-xs bg-white"
          >
            {analysisOpen ? "收起 ↑" : "展开 ↓"}
          </button>
        </div>
        {analysisOpen && (
        <div>
        <p className="text-sm text-gray-700 mt-1">下面这节不引主观复盘对话，只按从一开始建空间到部署网站的全部过程写：三个最主要的困难是怎么解决的。六种能力与下面「隐藏的软实力」重复，以那一版为准。</p>
        <section className="mt-3">
          <h3 className="font-bold">六种综合性能力</h3>
          <p className="text-sm text-gray-700 mt-1">学习、内容、产品、审美、工程判断、AI 协作六种能力，和下面「隐藏的软实力」一至十条重复，重复的保留那一版，这里不重复写，只写三个最主要的困难是怎么解决的。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">困难一：发音准确性</h3>
          <p className="text-sm text-gray-700 mt-1">/iː/ 被读成 ai、带疑问上扬的“疑”，bed 的 /e/ 图音同步错了，整句读音是机械的女生。</p>
          <p className="text-sm text-gray-700 mt-1">解决：用 Praat 检测，原 /iː/ 共振峰 F1 约 859 到 810、F2 约 1162 到 1346，音高 93 到 156Hz 疑问上扬；换成 0.66 秒单次发声、恒定 125Hz，复测 F1 约 210 到 320、F2 约 2200 到 2300。整句读音换成自然男生 Helio、正常语速，2026-12-01 内容补录 880 个录音。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">困难二：部署到网站后、更高屏幕不匹配</h3>
          <p className="text-sm text-gray-700 mt-1">菜单栏从两行改单行后高度从约 86px 掉到约 53px；发音篇在 1920px 下左侧栏贴左边缘 0px、右侧留白 240px、越宽越不对称；吸顶容器在宽屏下根本没吸住，页面只能滚 81px、却要滚 113px 才吸住；/ʃ/、/ʒ/ 卡在自由滑动时被切。</p>
          <p className="text-sm text-gray-700 mt-1">解决：先量出来再定，不猜数字。菜单栏用 lg:py-7 回到约 85px，只差原来两行 1px、仍是单行；发音篇改成 920px 居中块、左右各 260px 对称；吸顶彻底去掉，整页不再产生页面滚动，唯一能滚的是右侧内部滚动区，加滚动吸附。03:41 到 03:48 实测，/ʃ/、/ʒ/ 大号符号完整、标题完整、左右顶部约 y=260 对齐。留证缺口如实记录：分组标题“辅音 · 塞擦/鼻音/近音 · 14 个音……”在多个停位上仍只剩下面一半字形、被右侧滚动区上沿半切，顶部边缘的裁切在标题处还没修干净。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">困难三：内容完整性和样式统一</h3>
          <p className="text-sm text-gray-700 mt-1">网站第一版只有 12 个页面，漏了兴趣阅读和发音口腔图；每日三篇难易度说明丢了红色和字号；分级阅读和兴趣阅读被改成发明的层级；单词卡释义覆盖率只有 17.4%，近七成点开是“暂无释义”；历史音频没迁移、每日 07:30 管道没真正跑过。</p>
          <p className="text-sm text-gray-700 mt-1">解决：拿原空间当标准逐项对照。兴趣阅读补成第 13 个模块，AO3 只放 3 篇作品的中文导读加英文节选、完整版走 AO3 原文入口；发音口腔图补上，每个音标配可旋转缩放、分步骤动的 360 度透视图。每日三篇照搬原空间，难易度说明改回 11px 加粗红色 pill，42 组 × 3 篇 = 126 个，词组卡补回、全文翻译改回隐形入口。单词卡建 GLOBAL_GLOSS 803 条加 extra-gloss 395 条加不规则变化表，覆盖率修到 73.6%、90.4%，512 个一次词仍如实显示暂无释义，不编造。没做完的如实写在页脚和复盘里，不假装完美。</p>
        </section>
        </div>
        )}
      </article>

      <article className="rounded border bg-white p-5 mt-6">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-lg font-bold">AI 评价：和 AI 完成该项目后，秉持客观严谨公正的态度</h2>
          <button
            onClick={() => setAiEvalOpen(!aiEvalOpen)}
            aria-expanded={aiEvalOpen}
            className="ml-auto min-h-[44px] lg:min-h-0 rounded-full border px-3 py-1 text-xs bg-white"
          >
            {aiEvalOpen ? "收起 ↑" : "展开 ↓"}
          </button>
        </div>
        {aiEvalOpen && (
        <div>
        <p className="text-sm text-gray-700 mt-1">下面这节是和 AI 完成该项目后，秉持客观、严谨、公正的态度写的评价：优点如实写，不足也如实写。优点与不足的详细写法与下面「隐藏的软实力」重复，以那一版为准，这里只留总体评价。</p>
        <section className="mt-3">
          <h3 className="font-bold">优点与不足</h3>
          <p className="text-sm text-gray-700 mt-1">优点六条与下面「隐藏的软实力」一至十条重复，不足三条与下面「隐藏的软实力」里的不足一至三重复，重复的保留那一版——不足那一版还多写了每条的改进，这里不重复写。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">总体评价</h3>
          <p className="text-sm text-gray-700 mt-1">作为非专业人士，完成了一个系统性的英语学习动态网站：42 组每日三篇、21 句长难句、7 篇写作打卡、58 个雅思词、7 篇分级阅读、6 篇听说、48 个音标、92 张自然拼读卡、3 篇 AO3 兴趣阅读、复习错题 75 项，全部核对来源、照搬原空间、不编造、不假装完美。综合性能力是学习、内容、产品、审美、工程判断、AI 协作六种合在一起用，不是只会一个点。</p>
        </section>
        </div>
        )}
      </article>

      <article className="rounded border bg-white p-5 mt-6">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-lg font-bold">隐藏的软实力</h2>
          <button
            onClick={() => setSoftSkillsOpen(!softSkillsOpen)}
            aria-expanded={softSkillsOpen}
            className="ml-auto min-h-[44px] lg:min-h-0 rounded-full border px-3 py-1 text-xs bg-white"
          >
            {softSkillsOpen ? "收起 ↑" : "展开 ↓"}
          </button>
        </div>
        {softSkillsOpen && (
        <div>
        <p className="text-sm text-gray-700 mt-1">下面这节不引主观复盘对话，只按从一开始建空间到部署网站的全部过程写：十条隐藏的软实力，一条 AI 交付结果质量把控，和三条不足、需要改进的地方，事实照搬已有复盘内容。前面小节里和这十条重复的写法，以这一版为准，不再重复写。</p>
        <section className="mt-3">
          <h3 className="font-bold">一、判断力</h3>
          <p className="text-sm text-gray-700 mt-1">不是会写代码，是会做判断。发音 /iː/ 读错了，一听就知道是读成 ai、带疑问上扬，要读平稳肯定的长音；每日三篇难易度说明丢了红色和字号，一眼就看出来；分级阅读和兴趣阅读被改成发明的层级，马上要求照搬原空间恢复。这些判断，AI 给不出，是靠审美和知识结构做出来的。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">二、标准感</h3>
          <p className="text-sm text-gray-700 mt-1">心里有一把尺子，什么是对的、什么是错的、什么是原空间的标准、什么是发明的，一清二楚。长难句日期括号 14px 灰色、主题英文红色大写、重点词不加粗、正常字重、浅金色、点亮变红，全站删掉点击说明，靠视觉让人一看就知道能点，这些标准都是定的，AI 只是执行。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">三、耐心和毅力</h3>
          <p className="text-sm text-gray-700 mt-1">发音篇吸顶修了三四轮、每日三篇照搬原空间修了两轮、单词卡从 17.4% 修到 73.6%，凌晨 03:00 多还在测，测完才睡，没有一次说“算了”。不停的调试需要耐心和对成品的最终把控。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">四、诚实和严谨</h3>
          <p className="text-sm text-gray-700 mt-1">AO3 章节标题拿不到，是 HTTP 429，不是编出来的；音频文件数 9,680 与 1,936 不一致，如实写待核对、不搬运；每日 07:30 管道、登录和真实保存没用真账号测过，如实写未验证、不说成已经做完了；单词卡 512 个一次词仍如实显示暂无释义，不编造。说错要及时纠正，不确定要如实标注，不编造、不夸大。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">五、学习能力</h3>
          <p className="text-sm text-gray-700 mt-1">零基础起步，自己找老师、找体系，浪叶轩一词一谓加认人法，分辨哪套教程匹配自己的思维模式，再按框架地图从零到进阶一层一层搭。知识结构不是一上来就完整、丰富的，是不停的找、不停的学、不停地产生痛点，一层一层建起来的。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">六、沟通能力</h3>
          <p className="text-sm text-gray-700 mt-1">前期指令保留空间和余地，后期更改指令精准、清晰、明确，沟通能根据专业给出精准的描述。不是说“这里不好看”，而是说“第二个长音 /iː/ 错了，读成 ai、带疑问上扬，要读平稳肯定的长音”“菜单栏高度咋变矮了”“左右侧都需要向下”，每个问题都有具体位置、具体标准，AI 不用猜，直接就能改。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">七、内容把控能力</h3>
          <p className="text-sm text-gray-700 mt-1">资料素材一块一块收集、筛选、把控，每一块核对来源，不能编造，不能直接抓取受版权保护的全文，能用的才用，用了的写清从哪来，缺的如实写缺着。隐藏的知识结构就是对项目内容的专业了解深浅程度和项目需求的选取，也就是对内容的筛选和把控，是人的审美。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">八、产品思维</h3>
          <p className="text-sm text-gray-700 mt-1">从个人思维、学习习惯和弱点出发，先定框架、再填血肉；目标是随时可以配套学习、系统性的学习工具，不是展示站。用户视角，点单词就显示意思、词性、音标和读音，全站删掉点击说明，靠视觉让人一看就知道能点。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">九、AI 协作能力</h3>
          <p className="text-sm text-gray-700 mt-1">AI 做执行、人做判断，发现问题、定位原因、提出方案、动手修复、验证结果、复盘收获，六步走完才算过；构建通过、预渲染核对、设备浏览器实测、手机上再验，四层都过才算过。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">十、抗压能力</h3>
          <p className="text-sm text-gray-700 mt-1">经常凌晨 03:00 多还在改，改完测、测完改，改错了恢复、改对了继续，没有崩、没有放弃，靠的是对成品的最终把控，不是靠运气。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">让 AI 交付结果质量把控，不做无用功</h3>
          <p className="text-sm text-gray-700 mt-1">每一次改动都要有明确的目标、明确的标准、明确的验收方法：改什么、按原空间的哪条标准改、改完怎么验，三样先说清再动手。改完要构建通过、预渲染核对、设备浏览器实测、手机上再验，四层都过才算过。不要重复改同一个地方、不要改没点名的地方、不要做没有验收的改动。发现问题先定位原因、再提方案、再动手修，修完验证、验证完复盘，不做无用功。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">不足一：一开始对技术实现没有概念</h3>
          <p className="text-sm text-gray-700 mt-1">不知道部署、不知道音频迁移、不知道每日 07:30 管道要怎么跑，靠一轮一轮试错才摸清，是非专业人士的正常起点，但前期会多走弯路。改进：下次先问清楚技术路线、再动手。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">不足二：初期对“完整”的期待偏高</h3>
          <p className="text-sm text-gray-700 mt-1">第一版只有 12 个页面、漏了兴趣阅读和发音口腔图，单词卡释义覆盖率只有 17.4%，不是一上来就能做到完整、丰富，是后来一层一层补起来的。改进：先接受第一版不完美，先完成再完美。</p>
        </section>
        <section className="mt-3">
          <h3 className="font-bold">不足三：时间管理偏紧</h3>
          <p className="text-sm text-gray-700 mt-1">经常凌晨 03:00 多还在测，测完才睡，靠耐心和毅力扛下来了，但长期这样对身体不好。改进：下次把验证拆到白天做，不要熬夜。</p>
        </section>
        </div>
        )}
      </article>
    </div>
  );
}
