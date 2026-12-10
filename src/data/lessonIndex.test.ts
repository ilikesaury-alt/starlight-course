// 轻量课目录与教材数据源的同步守卫。
// 索引由 scripts/gen-lesson-index.mjs 生成、被首屏 store 与 TodayTasks 使用；
// 教材增删改后若忘了重跑脚本，这里必须红灯（照 courseStats.test.ts 的模式）。

import { describe, expect, it } from 'vitest'
import { modules } from './starlight'
import { chineseUnits } from './chinese'
import { eng3aUnits } from './eng3a'
import {
  STARLIGHT_LESSON_IDS,
  STARLIGHT_LESSONS,
  CHINESE_LESSONS,
  ENG3A_LESSONS,
} from './lessonIndex'

describe('lessonIndex 与教材数据源一致', () => {
  it('预备级：单元 slug → 完整课号列表（迁移旧数据用）', () => {
    const expected = Object.fromEntries(modules.map((m) => [m.slug, m.lessons.map((l) => l.id)]))
    expect(STARLIGHT_LESSON_IDS).toEqual(expected)
  })

  it('预备级：下一课目录的 label / path 与原拼接口径一致', () => {
    const expected = modules.flatMap((m) =>
      m.lessons.map((l) => ({
        unitSlug: m.slug,
        lessonId: l.id,
        label: `Lesson ${l.id} · ${l.title}`,
        path: `/preview/${m.slug}/${l.id}`,
      })),
    )
    expect(STARLIGHT_LESSONS).toEqual(expected)
  })

  it('语文：下一课目录的 label / path 与原拼接口径一致', () => {
    const expected = chineseUnits.flatMap((u) =>
      u.lessons.map((l) => ({
        unitSlug: u.slug,
        lessonId: 0,
        lessonSlug: l.slug,
        label: `${u.title} · ${l.title}`,
        path: `/chinese/${u.slug}/${l.slug}`,
      })),
    )
    expect(CHINESE_LESSONS).toEqual(expected)
  })

  it('英语 3A：下一课目录的 label / path 与原拼接口径一致', () => {
    const expected = eng3aUnits.flatMap((u) =>
      u.lessons.map((l) => ({
        unitSlug: u.slug,
        lessonId: l.id,
        lessonSlug: l.slug,
        label: `${u.title} · 第 ${l.id} 课 ${l.title}`,
        path: `/eng3a/${u.slug}/${l.slug}`,
      })),
    )
    expect(ENG3A_LESSONS).toEqual(expected)
  })

  it('三套目录都有内容，且路径格式正确（防止生成脚本静默产出空索引）', () => {
    expect(STARLIGHT_LESSONS.length).toBeGreaterThan(0)
    expect(CHINESE_LESSONS.length).toBeGreaterThan(0)
    expect(ENG3A_LESSONS.length).toBeGreaterThan(0)
    for (const r of [...STARLIGHT_LESSONS, ...CHINESE_LESSONS, ...ENG3A_LESSONS]) {
      expect(r.label.length).toBeGreaterThan(0)
      expect(r.path.startsWith('/')).toBe(true)
    }
  })
})
