// 按日活动日志（v11）—— 家长周报的唯一数据源。
//
// 口径：
//   · key = dayStamp()（本地日历日的天戳，与 SRS / 每日节律同源）
//   · 只按天聚合，不记每秒事件：一年约 365 条小对象，体量可忽略
//   · 不做连击 / 热力图（产品已否决），只给家长端派生周报
//   · 同一天同一课重复学：lessons 去重；复习次数如实累加

import { dayStamp } from './srs'

export type ActivityKind = 'review' | 'lesson' | 'reading' | 'practice'

export interface DayActivity {
  /** 当天复习了几张卡（按次，不去重） */
  reviews: number
  /** 当天学过的课 key，如 'starlight:hello-3' */
  lessons: string[]
  /** 当天读过的篇目 key */
  readings: string[]
  /** 练习完成次数：dictation / alphablocks / readwords / math */
  practice: Record<string, number>
  /** 当天获得星星数 */
  stars: number
}

export type ActivityLog = Record<number, DayActivity>

export function emptyDay(): DayActivity {
  return { reviews: 0, lessons: [], readings: [], practice: {}, stars: 0 }
}

/** 水合兜底：逐日校验形状，任一坏值都整块回退为空（不把脏数据带进周报）。 */
export function normalizeActivityLog(raw: unknown): ActivityLog {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out: ActivityLog = {}
  for (const [key, value] of Object.entries(raw)) {
    const day = Number(key)
    if (!Number.isFinite(day) || !value || typeof value !== 'object' || Array.isArray(value)) return {}
    const a = value as Partial<DayActivity>
    if (
      typeof a.reviews !== 'number' ||
      !Array.isArray(a.lessons) ||
      !Array.isArray(a.readings) ||
      !a.practice || typeof a.practice !== 'object' || Array.isArray(a.practice) ||
      typeof a.stars !== 'number'
    ) return {}
    out[day] = a as DayActivity
  }
  return out
}

/** 写入一次活动；纯函数，返回新 log（store 内调用，组件零直写）。 */
export function touchActivity(
  log: ActivityLog,
  kind: ActivityKind,
  key?: string,
  today: number = dayStamp(),
): ActivityLog {
  const cur = log[today] ?? emptyDay()
  const next: DayActivity = {
    reviews: cur.reviews,
    lessons: [...cur.lessons],
    readings: [...cur.readings],
    practice: { ...cur.practice },
    stars: cur.stars,
  }
  switch (kind) {
    case 'review':
      next.reviews += 1
      break
    case 'lesson':
      if (key && !next.lessons.includes(key)) next.lessons.push(key)
      break
    case 'reading':
      if (key && !next.readings.includes(key)) next.readings.push(key)
      break
    case 'practice':
      if (key) next.practice[key] = (next.practice[key] ?? 0) + 1
      break
  }
  return { ...log, [today]: next }
}

/** 星星单独累计：星星奖励不走 touchActivity 的课/读/练分类。 */
export function addStarsToActivity(log: ActivityLog, n: number, today: number = dayStamp()): ActivityLog {
  const cur = log[today] ?? emptyDay()
  return { ...log, [today]: { ...cur, stars: cur.stars + Math.max(0, n) } }
}

/** 从最近一天往前找 n 个课 key，供「继续上次」用；没有记录返回空数组。 */
export function recentLessonKeys(log: ActivityLog, today: number = dayStamp(), limit = 5): string[] {
  const out: string[] = []
  const days = Object.keys(log)
    .map(Number)
    .filter((d) => Number.isFinite(d) && d <= today)
    .sort((a, b) => b - a)
  for (const d of days) {
    const lessons = log[d]?.lessons ?? []
    for (let i = lessons.length - 1; i >= 0; i--) {
      if (!out.includes(lessons[i])) out.push(lessons[i])
      if (out.length >= limit) return out
    }
  }
  return out
}

/** 太久远的日志没有周报价值，按天裁剪；累计统计仍来自 store 的既有字段。 */
export function pruneActivity(log: ActivityLog, today: number = dayStamp(), keepDays = 400): ActivityLog {
  const cutoff = today - keepDays + 1
  const out: ActivityLog = {}
  for (const [k, v] of Object.entries(log)) {
    const d = Number(k)
    if (Number.isFinite(d) && d >= cutoff) out[d] = v
  }
  return out
}

/** 区间内「有学习活动」的天数（家长周报用；不是连击，不激励打卡）。 */
export function activeDaysBetween(log: ActivityLog, fromDay: number, toDay: number): number {
  let n = 0
  for (let d = fromDay; d <= toDay; d++) {
    const a = log[d]
    if (!a) continue
    if (a.reviews > 0 || a.lessons.length > 0 || a.readings.length > 0 || Object.keys(a.practice).length > 0) n++
  }
  return n
}
