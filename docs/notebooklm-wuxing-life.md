# WUXING LIFE / 五行生态项目库（NotebookLM 归档）

> **来源**：NotebookLM — `WUXING LIFE / 五行生态项目库`  
> **Notebook ID**：`5ee6ace7-9612-405c-843b-f2b2d2f5c04a`  
> **原笔记本更新时间**：2026-12-09  
> **本地归档时间**：2026-12-10  

---

## 项目总览（NotebookLM Overview）

Wuxing Life is an innovative lifestyle brand that merges ancient Eastern philosophy with modern Scandinavian and cyber-minimalist aesthetics, primarily targeting Western consumers interested in mental wellness. The brand's strategy relies on Shopify and digital waitlists for early traction, supported by a sophisticated visual identity and a distinct five-element color palette. Its physical product lineup features Cyber Talismans—portable e-ink devices powered by solar energy—alongside customizable crystal bracelets and phone charms tailored to personal energy assessments. Additionally, the ecosystem includes an original strategy board game called *Wuxing Yuanman*, which combines traditional elements with tile-matching mechanics, complete with custom ten-sided dice. Underpinning these offerings is a robust algorithmic engine built with TypeScript and lunar libraries to accurately calculate astrological charts, solar terms, and elemental balances.

---

## 1. 品牌战略与视觉规范 (wuxing.life)

### 核心定位与策略
- **域名与生态定位**：已购入域名 `wuxing.life`，定位为融合东方五行哲学与现代极简美学的跨界生活方式品牌与数字化生态。
- **目标客群**：主要面向 25–40 岁、对现代东方美学与精神疗愈感兴趣的欧美女性消费群体，同时兼顾极简主义与赛博东方审美受众。
- **精益创业路径**：采取分阶段冷启动策略，在供应链与硬件研发完全落地前，优先通过内容沉淀与等候名单（Waitlist）积累种子用户；电商后端选定 **Shopify** 以保证扩展性，前端原型与建站探索了 **Lovable** 与 **Framer AI**。

### 品牌视觉与色彩体系
- **视觉风格**：采用去传统算命刻板印象、无霓虹 RGB 灯光干扰的“现代东方极简 / 赛博东方”审美（借鉴北欧极简、侘寂与 Apple 工作室级产品摄影质感）。
- **Logo 设计演进**：极简无衬线字体排布搭配五行弧形圆盘（5-element curved disk）图形，移除了冗余边框、内部细节与渐变，放大图形比例并缩小文字占比，提升现代感。
- **标准色板（5-Element Color Palette）**：

| 角色 / 元素 | 中文 | 色值 (Hex) |
| :--- | :--- | :--- |
| Metal | 金 | `#E8E8E8` |
| Wood | 木 | `#2D5F3F` |
| Water | 水 | `#5BA3C5` |
| Fire | 火 | `#C4524C` |
| Earth | 土 | `#D4A574` |
| Background | 背景主色 | `#F9F7F4` |
| Text | 文字主色 | `#2C2C2C` |
| Accent | 点缀强调色 | `#B76E79` |

---

## 2. 硬件与实物品类规划（赛博护身符 & 饰品）

### 赛博护身符（Cyber Talisman）硬件概念
- **产品形态**：便携式/可穿戴水墨屏（E-ink）每日运势与签语交互硬件，结合极简工业设计（偏向 Braun / Dieter Rams 功能主义与高端消费电子质感）。
- **核心技术与算法逻辑**：
  - 探索结合室内光伏自供电（参考 Inkanva 方案）的微型 E-ink 显示架构。
  - 设计了离线签语匹配算法与基于生辰八字、农历流日（依托 `lunar-javascript` 处理节气与藏干逻辑）的每日能量/五行状态计算引擎。

### 定制配饰与 DIY 产品线
- **核心 SKU 规划**：可定制五行水晶手串（Crystal Bracelets）与五行手机挂绳（Phone Lanyards）。
- **用户旅程结合**：通过线上五行缺补测算工具引导用户生成个人五行能量配比，进而转化为定制化水晶手串或挂绳的 DIY 选配订单。

---

## 3. 原创桌游《五行圆满》与天干十面骰 (D10)

### 《五行圆满》核心机制设计
- **核心玩法**：融合传统五行哲学与麻将组牌逻辑的策略卡牌桌游。
- **胜负与博弈结构**：围绕“多维命盘”与“补齐残缺五行”展开，玩家通过手牌调度与五行生克互动达成平衡（圆满），同时在博弈中防范“逆天之劫”等风险机制。

### 定制天干十面骰（D10）工程规范
- **设计结构**：将十天干（甲、乙、丙、丁、戊、己、庚、辛、壬、癸）与金、木、水、火、土五行属性对应刻制于十面骰（D10）上。
- **分布逻辑**：采用十天干与五行的交错咬合排布结构，兼顾工业开模/雕刻可读性与传统文化数理对称性。

---

## 4. 八字与五行排盘算法引擎开发记录

### 技术实现与校准历程
- **原型开发**：早期编写了 TypeScript 版五行计算器基础逻辑，并生成了用于 Lovable 平台快速搭建前端交互界面的实现 Prompt。
- **核心算法升级**：针对传统历法边界误差，使用 `lunar-javascript` 库重构了核心排盘引擎，精确处理**二十四节气交节时刻**（决定月柱切换）与**地支藏干**权重计算。
- **多案例交叉验证与案例研究**：
  - 完成了多组具体生辰数据的排盘交叉比对（包括与专业排盘应用及 Lovable 前端预览结果的误差审计与修正）。
  - 深入探讨了“时柱（出生时辰）”在五行命盘中的权重影响，并分析了同日不同时辰双胞胎案例的命盘分化与路径推演逻辑，为后续产品化（如双人/性格对比或每日流日推演）提供理论支撑。
