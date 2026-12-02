# 外部考试词表（初中 / 高中 / 四级 / 六级 / 雅思）

来源：ECDICT 开源英汉词典数据库（https://github.com/skywind3000/ECDICT，MIT 协议）。
生成方式：从 ECDICT `ecdict.csv`（2026-12-02 下载，770,611 行）按考试标签筛选，
只取词、中文释义首行（截断 60 字）、音标、词频 rank 四个字段；词形只保留
纯英文字母词（去重、小写），不编造任何词条。

| 文件 | 档位 | ECDICT 标签 | 词数 | 备注 |
|---|---|---|---|---|
| zk.json | 初中 | zk（中考） | 1,598 | |
| gk.json | 高中 | gk（高考） | 3,671 | |
| cet4.json | 四级 | cet4 | 3,846 | |
| cet6.json | 六级 | cet6 | 5,406 | |
| ielts.json | 雅思 | ielts | 5,038 | |

每档全部词条都有中文释义（缺失 0 条）；词频 rank 缺失的只有少量
（初中 54 / 高中 108 / 四级 58 / 六级 82 / 雅思 410 条，缺失时等级按 C2 估计）。

等级说明：ECDICT 不带 CEFR 等级，站内按词频 rank 对照估计（rank 越小越常用、
等级越低：≤1500 A1、≤3000 A2、≤5000 B1、≤9000 B2、≤15000 C1、其余 C2），
仅用于图上的等级筛选与字号权重，页面上标注为估计。

重要：ECDICT 的标签是“考纲相关词”，不是官方考试大纲原文——页面上如实标注，
不宣称为官方词表。许可证：ECDICT 为 MIT 协议（© skywind3000），本项目引用
其公开数据并保留来源说明。

---

# 外贸电商词表（trade.json，2026-12-03 用户要求新增）

选词来源（两个公开来源，不编词）：
- say1s.com《跨境英语·常用词》（https://say1s.com/crossborder/cb-hot/）：
  按热度排的跨境行业高频词 300 个，每个词带中文意思。
- learnenglish.com《International Trade (Import-Export) Vocabulary》
  （https://www.learnenglish.com/vocabulary/international-trade/international-trade/）：
  国际贸易（进出口）词汇表，31 个词条。

处理：两表合并后只取单字词（词团是单字词云，多字词组如 tracking number、
product detail page 不进），去重、小写（缩写词保留大写原形，如 FBA、ASIN、
SKU），共 136 词。释义：say1s 词用 say1s 的中文意思（跨境电商语境下的
意思，如 listing=商品页面、fulfillment=订单履约）；只来自 learnenglish
的词用 ECDICT 释义首行（截断 60 字）。音标与词频 rank 来自 ECDICT 全库
（2026-12-03 重新下载 ecdict.csv，770,612 行）——不用只含考试档的
5 档子集查，因为 shipping、supplier、packaging 等常见外贸词不在考试档里，
用子集查会错标成 C2。

特殊处理（不编造）：
- 缩写词 18 个（ACOS、ASIN、CPSC、DDP、EIN、FBA、FBM、FCC、FDA、FNSKU、
  FOB、GMV、LTL、MOQ、PPC、SKU、TACOS、UPC）：释义用 say1s 的电商意思
  （ECDICT 对其中一些是别的义项，如 ACOS=[计]应用控制操作系统、
  TACOS=墨西哥玉米卷饼，用了会误导），无音标、词频记 0，等级按 C2 估计。
- ECDICT 未收录词 2 个（livestream、shopify）：释义用 say1s 的意思，
  无音标、词频记 0，等级按 C2 估计。
- 全部 136 条都有中文释义（缺失 0 条）；等级分布：A1 13 / A2 20 /
  B1 23 / B2 20 / C1 13 / C2 47（C2 含 18 个缩写词 + 2 个未收录词 +
  27 个词频 rank >15000 的专业词）。

生成脚本：/tmp/trade-words/build_trade.py（不在仓库内，构建过程见上）。
页面上如实标注选词来源与“等级为估计”，不宣称为官方词表。
