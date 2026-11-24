// 年级注册表（轻量元信息，零教材数据 import）。
//
// 为什么单独成文件：首页、上下文条都要读年级名，一旦在这里 import 教材数据
// 就会把未来所有年级的内容拖进首屏 chunk。参照 starlightSeries.ts 的写法：
// 这里只放 id / 显示名 / 顺序，数据一律由各年级自己的门面按需加载。

export type GradeId = 'pre' | 'g1' | 'g2' | 'g3' | 'g4' | 'g5' | 'g6'

export const GRADE_ORDER: GradeId[] = ['pre', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6']

/** 当前孩子所在年级。v11 起存在 profile.grade，改年级只动档案不动内容数据。 */
export const DEFAULT_GRADE: GradeId = 'g3'

export const GRADE_LABEL: Record<GradeId, string> = {
  pre: '学前预备',
  g1: '一年级',
  g2: '二年级',
  g3: '三年级上',
  g4: '四年级',
  g5: '五年级',
  g6: '六年级',
}

/** 档案里读到的年级值可能是老数据/手改数据，非法值一律回落到默认年级。 */
export function normalizeGrade(raw: unknown): GradeId {
  return typeof raw === 'string' && (GRADE_ORDER as string[]).includes(raw)
    ? (raw as GradeId)
    : DEFAULT_GRADE
}

/** 两个年级谁在前：用于「该年级能否看到某学科」的判断。 */
export function gradeAtLeast(actual: GradeId, from: GradeId): boolean {
  return GRADE_ORDER.indexOf(actual) >= GRADE_ORDER.indexOf(from)
}
