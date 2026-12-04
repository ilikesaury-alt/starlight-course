# Starlight 交互设计语言：PACE

> 本文是全站交互的**契约文档**，只定义规则，不实现代码。
> 灵感来自 Leonxlnx/taste-skill 的 Anti-slop 内核，但**明确不做企业官网**（丢官网感，留纸页与克制）。
> 目标平台：桌面 Chrome / Edge on Windows（1240px 主栏）；窄屏只兜底，不是主战场。

## 0. 一句话内核

> 像一本会回应孩子的纸书：用纸的安静建立信任，靠可点的细节告诉孩子「这里能碰」，一次只给一件事把注意力留给学习，再用声音与星星把动作变成记忆。

**PACE** = **P**aper（纸页）· **A**ffordance（可点性）· **C**alm（安静）· **E**cho（回声反馈）。

---

## 1. 与 taste-skill 的取舍（必须记住）

来源：<https://github.com/Leonxlnx/taste-skill>（`design-taste-frontend` v2.5.1，面向企业官网的 Anti-slop skill）。

### 1.1 吸收的五条内核

| # | taste-skill 规则 | 在本项目的翻译 |
|---|---|---|
| 1 | 一个系统、一屏一决策、左右边对齐、两层盒子上限 | 单一令牌真源 `_tokens.scss`；学习页「题目+选项+提示+设置」按屏拆层，家长设置收进 `<details>` |
| 2 | 文案是人话，按钮 = 动词 + 对象 | 按钮写「听这个词」「读整句」「再听一遍」，不写「播放 / 确定 / 开始」 |
| 3 | 克制的 micro-interaction：hover 抬升 2px、按钮 step/press、focus 可见 | 统一 hover/press 层，动效只做动作的直接回声，不做背景表演 |
| 4 | 每页一个「被发牌的瞬间」(dealt moment) | 本土化为学习性 moment：答对落星、首次发音、点词出译文、今日全完成 |
| 5 | 真实内容优先：真实照片 / 真实产品 UI | 本项目的「真实」= 真实教材文字、真实点读发音、真实进度；不用 stock photo，不画通用 dashboard |

### 1.2 明确不要的部分

- 企业官网的 hero / section / footer 切分、整屏一屏一段的节奏。
- 摄影库、外部图库借用、品牌 logo 外链；项目自有版权 PDF 不入库，只留文字数据。
- shader / WebGL / scroll scene / 视差 / 卡片轮播 / 定时 tab。
- 320/390px 的手机优先断点体系与目标氛围；主战场是桌面 1240px。
- 冷、硬、高对比的「大厂官网」语气；本项目是温暖、低彩度、童趣但克制的纸页。
- 紫色/淡紫作为通用强调色。Rocket Girl 的葡萄紫是**绘本资产色**，只在 RG 自己的作用域内使用，不外溢为全站强调。

---

## 2. Paper（纸页层）：视觉基调

> 已经实现大半（`_tokens.scss`），本节是**契约**，不是新设计。

1. **一个底**：骨白纸 `#f2f1ee`。所有卡片是这张纸上的「另一张纸」，靠 1px 细边或一档色阶浮起。**无常驻阴影、无渐变、无呼吸光晕**；阴影只给真正浮起的浮层（弹窗 / tooltip / toast）。
2. **满色只做标记**：模块身份 = 4px 满色条 + 浅色调底 + 同色深字（见 `_theme.scss` 的 `home-entry` mixin）。满色绝不铺大面积；大块交给同色相的浅色调。
3. **两层盒子上限**：纸页(sheet) → 区(zone) → 控件，最多三层；「卡片里再套 chip 里再套 chip」不允许，压平为同层并行。
4. **字号纪律**：正文 ≥15px，页面主标题 28px，同屏字号 ≤7 档；字体分工 `--font-cute` 只给标题/单词卡等角色位，正文一律 `--font-sans`。
5. **对比度纪律**：正文与弱化文字 ≥4.5:1；满色不直接落在浅色底上当文字。
6. **纸页骨架共用**：`/starlight`、`/reading`、`/reading1`、`/rocketgirl`、`/flyguy`、`/winnie`、`/frog-and-toad` 用同一套白纸页 / hero / 目录 / 展开阅读器流程；新增绘本只加 `bookWall.ts` 一条数据，首页恒 2 卡。

---

## 3. Affordance（可点性层）

### 3.1 三态契约

| 状态 | 视觉契约 | 例子 |
|---|---|---|
| **可点** | 白底/浅色底 + 1px 控件边 + 右侧 `→` arrow + hover 抬升 2px | 课程入口、书馆可读卡、下一课按钮 |
| **当前/选中** | 左侧 4px 色条 或 下划线 Tab 或 浅色底 + 同色深字 | 当前单元、当前句型卡、Tab |
| **不可点** | 灰态 `<div aria-disabled>` + 无 arrow + 无 hover + 无 pointer 光标 | 书馆准备中卡、未开放入口 |

### 3.2 规则

1. 每个页面/卡片只留**一个主行动点**。不做「播放 + 收藏 + 更多」三个同级按钮；次要动作收进 `<details>` 或次级按钮。
2. 主按钮文案 = **动词 + 对象**，不用「播放 / 确定 / 开始 / 提交」这类空动词。
3. 焦点环统一走 `focus-ring` mixin（2px brand + 2px offset）；Tab 顺序 = 视觉顺序；不可点元素不进 Tab 序列。
4. 可点区域最小 44×44px（含底部导航与图标按钮）。
5. e2e class 锚点一律不改名；改样式不得破坏现有选择器与文案断言。

---

## 4. Calm（安静层）：注意力与信息密度

1. **一屏一决策**：
   - 首页：今天做什么（今日清单）→ 选主课/阅读/练习（三档入口）。
   - 学习页：题目 → 选项 → 提示；家长设置、词表、诊断面板默认收起。
   - 阅读页：目录 → 展开一篇 → 点词/译文；不在目录里堆搜索 + 筛选 + 进度。
2. **默认收起原则**：任何「家长专用 / 诊断 / 高级设置」不得默认展开在孩子的路径上；用 `<details>` 或家长模式门槛。
3. **孩子/家长模式不是安全边界，是产品分层**：孩子模式下破坏性操作**整块不渲染**（不在 DOM 里），不是 CSS 隐藏；家长开关藏顶栏角落的小锁。
4. **动效预算**（只做动作回声，不做独立表演）：
   - hover / press 反馈：8~150ms，`transform: translateY(-2px)` / `scale(0.96)`。
   - hero 入场：仅首页一次，≤400ms。
   - 答对庆祝：一次 `pop` ≤600ms，配一句人话夸奖。
   - **禁止**：scroll-linked fade、卡片循环轮播、定时 tab、随机闪烁、视差、装饰性光斑。
   - `prefers-reduced-motion: reduce` 下全部静止，内容不隐藏。
5. **声音优先于动画**：幼儿产品的 moment 是声音（点读即响），动画只做收尾，不抢注意力。

---

## 5. Echo（回声层）：反馈语言

> taste-skill 的「dealt moment」在本项目的本土化：**动作 → 回声，一一对应**。

### 5.1 动作-回声对应表

| 孩子动作 | 回声（反馈） | 硬约束 |
|---|---|---|
| 点单词 | 立刻出声（微软神经语音 Edge / 有道 / 百度 / WebSpeech 兜底链） | TTS 1~3s 出声是底线；空白音频判 failed；不静音 |
| 答对题 | 星星落袋 + 一句人话夸奖 + 卡片轻 `pop` | 星规唯一真源 `src/utils/stars.ts` |
| 答错 | 不出现红叉；给「再听一遍」+ 音素格子提示，错误是可继续的下一步 | 错误可重试，不打断流程 |
| 展开绘本 | 即记「今天读了」 | 完成信号取「展开阅读器」那一刻，不要求点确认 |
| 今日三项全完成 | 收束文案「🎉 今天的任务都完成啦」 | 三项分别不同源，不混成一个布尔 |
| 点词（阅读） | 弹出中文释义 tooltip，查不到用整句中文兜底 | 稳定引用缓存，不能打断朗读 |

### 5.2 每页一个 moment

- 首页：今日清单三项全完成。
- 学习页：首次打开课的单词卡入场 + 第一次发音。
- 阅读页：点词出中文。
- 复习页：连续答对的数字/星星叠亮。
- 书馆页：可读卡 hover 抬升 + 进入阅读的箭头。
- 测验结算：`QuizEngine` 全对时下一场彩纸（`Confetti`，24 片 / 2.4s 一次性）；有错不庆祝。见 `Confetti.test.tsx` + `QuizEngine.confetti.test.tsx`。
- 发音失败：兜底链全失败时按钮变 🔁 + 「没声音，再点一下～」气泡（`onFailure` 回调），2.6s 自动收起；覆盖不了「引擎报成功却没出声」的假死静默（需另做出声检测）。

**声音是主回声**：任何moment不得依赖声音以外的效果才能成立；但动画不得掩盖或延迟声音。

---

## 6. 文案语气（Voice）

1. 面向 6~9 岁孩子：短句、动词开头、具体名词；不说教、不卖弄。
2. 面向家长：人话状态（「今天读了 1 篇」），不堆术语；破坏性操作旁必须有备份入口。
3. 按钮：动词 + 对象；标签/徽标：名词或数量；提示：一句能读完。
4. 不 invented facts：书馆蓝思区间、年级按用户书单原样展示，不伪造进度。
5. e2e 锚定文案不可改（见下表）。
6. **数学专项的按钮文案**（2026-12 审计落地）：选择题确认 = 「就选这个」、得数提交 = 「算出得数」（动词+对象）。「下一步」「取消」是标准流程导航/反动作，不算空动词，保留。`tests/math-practice.spec.ts` 已同步钉死。

---

## 7. 令牌与实现契约（已落地）

> SCSS 真源在 `src/styles/_tokens.scss:139-146`，`:root` CSS 变量在同文件 `:267-273`。
> 全局 reduced-motion 兜底在 `src/styles/_motion-reduce.scss`（`index.scss` 最后加载）。
> 改取值只改令牌，调用点一律 `var(--xxx)`，**不要再写死兜底值**（写死会让令牌改了不生效）。

| 令牌 | 取值 | 用途 |
|---|---|---|
| `--motion-hover` | 150ms | hover/press 过渡 |
| `--motion-press` | 120ms | 按压反馈 |
| `--lift` | 2px | 可点卡 hover 抬升 |
| `--focus-ring` | 2px | 焦点环宽度 |
| `--moment-once` | 600ms | 一次性入场/庆祝动效上限 |
| `--tap-min` | 44px | 最小点击区域 |

- hover 层只加在「可点」状态，禁止给纯文本/静态块加。
- `prefers-reduced-motion` 下：各模块的局部 `@media`（带语义，如「保留颜色反馈」）照旧；
  全局兜底 `_motion-reduce.scss` 把所有 animation/transition 压到 0.01ms 并清零 delay，
  确保没有漏网的循环动效；**内容始终可见**（`fill-mode:both` 的入场动画靠清 delay 收回 opacity）。

---

## 8. e2e 锚点保护表（改动前必查）

| 类型 | 锚点 | 所在测试 |
|---|---|---|
| 首页文案 | `Starlight 主课`、`听写练习`、`字母积木`、`阅读小故事`、`绘本桥梁书馆` | `tests/home.spec.ts`、`tests/reading.spec.ts`、`tests/eng3a.spec.ts`、`tests/book-wall.spec.ts` |
| 首页 class | `.cn-home-entry` `.en3-home-entry` `.sl-home-entry` `.rg-home-entry` `.fg-home-entry` `.dt-home-entry` `.ab-home-entry` `.rd-home-entry` | 各模块 spec |
| 首页新锚点 | `.bw-home-entry` | `tests/book-wall.spec.ts` |
| 阅读区 | `.reading-body` `.reading-title` `.reading-sent` `.reading-zh` `.reading-say` `.tt-word`；`.sl-series-tab` 恰好 2 项；译文在英文下方左对齐 <6px | `tests/starlight-zones.spec.ts`（41 条） |
| 书馆 | 可读卡 `<Link>` / 灰态 `<div aria-disabled>` | `tests/book-wall.spec.ts` |
| 数学 | `[data-testid="problem-text"]`、`.mp-choice`、`.mp-step-chip`；打印视图无答案 | `tests/math-practice.spec.ts` M1~M6 |
| 听写入口 | `chooseSpell()` / `openParentSettings()` helper；`mode` 默认 `choice` | `tests/dictation.spec.ts` |
| 今日清单 | 固定三行、文案锚点、`.wb-primary` | `tests/home.spec.ts`、`tests/TodayTasks.test.tsx` |

**改动任何交互前**：先确认是否触碰上表；若触碰，同步更新 e2e 并跑 `npm run e2e` + `npm run check`。

---

## 9. 落地顺序（建议）

1. 本文作为契约真源，后续所有 redesign 先对照第 2~6 节。
2. 给 `_tokens.scss` 补第 7 节交互令牌 + hover 层 + reduced-motion。
3. 按钮文案审计：按第 3.2 / 6 节改，保护第 8 节锚点。
4. 样板页：`BookWall` —— 可读/灰态卡共存，最适合验证「三态 + 一屏一决策 + moment」。
5. 每个页面改完跑 `npm run e2e`；首页/阅读区契约最密，最后改。

---

## 10. 禁止清单（红线）

- 官网式大 hero + 多 section + closing footer 的落地页结构。
- 摄影库图片、外部品牌图标、通用 dashboard 插画。
- shader / WebGL / scroll scene / 卡片轮播 / 定时 tab / 视差 / 随机闪烁。
- 常驻阴影、渐变底、呼吸光晕、满色大色块、紫色外溢为全站强调。
- 按钮空动词（播放/确定/开始/提交）、无效文案、编造数据。
- scroll-linked fade、每个 section 都入场、超过 600ms 的庆祝动效。
- 改 e2e class 锚点或锚定文案而不更新测试。
