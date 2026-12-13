# 20. DTC 品牌网站规划与 Shopify 建议

- **来源**：Gemini
- **原始链接**：https://gemini.google.com/app/7ac1e4b52d71501f
- **日期**：Feb 2
- **对话轮数**：1 轮

---

## Turn 1

**User:**
> 你现在是一个经验非常丰富的独立站设计师 + Shopify 专家 + 文案专家 + UI/UX 设计师，擅长为小众文化品牌打造高转化、视觉高级感的 DTC 电商网站。
> 
> 品牌信息如下：
> 
> 品牌名称：Wooxing 五行（英文主品牌名：Wooxing，中文：五行）
> Slogan：中文「平衡由你，能量随行」 / 英文「Balance Your Way」
> 品牌定位：东方五行能量珠宝，主打 DIY 个性化手链 + 手机挂绳，针对 18–35 岁年轻女性（以 New Age、wellness、瑜伽、东方文化好奇者为主）
> 核心卖点：
> 
> - DIY 可扩展（用户自己串珠，复购珠子）
> - 五行能量概念（金木水火土），但不谈算命，只谈「内在能量平衡」「自我对话」「日常陪伴」
> - 系统化测试工具（生日输入 → 推荐缺失元素 → 推荐珠子）
> - 双产品线：DIY 五行手链 + DIY 五行手机挂绳（珠子通用）
> - 强调可持续、亲民价格、仪式感、个性化
> 
> 核心产品（当前 MVP）：
> 
> - 手链入门套装：$68–88（基础链 + 3颗元素珠 + 配件）
> - 手机挂绳基础套装：$38–58（基础绳 + 2颗元素珠 + 配件）
> - 双产品组合礼盒：$88–128
> - 单颗五行元素珠：$28–38（金：白水晶 / 木：绿松石或绿玛瑙 / 水：海蓝宝或月光石 / 火：红玛瑙或石榴石 / 土：黄水晶或虎眼石）
> - 配件：银隔珠 $8–10/颗，简单扣件/环扣 $5–8
> 
> 视觉风格要求：
> 
> - 色系：以五行色为主调（翠绿、朱红、海蓝、大地黄、白/银灰），整体高级、干净、治愈、东方意境但不老气
> - 氛围：极简 + 高级质感 + 自然光影 + 少量留白 + 仪式感
> - 字体：英文用现代无衬线（如 Inter / Montserrat），中文用优雅细宋体或思源黑体
> - 图片风格：自然光、模特轻持手链/挂绳、特写珠子质感、渐变色背景、ASMR 感组装过程
> 
> 目标：
> 
> - 高转化（清晰 CTA、信任感、FOMO 元素）
> - 手机端优先（90% 用户手机浏览）
> - 支持五行测试入口：首页加载后立即弹出模态窗（Modal/Popup），询问用户生日（年月日时分 + 性别可选），用第三方API（如探数数据/极速数据八字排盘API）计算五行缺失（只取五行个数，缺的为0个元素），输出结果（五行分布图 + 缺失元素解释 + 推荐对应珠子/套装），直接可加购产品；免责声明“仅供娱乐参考”；关闭弹窗后首页正常浏览，但测试结果可存cookie/本地，影响后续产品推荐
> - 后期可扩展（会员、订阅珠盒、联名等）
> 
> 请为我完整规划并输出以下内容（结构清晰，使用 markdown 格式）：
> 
> - 网站整体结构（主导航 + 所有页面清单）
> - 首页详细布局与关键模块描述（Hero、信任元素、产品展示、测试弹窗入口、UGC 等；特别细化首页弹窗的UI、文案、表单、结果展示与产品推荐逻辑）
> - 产品页面模板（单品页 & 套装页）
> - 五行测试页面 / 落地页设计逻辑与文案框架（与首页弹窗联动，作为备用入口）
> - 关于我们 / 品牌故事页核心文案（300–500字中英双语）
> - FAQ 页面常见问题列表（10–15条）
> - 视觉与配色方案建议（主色、次色、辅助色 + 色值）
> - Shopify 建站具体建议（推荐主题、必装插件、页面顺序、SEO 设置要点；包括首页弹窗插件/JS实现）
> - 转化漏斗优化建议（从进入 → 测试弹窗 → 加购 → 结账）
> - 首期内容准备清单（需要准备的图片、文案、视频类型）
> 
> 语气要求：温暖、治愈、现代、轻奢感，避免玄学术语堆砌，强调「能量」「平衡」「仪式感」「自我陪伴」。
> 
> 现在请一步步输出以上 10 项内容，内容要足够详细、可直接用于建站实施。

**Gemini:**

你好！我是你的品牌建站专家。针对 **Wooxing 五行** 这个品牌，我们不仅仅是在卖珠宝，而是在销售一种“情绪价值”和“自我调频”的仪式感。
18–35 岁的女性群体对“玄学”的接受度极高，但她们反感陈旧、厚重的宗教感。我们需要用 **Apple 式的极简 UI** 包装 **东方哲学**。
以下是为您定制的完整建站规划方案：

## 1. 网站整体结构 (Sitemap)

- **主导航 (Header):**
**Shop All** (所有产品)

- **The Five Elements** (按五行选购：金、木、水、火、土)

- **Starter Kits** (入门套装：手链/手机绳)

- **Find Your Energy** (五行测试入口 - 高亮显示)

- **Our Story** (品牌故事)

- **页脚 (Footer):**
客户服务：Track Order, Shipping, Returns, FAQ

- 品牌信息：About Us, Sustainability, Wholesale

- 法律合规：Privacy Policy, Terms of Service, Disclaimer (娱乐免责声明)

- **隐藏/功能页:**
Login/Account (含测试结果记录)

- Cart Drawer (侧边滑动购物车，增强转化)

## 2. 首页详细布局与测试弹窗逻辑

### A. 首页布局 (Scroll Order)

- **Announcement Bar:** 满$50免邮 | 输入生日，开启你的能量报告。

- **Hero Section:** * **视觉:** 4:5 比例的高清视频/大图。自然光影下，一颗珠子落入水面的慢动作，或模特佩戴手链静心冥想。
**文案:** "Balance Your Way. 你的五行，由你平衡。"

- **CTA:** [Start Your Energy Test] & [Shop the Collection]

- **The Energy Quiz (入口):** 极简设计块，通过问句引导：“你缺失的是哪一种能量？”

- **Best Sellers (滑动展示):** 重点推 $68 入门套装。

- **How It Works (三步走):** 1. Test (测试能量) -> 2. Build (选购基础链/绳) -> 3. Balance (添加元素珠)。

- **The Elements (五格布局):** 鼠标悬停显示金木水火土的关键词（如：火-热烈/创造）。

- **UGC / Instagram Wall:** 真实用户佩戴手机绳和手链的照片，强调“随行”感。

### B. 首页五行测试弹窗 (Core Logic)

- **触发机制:** 首次进入页面 3-5 秒后自动弹出（或点击 Hero CTA 触发）。

- **UI 设计:** 半透明磨砂玻璃背景，中间是优雅的表单。

- **表单内容:** * “Find the missing piece of your soul.”
Name (First Name only)

- Birthday (YYYY/MM/DD/HH - 分钟可选)

- Gender (Optional)

- **结果展示 (Instant Result):**
**雷达图/分布图:** 视觉化展示金木水火土比例。

- **文案:** “You are missing **Water**. 你目前的能量场中‘水’元素偏弱。水代表直觉与流动，缺失它可能会让你感到焦虑或停滞。”

- **推荐加购:** 下方直接出现“Water Element Bead”和“Starter Kit”的快速加购按钮 (Quick Add)。

- **存储:** 使用 Browser Local Storage 记住结果，用户回到首页后，产品列表顶部会自动显示“Recommended for your Water energy”。

## 3. 产品页面模板 (PDP)

### 套装页 (Starter Kit)

- **交互:** 必须支持“分步选购”。
Step 1: 选择基础材质（银/金）。

- Step 2: 系统根据测试结果自动勾选推荐珠子，但允许用户手动更改。

- Step 3: 实时预览总价。

- **描述:** 强调“Gift-ready packaging”（礼盒包装）和“Ritual card”（能量说明卡）。

### 单珠页 (Individual Beads)

- **微距摄影:** 展示天然宝石的纹理。

- **能量描述:** * *Example (Amethyst/Water):* “流动之石：抚平思绪，找回内心的平静。”

- **搭配建议:** “People also buy with...” (推荐基础链或配件)。

## 4. 五行测试落地页 (Backup Landing Page)
如果用户关闭了弹窗，该页面作为长久入口。

- **文案:** “Beyond Luck, It’s Balance. 超过 10,000+ 女性通过五行测试找到了她们的本命能量。”

- **深度内容:** 简述五行相生相克的现代诠释（非迷信，而是性格补足）。

- **信任背书:** “Powered by Traditional Algorithms & Modern Psychology.”

## 5. 关于我们 (Brand Story)
**[CN] 平衡，是一种选择**
我们生活在一个过载的时代，每个人都在寻找那个能让自己“稳住”的支点。Wooxing 五行，源于古老的东方智慧，却生长于现代美学。我们相信，宇宙的能量由金、木、水、火、土构成，而你亦然。我们不谈命运，只谈陪伴。每一颗天然原石，都是为了补足你此刻缺失的那一份内在力量。平衡由你，能量随行。
**[EN] Balance is a Choice**
In an era of sensory overload, we are all searching for a center of gravity. Wooxing blends ancient Eastern wisdom with modern minimalist aesthetics. We believe the universe’s energy is woven from five elements: Wood, Fire, Earth, Metal, and Water. So are you. We don’t talk about fortune; we talk about companionship. Each natural gemstone is crafted to replenish the inner strength you need right now. Balance Your Way.

## 6. FAQ 常见问题

- **如何确定我的五行缺失？** (介绍我们的测试工具)

- **珠子是天然的吗？** (强调 100% 天然原石与 925 银)

- **手机挂绳适配我的手机壳吗？** (说明通用夹片设计)

- **手链尺寸如何选择？** (提供尺寸对照表)

- **能量测试真的准吗？** (免责声明：用于自我启发与娱乐)

- **我可以自己重新排列珠子吗？** (介绍 DIY 灵活性)

- **如何保养我的能量珠宝？** (避免化学品、定期消磁建议)

- **物流时间多久？** (通常 7-14 天)

- **支持退换货吗？** (30天内无忧退换)

- **如何获得会员专属的“季度元素珠”？** (预热订阅制)

## 7. 视觉与配色方案

| 元素 | 颜色名称 | 六进制色值 | 视觉含义 |
| --- | --- | --- | --- |
| 主背景 | Mist White | `#F8F9FA` | 留白、纯净、呼吸感 |
| 金 (Metal) | Moon Silver | `#BFC1C2` | 洞察、清醒 |
| 木 (Wood) | Jade Green | `#4A6741` | 生长、疗愈 |
| 水 (Water) | Deep Ocean | `#2C3E50` | 智慧、流动 |
| 火 (Fire) | Ember Red | `#A54232` | 热情、创造 |
| 土 (Earth) | Ochre Gold | `#C29B40` | 稳固、丰盛 |
| 文字 | Charcoal | `#333333` | 高级质感 |

## 8. Shopify 建站建议

- **推荐主题:** **Warehouse** (适合多 SKU) 或 **Empire**。但如果追求极致设计感，推荐 **Dawn** (进行深度 CSS 定制) 或付费主题 **Be Yours**。

- **必装插件:**
**Quiz Kit / RevenueHunt:** 用于制作五行测试（如果不用 API 硬写，这是最快方案）。

- **Gorgias:** 智能客服，处理咨询。

- **Klaviyo:** 邮件营销（根据用户的五行结果发送针对性关怀邮件）。

- **Loox:** 收集带图评论。

- **API 实现:** 首页弹窗建议通过 **Custom Liquid** 手写一个简单的 JS 脚本调用 API，结果实时映射到 Shopify Tag 或 Metafields。

- **SEO 要点:** 关键词聚焦 "Energy Jewelry", "Five Elements Bracelet", "Meaningful Gifts for Her", "Zen Accessories"。

## 9. 转化漏斗优化 (Funnel)

- **Top (进入):** 社交媒体展示 ASMR 组装视频，引导“测测你的缺失元素”。

- **Mid (考虑):** 测试结果页不只给结果，要给“解决方案”。**“You need Water” -> 自动显示“Water Energy Bundle” -> 一键加购优惠 10%。**

- **Bottom (转化):** 购物车内显示“还差 $X 即可获得消磁白水晶碎石一份”，增加客单价。

- **Retention (留存):** 随包裹附赠一张精美的“能量养护卡”，扫码进入“五行社群”。

## 10. 首期内容准备清单

- **视觉类:**
5 个元素的单珠高清特写（要有微距感）。

- 模特在室内自然光、户外草地的佩戴生活照。

- 15 秒的品牌概念短视频。

- 五行测试结果页的五张精美背景图。

- **文案类:**
五种元素对应的“能量寄语”。

- 所有产品的详细规格（珠径、材质、重量）。

- **技术类:**
第三方五行查询 API 的 Key。

- 域名、Paypal/Stripe 支付网关。

**下一步建议：**
您希望我先为您详细撰写**五行测试结果页的 5 种不同版本的深度解读文案**，还是先为您整理一份 **Shopify 装修所需的 CSS 样式代码块**？

---
