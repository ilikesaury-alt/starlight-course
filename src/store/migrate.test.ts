// @vitest-environment jsdom
// migrate 幂等回归：此前同版本备份恢复会重算 completedStories，
// 把故事通关清空、第一册单元误挪进 stories；连续恢复两次结果还不同。
// 钉死「字段已存在 → 原样保留」与「旧数据（无字段）→ 仍能正确二分」。

import { describe, it, expect, beforeEach } from 'vitest'
import { useCourseStore } from './useCourseStore'

const migrate = () => useCourseStore.persist.getOptions().migrate!

beforeEach(() => {
  localStorage.clear()
  useCourseStore.getState().resetAll()
})

describe('migrate · completedStories 幂等', () => {
  it('v11 同版本：completedStories 与 completedPreviews 原样保留（含第一册单元 slug）', () => {
    const input = {
      completedPreviews: ['hello', 'lola-the-doctor'], // 预备级单元 + 第一册单元
      completedStories: ['fg-01', 'rg-arc-1'],
      lessonCompleted: {},
      wrongWords: [],
    }
    const out = migrate()(input, 11) as Record<string, unknown>
    expect(out.completedStories).toEqual(['fg-01', 'rg-arc-1'])
    expect(out.completedPreviews).toEqual(['hello', 'lola-the-doctor'])
  })

  it('旧数据（无 completedStories）：仍能按预备级单元二分', () => {
    const input = {
      completedPreviews: ['hello', 'fg-01'], // 预备级单元 + 故事 slug
      lessonCompleted: {},
      wrongWords: [],
    }
    const out = migrate()(input, 5) as Record<string, unknown>
    expect(out.completedPreviews).toEqual(['hello'])
    expect(out.completedStories).toEqual(['fg-01'])
  })

  it('幂等：连续跑两次结果相同', () => {
    const input = {
      completedPreviews: ['hello', 'lola-the-doctor'],
      completedStories: ['fg-01'],
      lessonCompleted: {},
      wrongWords: [],
    }
    const once = migrate()(input, 11) as Record<string, unknown>
    const twice = migrate()(once, 11) as Record<string, unknown>
    expect(twice.completedStories).toEqual(once.completedStories)
    expect(twice.completedPreviews).toEqual(once.completedPreviews)
  })
})
