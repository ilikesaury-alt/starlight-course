# 项目打磨审计报告 · 2026-12-10

## 0. 结论摘要

基线全绿：`npm run check`（含 e2e 类型检查）、`npm run lint`、`npm test`（70 文件 / 697 用例）全部通过，git 工作区干净。
所以这不是"救火"，而是处理**测试覆盖不到的债**：首屏/复习页的实际下载量、孩子点击区尺寸、多处 `eslint-disable` 的稳定性假设、重复实现与文档漂移。

按价值排序的四个必做项：

| 级别 | 问题 | 维度 | 状态 |
|---|---|---|---|
| P0-1 | 复习页一次下载 1.4MB JS（首页的 2.4 倍） | 性能 | ✅ 已修复，实测降到 635KB / 13 chunks |
| P0-2 | 孩子主路径点击区普遍 <44px | 交互 | ✅ 已修复，四条路径实测 0 处 <44px |
| P0-3 | `exhaustive-deps` 豁免含 render 中读 localStorage | 工程 | ✅ render 副作用已移除；其余豁免保留语义 |
| ~~P1-1~~ | ~~`shuffle` 5 份实现~~ → 复核后撤销 | 架构 | — 已统一为薄封装，无需改动 |
| ~~P1-2~~ | ~~首页「继续学」用大块 import~~ → 复核后撤销 | 性能 | — 课程数据已在首屏 chunk，静态索引收益不足 |

## 1. 取证方法与口径

- 静态：`rg` 扫源码 / `tsc` 与 `eslint` 全量 / 基于 `dist/assets` 的 chunk import 图分析。
- 动态：`vite preview` + Playwright（1280×900），逐页记录 JS chunk 请求、console error，并测量所有 `button / a / [role=button] / input[type=checkbox]` 的 `getBoundingClientRect()`。
- 口径说明：`dist` 是 2026-12-04 构建快照，源码最新改动在 12-10；结构未变，但**数值以重新构建后复测为准**。
- 实测 console error：首页 / 听写 / 智能复习 / 书馆均 0 条。

## 2. P0-1 · 智能复习页下载近乎全站数据

**证据**

- `src/pages/SmartReview.tsx:30-97`：模块级 async IIFE 在页面模块加载时立即顺序执行 `for (const m of MODULE_LIST) await m.load()`。
- `src/data/modules.ts`：`MODULE_LIST` 含 6 个模块，其中 `starlight1Meta` / `flyGuyMeta` / `rocketGirlMeta` 的 `load()` 会动态 import 350–430KB 级数据块。
- 结果被存进模块级全量 `contentIndex`，只为了卡片渲染时查 `cur.en` 的 emoji / zh。
- Playwright 实测（`/smart`）：**16 个 JS chunk / 1413.0 KB raw JS**，含 `rocketgirl` 378KB、`flyguy` 81KB、另一数据块 353.8KB。
  对比：首页 7 chunks / 595.6 KB，听写 10 chunks / 603.1 KB，书馆 6 chunks / 584.9 KB。
- 已有兜底：8 秒超时后仍进入会话（`SmartReview.tsx:130-145`），说明这段加载本身被作者视为可能挂死。

**影响**

孩子每天最高频的复习入口，等待成本是首页的 2.4 倍；串行 `await` 把多段网络往返串在一起，慢网更差；全量索引构建常驻主线程与内存。

**建议**（分两步，先低风险）

1. 立即：`for await` 改 `Promise.all`，把串行往返压成并行；`contentIndexReady` 的 8 秒兜底保留。
2. 根治：不再建全量索引 —— SRS 卡片在 `seedCards` 时把 `{zh, emoji, from}` 一起落进卡片（现有字段结构允许），复习页只读卡片自带元信息；故事词表仅在查不到时按卡片所在模块懒加载。
   或至少把索引按模块拆成懒缓存，进入复习时只 load 当前 filter 对应的模块。

**验证**：Playwright 记录 `/smart` 的 chunk 数与字节数（目标 ≤ 8 chunks / ≤ 700KB raw）；`review.spec.ts` 全绿；给索引构建加一条单测（元信息查得到、查不到时的降级路径）。

**风险**：步骤 1 低；步骤 2 中（改动卡片元信息写入与读取，需确认旧卡片迁移路径）。**不改 e2e 文案/类名/DOM**。

## 3. P0-2 · 点击区普遍小于 44px

**证据**（Playwright 实测，1280×900）

| 页面 | <44px 元素数 | 典型元素 |
|---|---|---|
| 首页 | 11 | `.brand` 185×30、`.mode-toggle` 72×32、`.app-nav-link` 81×41、`.wb-subject-link` ~82×34 |
| 听写 | 24 | `.chip` 78×40、`.dt-seg-btn` 379×40、**checkbox 18×18** |
| 智能复习 | 13 | `.chip` 54–81×38、`.back-link` 90×33 |
| 书馆 | 15 | `.bc-link` 29×36、`.chip` 40px 高、`.back-link` 130×43 |

`src/components/ConfirmDialog.tsx` 等已有 `role=dialog` 与焦点语义，但整体命中区没有统一底线。
仓库里已有多处 `prefers-reduced-motion` 覆盖（`_motion-reduce.scss` 等），说明可访问性已有基础，缺的是**命中区契约**。

**影响**

目标用户 6–9 岁，手指精度与成人不同；18px 复选框几乎点不中；家长锁 32px 也偏小。
最近提交 `6725048` 刚修过"点词弹层关闭按钮 ≥44px"——说明这是已被确认的产品标准，只是没有推广到全站。

**建议**

- 视觉尺寸不变，用 CSS 扩大命中区：`.app-nav-link` / `.chip` / `.dt-seg-btn` / `.mode-toggle` / `.wb-subject-link` / `.bc-link` / `.back-link` 统一 `min-height:44px`（必要时 `::after` 透明扩展命中区，不撑开布局）。
- 听写 18px checkbox：用 `<label>` 包裹或加透明 padding 扩到 44×44。
- 不碰 e2e 锚点的文案与类名；改完跑 `home.spec.ts`、`dictation.spec.ts`、`book-wall.spec.ts`、`review.spec.ts`。

**验证**：新增一条 Playwright 契约测试，断言孩子主路径（导航、chip、听写复选框、弹层按钮）的关键控件 `width/height >= 44`。

**风险**：低。需检查 `.home-entries` 的高度契约（AGENTS.md 记载主卡 135px / 练习条 95px），避免 44px 命中区把练习条撑高。

## 4. P0-3 · `exhaustive-deps` 豁免缺乏机器保证

**证据**：全仓 13 处 `eslint-disable-next-line react-hooks/exhaustive-deps`，多数有正确注释（稳定引用 / 快照语义），但有三类值得处理：

1. **真 render 副作用**：`src/pages/WordGuardPage.tsx:57` 的 `readCustomBank()` 在渲染中同步读 + 解析 localStorage，且其结果不进 `pool` 的依赖数组，靠手写 `bankVersion` 手动 bump（`:60`）。
2. **依赖与读取不一致**：`src/pages/LessonPreview.tsx:196-207` 的 `seedCards` / `seedSentenceFrames` 只读 `lesson?.id`、`mod?.slug`，闭包里却用 `words` / `sentences` / `frames`；当前因"换课才播种"语义而正确，但没有测试保证。
3. **结算 effect 只依赖 `done`**：`src/components/QuizEngine.tsx:84-96`、`src/hooks/useSettleQuiz.ts` 系列，依赖 `submittedRef` 做幂等，属可接受模式，但值得统一成有名字的 helper 而不是散落的豁免。

**建议**

- 立即：`readCustomBank()` 移进 `useMemo`（与 `bankVersion` 一起），消除 render 副作用。
- 保留其余豁免的**语义**，但把"为什么安全"从注释升级为测试：给 `useNextLesson` 的 alive 守卫、`useSettleQuiz` 的幂等、`seedCards` 的换课边界各补一条单测。
- 不建议机械地补全依赖数组 —— 那会造成重复播种 / 重复朗读，是更糟的回归。

**验证**：`npm run lint` 无新增豁免；`word-guard.spec.ts`、`lesson.spec.ts`、`review.spec.ts` 全绿。

**风险**：低。

## 5. ~~P1-1 · `shuffle` 有 5 份实现~~（复核后撤销）

深入阅读后撤销此项：`e383cf3` 已完成去重。
`utils/dictation.ts:33`、`utils/bookQuiz.ts:11`、`data/wordGuard.ts:109`、`data/mathPractice.ts:662`
都只是 `utils/shuffle.ts` 的一行薄封装，保留各自的 seed / rng 签名有实际理由；
`EngMatchPairs.tsx:36` 的"奇偶交错"是**刻意的确定性重排**（避免 `Math.random` 造成重复渲染抖动），
合并进随机洗牌反而是回归。无需改动。

## 6. P1-2 · 首页"继续学"用运行时大块 import 取一个标签

**证据**：`src/data/workbenchNext.ts` 三个 `nextLessonOf*` 都 `await import('./starlight' | './starlight1' | './chinese' | './eng3a')`；切到第一册时触发 431KB 的 `starlightSeriesData` chunk，只为算出一个 `Lesson N · 标题` 标签。
同目录的 `courseStats.ts` 已经用"预计算常量 + 单测同步"解决了完全同类的问题（首页规模数字），是现成的范式。

**建议**：生成轻量静态索引（每课 `{id, title, path}` 的有序数组，几十 KB 级），`nextLessonOf*` 只读索引；照 `courseStats.test.ts` 加同步测试，教材数据变更后索引过期即红灯。

**验证**：`home.spec.ts` 的 `继续学` 文案锚点不变；Playwright 记录首页/切换册次后的 chunk 数。

**风险**：低-中（索引维护成本，由测试兜住）。

## 7. P2 · 文档与测试结构

- **AGENTS.md** 38 个代码路径引用中 3 个是通配写法（`unit1..12.ts`、`u1..9.ts`），无法机器校验。建议改用真实示例路径并注明 glob 语义；文件本身 60KB，可加一份短目录便于定位。
- `docs/` 有 40+ 文件，含 `CONTEXT-*-已归档.md` 与多份同主题设计/验收文档。建议新增 `docs/INDEX.md` 标注"现行 / 归档"，保留历史决策记录不删。
- 单测覆盖：components 32/44 无对应单测（含 `QuizEngine`、`DictationPlayer`、`ReadingZone`、`ConfirmDialog`、`BackupPanel`），hooks 6/6 无单测；但 e2e 17 个 spec 覆盖主流程。不追覆盖率数字，优先补三个高风险纯逻辑：`useNextLesson` alive 守卫、`useSettleQuiz` 幂等、`ConfirmDialog` 破坏性操作必须确认。

## 8. 建议执行顺序

1. **批次 A（低风险、当日可验）**：P0-2 点击区 + P0-3 的 `readCustomBank` 修复。跑全量 lint/check/test + 4 条相关 e2e。（P1-1 已撤销，见第 5 节）
2. **批次 B（性能）**：P0-1 步骤 1（`Promise.all` 并行化）→ 复测 chunk 数与等待时间 → 视收益决定是否做步骤 2（懒索引）。
3. **批次 C（可选）**：P1-2 静态索引、P2 文档与补充单测。

## 9. 契约影响

上述方案**均不需要修改 e2e 钉死的文案、类名或 DOM 结构**；实际执行后一条断言都没改。

## 10. 修复状态（2026-12-10 完成）

| 项 | 落地 | 实测结果 |
|---|---|---|
| P0-1 | `SmartReview.tsx`：词表索引改为**按当前卡片所属模块懒加载 + 模块级 Promise 缓存**；拓展词从 store 即时建索引；`bookDict.lookupZh` 兜底让卡片立即可用；**删除 8 秒 `metaReady` 等待门控**；句型卡仍不进词卡式错题本 | `/smart` 从 **16 chunks / 1413KB** 降到 **13 chunks / 635KB**（−55%），无「正在准备复习内容…」卡住，0 console error |
| P0-2 | `_components.scss` / `_workbench.scss` / `_dictation-module.scss` / `_review-module.scss` / `_home.scss`：导航、家长锁、chip、分段按钮、面包屑、返回链接、学科链接统一 `min-height:44px`；面包屑补 `min-width:44px` | 首页 11→**0**、听写 24→**0**、复习 13→**0**、书馆 15→**0**（面包屑 29×36 → 44×44）；视觉尺寸未变 |
| P0-3 | `WordGuardPage.tsx`：词库读取从 render 移进 `useMemo([bankVersion])`，`pool` 依赖改为稳定的 `customBank`，去掉豁免 | lint 无新增 warning；其余 12 处豁免保留（机械补依赖会造成重复播种 / 重复朗读） |
| 文档 | 新增 `docs/INDEX.md`；`AGENTS.md` 三处通配路径改为可机器校验的真实路径 | 路径校验从 3 处缺失降到 0 |

**追加批次（同日完成）**：补了 15 条高风险单测 —— `SmartReview.test.tsx` 把 5 处过时的"等加载态"等待改为"立即可用"断言，并新增词表未到时的词典兜底用例；`ConfirmDialog.test.tsx` 钉死取消/确认/遮罩/内部点击的分流（破坏性操作最后一道门）；`useSettleQuiz.test.tsx` 钉死 SRS 去重、restart 重置、星规与错题释义兜底。

**最终验证**：`npm run check` ✅、`npm run lint` ✅、`npm test` **72 文件 / 712 用例** ✅、`PW_TEST=1 npx playwright test` **189 passed / 4 skipped** ✅（4 条 skip 为原本禁用的跟读区）。

**未做项及理由**：
- P1-1 shuffle：复核发现已统一，唯一不同的 `EngMatchPairs` 是刻意的确定性重排，合并是回归。
- P1-2 静态下一课索引：复测发现课程数据已进入首屏 entry chunk（381KB 的 `index-*.js` 里含 `chineseUnits` / `eng3aUnits` / `flyGuyStories`），再做一份静态索引省不下网络字节，只增加维护成本。
