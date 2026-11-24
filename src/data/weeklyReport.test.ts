import { describe, it, expect } from 'vitest'
import { emptyDay, type ActivityLog } from './activityLog'
import { weeklyReportOf, prettyActivityKey, dayLabel } from './weeklyReport'

describe('家长周报', () => {
  it('只统计最近 7 天（含今天），按 key 去重', () => {
    const today = 10000
    const log: ActivityLog = {
      [today - 7]: { ...emptyDay(), reviews: 99 }, // 第 8 天，不计入
      [today - 1]: { ...emptyDay(), reviews: 2, lessons: ['chinese:cn-1'] },
      [today]: { ...emptyDay(), reviews: 3, lessons: ['chinese:cn-1', 'starlight:hello-3'], readings: ['reading:1-2'], stars: 5 },
    }
    const r = weeklyReportOf(log, today)
    expect(r.fromDay).toBe(today - 6)
    expect(r.days).toHaveLength(7)
    expect(r.activeDays).toBe(2)
    expect(r.reviews).toBe(5)
    expect(r.lessons).toEqual(['chinese:cn-1', 'starlight:hello-3'])
    expect(r.readings).toEqual(['reading:1-2'])
    expect(r.stars).toBe(5)
  })

  it('练习次数按类型累加，空日志不报错', () => {
    const today = 10000
    const log: ActivityLog = {
      [today]: { ...emptyDay(), practice: { math: 2, dictation: 1 } },
    }
    const r = weeklyReportOf(log, today)
    expect(r.practice).toEqual({ math: 2, dictation: 1 })
    expect(weeklyReportOf({}, today).activeDays).toBe(0)
  })

  it('key 与日期展示成人话', () => {
    expect(prettyActivityKey('starlight:hello-3')).toBe('主课 · hello-3')
    expect(prettyActivityKey('bare')).toBe('bare')
    expect(dayLabel(0)).toBe('1月1日')
  })
})
