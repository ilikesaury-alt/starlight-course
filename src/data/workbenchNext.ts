// 工作台「继续学」数据门面。
//
// ⚠️ 本文件只在首页入口按需 import 课程数据；学科注册表 subjects.ts 保持零数据依赖。
// 取的是「该学科/册次的第一节未完成课」，与 TodayTasks 的新课口径一致：
// 稳定顺序、不做智能推荐 —— 孩子需要可预期的「下一课」。

import type { StarlightLevel } from './starlightSeries'

export interface NextLesson {
  label: string
  path: string
}

export async function nextLessonOfStarlight(
  level: StarlightLevel,
  lessonCompleted: Record<string, number[]>,
): Promise<NextLesson | undefined> {
  if (level === 'starlight1') {
    // 第一册数据体积大，动态 import，不进首屏 chunk（与 TodayTasks 同策略）
    const { modulesOfLevel } = await import('./starlightSeriesData')
    const found = modulesOfLevel('starlight1')
      .flatMap((m) => m.lessons.map((l) => ({ m, l })))
      .find(({ m, l }) => !(lessonCompleted[m.slug] ?? []).includes(l.id))
    return found
      ? { label: `Lesson ${found.l.id} · ${found.l.title}`, path: `/preview/${found.m.slug}/${found.l.id}` }
      : undefined
  }
  const { modules } = await import('./starlight')
  const found = modules
    .flatMap((m) => m.lessons.map((l) => ({ m, l })))
    .find(({ m, l }) => !(lessonCompleted[m.slug] ?? []).includes(l.id))
  return found
    ? { label: `Lesson ${found.l.id} · ${found.l.title}`, path: `/preview/${found.m.slug}/${found.l.id}` }
    : undefined
}

export async function nextLessonOfChinese(completed: string[]): Promise<NextLesson | undefined> {
  const { chineseUnits } = await import('./chinese')
  const found = chineseUnits
    .flatMap((u) => u.lessons.map((l) => ({ u, l })))
    .find(({ l }) => !completed.includes(l.slug))
  return found
    ? { label: `${found.u.title} · ${found.l.title}`, path: `/chinese/${found.u.slug}/${found.l.slug}` }
    : undefined
}

export async function nextLessonOfEng3a(completed: string[]): Promise<NextLesson | undefined> {
  const { eng3aUnits } = await import('./eng3a')
  const found = eng3aUnits
    .flatMap((u) => u.lessons.map((l) => ({ u, l })))
    .find(({ l }) => !completed.includes(l.slug))
  return found
    ? { label: `${found.u.title} · 第 ${found.l.id} 课 ${found.l.title}`, path: `/eng3a/${found.u.slug}/${found.l.slug}` }
    : undefined
}
