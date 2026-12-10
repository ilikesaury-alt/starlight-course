# docs 目录索引

按用途分类，帮助快速定位"哪份还作数"。**历史设计/调研记录全部保留**，不要因为年代久就删——它们是决策依据，但不要当现行规格照做。

## 现行契约（改代码前必读）

| 文档 | 约束什么 |
|---|---|
| `../AGENTS.md` | 项目总口径：数据位置、e2e 文案/类名锚点、TTS 链路、各模块不可回退的决策 |
| `interaction-language.md` | 全站交互语言 PACE（`styles/paceContract.test.ts` 把关键约束写成测试） |
| `reading-passage-style.md` | 两册阅读短文的文体规格与允许词口径（`check-reading.mjs` / `check-reading1.mjs` 实测） |
| `specs/reading-module.md` 等 `specs/` | 阅读模块的规格与验收口径 |
| `features/desktop/HANDOFF.md`、`features/dictation/HANDOFF.md` | 对应功能的交付边界与后续工作 |
| `features/platform/平台化演进路线.md` | 数据落盘 / 备份恢复的路线与 P0 落地说明 |

## 本次打磨

- `polish-audit-2026-12-10.md` —— 深度审计报告：问题证据、影响、方案、验证与修复状态。

## 架构与专项设计（记录决策，不是待办清单）

`architecture-review-2026-07-29.md`、`book1-audit-and-visuals.md`、
`starlight-module-design-plan.md`、`starlight-module-redesign.md`、
`dictation-design.md`、`dictation-alphablocks-redesign.md`、
`eng3a-module-redesign.md`、`reading-module-redesign.md`、
`Starlight主课程需求规格.md`、`Starlight主课程设计文档.md`、`Starlight主课程功能优化方案.md`、
`ui-redesign-taste-skill.md`、`ui-layout-optimization.md`、`lesson-detail-ui-research.md`、
`ui-review-children-ux.md`、`speaking-scaffold-research-2026-09-28.md`。

## 调研（结论可能已过时，引用前看日期）

`github-research-kids-english-2026-07-31.md`、`github-research-learning-workbench-2026-10-17.md`、
`tts-library-research.md`、`英语学习路线调研与开源参考.md`。

## 已归档（明确标注"勿据此实施"）

`CONTEXT-听写练习-已归档.md`、`CONTEXT-我的工作台-已归档.md`、`CONTEXT-阅读短文-已归档.md`。

## 截图

`shots/` 是各阶段 UI 实测截图（含首页三层结构、阅读器、桌面壳）；改版前后对比用它，不作为断言基准。
