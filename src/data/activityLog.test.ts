import { describe, it, expect } from 'vitest'
import {
  emptyDay,
  touchActivity,
  addStarsToActivity,
  recentLessonKeys,
  activeDaysBetween,
  pruneActivity,
} from './activityLog'

describe('活动日志纯函数', () => {
  it('复习按次累计，课 / 阅读按 key 去重', () => {
    let log = {}
    log = touchActivity(log, 'review', undefined, 100)
    log = touchActivity(log, 'review', undefined, 100)
    log = touchActivity(log, 'lesson', 'chinese:cn-1', 100)
    log = touchActivity(log, 'lesson', 'chinese:cn-1', 100)
    log = touchActivity(log, 'reading', 'reading:1-2', 100)
    log = touchActivity(log, 'reading', 'reading:1-2', 100)

    expect(log[100].reviews).toBe(2)
    expect(log[100].lessons).toEqual(['chinese:cn-1'])
    expect(log[100].readings).toEqual(['reading:1-2'])
  })

  it('练习按类型累计次数，星星单独累计', () => {
    let log = {}
    log = touchActivity(log, 'practice', 'math', 100)
    log = touchActivity(log, 'practice', 'math', 100)
    log = addStarsToActivity(log, 5, 100)
    expect(log[100].practice.math).toBe(2)
    expect(log[100].stars).toBe(5)
  })

  it('最近课程从今天往前回溯，且不重复', () => {
    const log = {
      98: { ...emptyDay(), lessons: ['a', 'b'] },
      100: { ...emptyDay(), lessons: ['c', 'a'] },
    }
    // 当天数组按发生顺序追加，最后一条才是最新学的
    expect(recentLessonKeys(log, 100, 5)).toEqual(['a', 'c', 'b'])
  })

  it('区间活跃天数与裁剪不影响累计语义', () => {
    const log = { 100: { ...emptyDay(), reviews: 3 }, 101: emptyDay(), 102: { ...emptyDay(), lessons: ['x'] } }
    expect(activeDaysBetween(log, 100, 102)).toBe(2)
    expect(Object.keys(pruneActivity(log, 102, 3))).toEqual(['100', '101', '102'])
    expect(Object.keys(pruneActivity(log, 200, 3))).toEqual([])
  })
})
