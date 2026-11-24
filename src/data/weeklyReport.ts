// 家长周报（纯计算，只读 activityLog）。
//
// 口径：最近 7 个本地日历日（含今天）。不做连击、不做热力图、不预测趋势 ——
// 给家长的是「这一周做了什么」的事实清单，不是激励仪表盘。

import { dayStamp } from './srs'
import { activeDaysBetween, type ActivityLog } from './activityLog'

export interface WeeklyDay {
  day: number
  label: string
  reviews: number
  lessons: number
  readings: number
  practice: number
}

export interface WeeklyReport {
  fromDay: number
  toDay: number
  activeDays: number
  reviews: number
  lessons: string[]
  readings: string[]
  practice: Record<string, number>
  stars: number
  days: WeeklyDay[]
}

const SUBJECT_LABEL: Record<string, string> = {
  starlight: '主课',
  chinese: '语文',
  eng3a: '英语',
  reading: '阅读',
}

export function prettyActivityKey(key: string): string {
  const idx = key.indexOf(':')
  if (idx < 0) return key
  const subject = key.slice(0, idx)
  return `${SUBJECT_LABEL[subject] ?? subject} · ${key.slice(idx + 1)}`
}

/** dayStamp 是 UTC 天戳；按 UTC 取年月日才还原回本地日历日。 */
export function dayLabel(day: number): string {
  const d = new Date(day * 86400000)
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`
}

export function weeklyReportOf(log: ActivityLog, today: number = dayStamp()): WeeklyReport {
  const fromDay = today - 6
  const report: WeeklyReport = {
    fromDay,
    toDay: today,
    activeDays: activeDaysBetween(log, fromDay, today),
    reviews: 0,
    lessons: [],
    readings: [],
    practice: {},
    stars: 0,
    days: [],
  }
  for (let day = fromDay; day <= today; day++) {
    const a = log[day]
    const row: WeeklyDay = {
      day,
      label: dayLabel(day),
      reviews: a?.reviews ?? 0,
      lessons: a?.lessons.length ?? 0,
      readings: a?.readings.length ?? 0,
      practice: a ? Object.values(a.practice).reduce((n, v) => n + v, 0) : 0,
    }
    report.days.push(row)
    report.reviews += row.reviews
    report.stars += a?.stars ?? 0
    for (const key of a?.lessons ?? []) if (!report.lessons.includes(key)) report.lessons.push(key)
    for (const key of a?.readings ?? []) if (!report.readings.includes(key)) report.readings.push(key)
    for (const [k, v] of Object.entries(a?.practice ?? {})) {
      report.practice[k] = (report.practice[k] ?? 0) + v
    }
  }
  return report
}
