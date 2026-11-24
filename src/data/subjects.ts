// 工作台学科注册表（轻量元信息，零教材数据 import）。
//
// 与 modules.ts 的分工：
//   modules.ts     —— SRS 复习池的模块筛选，故意不含数学 / 读词训练
//   subjects.ts    —— 首页「今天做什么 / 去哪学」的工作台入口，按年级展开
//
// 新增年级内容 = 这里加一条 + 对应数据包，首页 / 导航 / 进度都不用改代码。
// hue 用设计令牌变量，不写死色值（模块色是分类编码，不是装饰）。

import { gradeAtLeast, type GradeId } from './grades'

export type WorkSubjectId =
  | 'starlight'
  | 'chinese'
  | 'eng3a'
  | 'reading'
  | 'math'
  | 'dictation'
  | 'alphablocks'
  | 'readwords'

export type WorkSubjectGroup = 'main' | 'reading' | 'practice'

export interface WorkSubjectMeta {
  id: WorkSubjectId
  label: string
  /** 入口路由；册次相关的由页面自己按 homeLevel 分发 */
  path: string
  emoji: string
  group: WorkSubjectGroup
  /** 从哪个年级开始出现 */
  from: GradeId
  /** CSS 设计令牌变量（var(--xxx)） */
  hue: string
}

export const WORK_SUBJECTS: WorkSubjectMeta[] = [
  { id: 'starlight', label: '主课', path: '/starlight', emoji: '🌟', group: 'main', from: 'pre', hue: 'var(--amber)' },
  { id: 'chinese', label: '语文', path: '/chinese', emoji: '📚', group: 'main', from: 'g3', hue: 'var(--rose)' },
  { id: 'eng3a', label: '英语', path: '/eng3a', emoji: '📘', group: 'main', from: 'g3', hue: 'var(--brand)' },
  { id: 'reading', label: '阅读', path: '/reading', emoji: '📖', group: 'reading', from: 'pre', hue: 'var(--grape)' },
  { id: 'dictation', label: '听写', path: '/dictation', emoji: '✏️', group: 'practice', from: 'pre', hue: 'var(--leaf)' },
  { id: 'alphablocks', label: '字母积木', path: '/alphablocks', emoji: '🧱', group: 'practice', from: 'pre', hue: 'var(--coral)' },
  { id: 'readwords', label: '读词', path: '/read', emoji: '🔤', group: 'practice', from: 'pre', hue: 'var(--brand)' },
  { id: 'math', label: '数学', path: '/math', emoji: '🧮', group: 'practice', from: 'g3', hue: 'var(--brand)' },
]

/** 某年级能看到哪些学科（当前年级 ≥ 学科起始年级即可见）。 */
export function subjectsForGrade(grade: GradeId): WorkSubjectMeta[] {
  return WORK_SUBJECTS.filter((s) => gradeAtLeast(grade, s.from))
}

export function subjectOf(id: WorkSubjectId): WorkSubjectMeta | undefined {
  return WORK_SUBJECTS.find((s) => s.id === id)
}

/** 年级上下文条只展示主课/阅读两类；练习类仍留在底部「练一练」区，不抢主视觉。 */
export function contextSubjectsOf(grade: GradeId): WorkSubjectMeta[] {
  return subjectsForGrade(grade).filter((s) => s.group !== 'practice')
}
