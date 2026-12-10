# 第二轮打磨审计 · 2026-12-10

## 0. 本轮范围

第一轮已处理复习页下载量、44px 命中区、render 副作用与测试覆盖。本轮只查**没碰过**的区域：首屏依赖链、键盘/读屏、语音链路竞态、持久化边界。

基线：工作区干净（`6722ebe` + `616b877` 已提交），`check` / `lint` / 712 单测 / 189 e2e 全绿。

## 1. P0 · 首屏 chunk 仍把整份课程数据打进去

### 证据

- 构建产物 `dist/assets/index-BH_nFkRr.js`（311,860 bytes，gzip 约 96KB）里同时出现
  `Welcome to school`（预备级单元标题）、`花木兰`（语文课）、`doll`（英语词）、`u1-1`（第一册课 key）。
- 首屏 chunk 的静态 import 只有 `vendor`，说明这些数据是被**静态引用链**打进来的。
- 三条静态引用链：
  1. `src/store/useCourseStore.ts:4` import `MODULE_LIST`，只为了 migrate 时取 `starlight` 的单元 slug 列表（`:354-360`）；
  2. `src/store/useCourseStore.ts:11` + `src/store/slices/shared.ts:5` import `starlight.ts`，只为 `lessonsOf(unitId)` 取课 id 列表；
  3. `src/components/TodayTasks.tsx:19-21` import `starlight.ts` / `chinese.ts` / `eng3a.ts`，只为算"继续学 · 第 N 课"的标题与路径。
- **注释与代码矛盾**：`useCourseStore.ts:29-32` 写着"store 不再自己去查教材数据…在 store 里 import 课程数据等于把课程数据塞进首屏 chunk（实测 +125KB gzip）"，但 `lessonsOf` 还在原地。这是重构遗留，不是有意设计。

### 影响

孩子每次打开应用都要下载/解析三套教材的完整对象（单词、句子、课文、题目），只为得到 96 个课号和一个"下一课"链接。
`courseStats.ts` 已经用"预计算常量 + 同步测试"解决过同类问题，本项是同一个坑的另一半。

### 方案（低风险、可验证）

1. 新增轻量索引 `src/data/lessonIndex.ts`：
   - `STARLIGHT_LESSON_IDS: Record<string, number[]>`（12 单元 × 课号，纯数字）；
   - 三套教材的**有序轻量课目录** `{ slug, lessonId, title, path }`，供"继续学"同步查。
2. `useCourseStore.ts` / `slices/shared.ts` 的 `lessonsOf` 改读索引；migrate 的 `starlightUnitIds` 改用索引的 keys，**移除对 `modules.ts` 的静态 import**（保留 type-only import，会被编译擦除）。
3. `TodayTasks.tsx` 改读索引，**文案、链接、三行结构一律不动**（e2e `home.spec.ts:133/156` 钉死）。
4. 加同步单测：索引与教材数据源逐项比对，教材改了索引不一致就红灯（照 `courseStats.test.ts` 模式）。

**验证**：构建后 entry chunk 应显著变小；`home.spec.ts` / `progress.spec.ts` / 全部 store 单测绿；新增索引同步测试绿。

**风险**：低-中。migrate 分支要保住旧数据语义（`completedPreviews` / `completedStories` 的拆分规则）。

## 2. P1 · ConfirmDialog 没有键盘退出路径

### 证据

`src/components/ConfirmDialog.tsx`：有 `role="dialog"` / `aria-modal="true"` / `aria-label`，但

- 无 `Escape` 关闭；
- 打开时焦点仍在触发按钮，Tab 会走到弹层背后的页面；
- 无焦点陷阱，`aria-modal="true"` 与实现不符。

### 影响

家长用键盘操作时，误打开"重置全部数据"后只能靠鼠标点"先不啦"；读屏用户可能不知道弹层已经出现。
这是产品分层里"破坏性操作"的最后一道门，值得补完整。

### 方案

- `useEffect` 监听 `Escape` → `onCancel`；
- 打开时把焦点放进弹层（确认或取消按钮），关闭时归还给触发元素；
- 最小焦点陷阱：Tab 只在弹层的两个按钮间循环；
- 不改 DOM 结构、文案、类名，`tests/home.spec.ts` 的"孩子模式连文本都没有"断言不受影响。

**验证**：`ConfirmDialog.test.tsx` 补 3 条（Esc、焦点进入、关闭归还）；全量 e2e 绿。

**风险**：低。

## 3. P2 · 已复核但撤销的项

- **语音链路竞态**：`speakService.ts` 用 `sessionId` guard + `activeEnd` 复位 + `budgetTimer` 清理 + `onAudio` 只在当前会话更新引用；`speakerControl.ts` 有全局唯一发声者、卸载取消、长朗读只复位动画不掐音频。`speakService.test.ts` / `speakerControl` 相关测试已覆盖。无需改动。
- **PWA precache 8.6MB / 377 条**：全部 JS/CSS/图片都在预缓存里，是离线优先的既定设计（`vite.config.ts` 的 `globPatterns`），不是缺陷。改它等于改产品形态，本轮不动。

## 4. 执行顺序与实测修正

1. P0：轻量索引 + 三条静态链改读索引 + 同步测试 → 构建复测首屏 chunk → e2e。
2. P1：ConfirmDialog 键盘与焦点 → 补测试 → e2e。
3. 全部验证通过后提交。

**中途发现并追加**：只改 store / TodayTasks 后，entry chunk 从 311,860 → 167,612 字节（−46%），
但首页**总下载量反而从 596KB 变成 609KB** —— `workbenchNext.ts` 仍在 `await import` 三套完整教材
（81+67+87KB）只为三个「继续学」标签。补上第四处：`workbenchNext` 也改读同一份轻量索引，
第一册因目录在 431KB 的 starlightSeriesData 里、只在选中时才动态加载，保持原样。
最终实测见下节。

## 5. 完成状态（2026-12-10）

| 项 | 落地 | 实测 |
|---|---|---|
| P0 首屏瘦身 | 新增 `scripts/gen-lesson-index.mjs`（构建期生成 182 条课目录 / 21KB）；`store` / `slices/shared.ts` / `slices/progressSlice.ts` / `TodayTasks.tsx` / `workbenchNext.ts` 改读索引；新增 `lessonIndex.test.ts` 逐项比对教材 | entry chunk **311,860 → 167,612 字节（−46%）**；首页 **7 chunks / 596KB → 7 chunks / 377KB（−37%）**；0 console error |
| P1 弹窗键盘 | `ConfirmDialog.tsx`：Escape=取消、打开焦点进取消按钮、Tab 两按钮循环、关闭归还触发者；`ConfirmDialog.test.tsx` 补 4 条 | 10 条弹窗测试全绿 |

**最终验证**：`npm run check` ✅、`npm run lint` ✅、`npm test` **73 文件 / 721 用例** ✅、
`PW_TEST=1 npx playwright test` **190 passed / 3 skipped** ✅、生产构建 ✅。
**未改任何 e2e 文案、类名或 DOM 断言。**

**维护约定**：教材课目录增删改后必须重跑 `node scripts/gen-lesson-index.mjs`；
忘了跑会由 `lessonIndex.test.ts` 红灯拦住。第一册数据不进索引（避免首屏变大），仍按需动态 import。
