// 工作台「继续学」数据门面。
//
// ⚠️ 预备级 / 语文 / 英语 3A 只读轻量索引 lessonIndex.ts（生成文件，21KB），
// 不再 await import 整套教材（三套合计 235KB）——首页只为显示三个「继续学」标签，
// 没必要把单词、句子、题目都下载下来。索引与教材的一致性由 lessonIndex.test.ts 守护。
//
// 第一册例外：它的课目录来自 431KB 的 starlightSeriesData，并入索引会把首页
// 首屏撑大；维持动态 import，只在实际选中第一册时才下载。

import type { StarlightLevel } from './starlightSeries'
import { STARLIGHT_LESSONS, CHINESE_LESSONS, ENG3A_LESSONS } from './lessonIndex'

export interface NextLesson {
  label: string
  path: string
}

export async function nextLessonOfStarlight(
  level: StarlightLevel,
  lessonCompleted: Record<string, number[]>,
): Promise<NextLesson | undefined> {
  if (level === 'starlight1') {
    const { modulesOfLevel } = await import('./starlightSeriesData')
    const found = modulesOfLevel('starlight1')
      .flatMap((m) => m.lessons.map((l) => ({ m, l })))
      .find(({ m, l }) => !(lessonCompleted[m.slug] ?? []).includes(l.id))
    return found
      ? { label: `Lesson ${found.l.id} · ${found.l.title}`, path: `/preview/${found.m.slug}/${found.l.id}` }
      : undefined
  }
  const found = STARLIGHT_LESSONS.find(
    (r) => !(lessonCompleted[r.unitSlug] ?? []).includes(r.lessonId),
  )
  return found ? { label: found.label, path: found.path } : undefined
}

export async function nextLessonOfChinese(completed: string[]): Promise<NextLesson | undefined> {
  const found = CHINESE_LESSONS.find((r) => !completed.includes(r.lessonSlug!))
  return found ? { label: found.label, path: found.path } : undefined
}

export async function nextLessonOfEng3a(completed: string[]): Promise<NextLesson | undefined> {
  const found = ENG3A_LESSONS.find((r) => !completed.includes(r.lessonSlug!))
  return found ? { label: found.label, path: found.path } : undefined
}
