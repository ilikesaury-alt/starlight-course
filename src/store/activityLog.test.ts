// @vitest-environment jsdom
// v11 迁移：activityLog + profile.grade。
// ⚠️ 必须 jsdom：persist 需要 localStorage。

import { describe, it, expect, beforeEach } from 'vitest'
import { useCourseStore } from './useCourseStore'
import { dayStamp } from '../data/srs'

const KEY = 'starlight-course'
const baseState = {
  wrongWords: [],
  totalStars: 7,
  completedPreviews: [],
  completedQuizzes: [],
  lessonCompleted: {},
  completedStories: [],
  srsCards: {},
  starlightExtensions: {},
  extensionRound: {},
  reciteCheckins: {},
  chineseQuiz: {},
  eng3aRecite: {},
  eng3aQuiz: {},
  completedChinese: [],
  completedEng3a: [],
  lessonDoneOn: 0,
  readingDoneOn: 0,
}

beforeEach(() => {
  localStorage.clear()
  useCourseStore.getState().resetAll()
})

describe('v10 → v11 迁移', () => {
  it('老进度不丢，补出 activityLog 与默认年级', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        state: {
          ...baseState,
          totalStars: 128,
          profile: { id: 'main', name: '小明', avatar: '🐼', createdAt: 20000 },
        },
        version: 10,
      }),
    )
    await useCourseStore.persist.rehydrate()
    const s = useCourseStore.getState()
    expect(s.totalStars).toBe(128)
    expect(s.profile.name).toBe('小明')
    expect(s.profile.grade).toBe('g3')
    expect(s.activityLog).toEqual({})
  })

  it('v11 已有年级 / 日志时原样保留', async () => {
    const log = { [dayStamp()]: { reviews: 2, lessons: ['chinese:cn-1'], readings: [], practice: {}, stars: 0 } }
    localStorage.setItem(
      KEY,
      JSON.stringify({
        state: {
          ...baseState,
          profile: { id: 'main', name: '小红', avatar: '🐰', grade: 'g4', createdAt: 1 },
          activityLog: log,
        },
        version: 11,
      }),
    )
    await useCourseStore.persist.rehydrate()
    const s = useCourseStore.getState()
    expect(s.profile.grade).toBe('g4')
    expect(s.activityLog).toEqual(log)
  })

  it('同版本但 activityLog 字段残缺时兜底为空', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        state: { ...baseState, profile: { id: 'main', name: '', avatar: '🐣', grade: 'g3', createdAt: 1 }, activityLog: { bad: 1 } },
        version: 11,
      }),
    )
    await useCourseStore.persist.rehydrate()
    expect(useCourseStore.getState().activityLog).toEqual({})
  })
})

describe('活动埋点', () => {
  it('复习与完成课程写入当天日志，resetAll 清空', () => {
    const store = useCourseStore.getState()
    store.recordReview('apple', true, 'starlight')
    store.markLessonDone('hello', 3)
    const today = dayStamp()
    const day = useCourseStore.getState().activityLog[today]
    expect(day.reviews).toBe(1)
    expect(day.lessons).toContain('starlight:hello-3')

    useCourseStore.getState().resetAll()
    expect(useCourseStore.getState().activityLog).toEqual({})
  })
})
