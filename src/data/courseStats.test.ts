// @vitest-environment node
// 钉死首页规模常量与真实数据一致：教材数据增删改后必须同步 courseStats.ts，
// 否则首页显示过期数字（这正是把数据 import 从首屏剥离后唯一的维护风险）。

import { describe, it, expect } from 'vitest'
import { COURSE_STATS } from './courseStats'
import { totalEngLessons, eng3aWordCount, eng3aUnits } from './eng3a'
import { chineseUnits } from './chinese'
import { bookWallStats } from './bookWall'

describe('首页规模常量与数据同源', () => {
  it('英语：单元数 / 关卡数 / 词数', () => {
    expect(COURSE_STATS.eng3aUnits).toBe(eng3aUnits.length)
    expect(COURSE_STATS.eng3aLessons).toBe(totalEngLessons)
    expect(COURSE_STATS.eng3aWords).toBe(eng3aWordCount)
  })

  it('语文：总课时数', () => {
    expect(COURSE_STATS.chineseLessons).toBe(
      chineseUnits.reduce((n, u) => n + u.lessons.length, 0),
    )
  })

  it('书馆：总数 / 可读数', () => {
    expect(COURSE_STATS.bookWallTotal).toBe(bookWallStats.total)
    expect(COURSE_STATS.bookWallAvailable).toBe(bookWallStats.available)
  })
})
