import { useEffect, useState } from 'react'
import { useCourseStore } from '@/store/useCourseStore'
import type { StarlightLevel } from '@/data/starlightSeries'
import {
  type NextLesson,
  nextLessonOfStarlight,
  nextLessonOfChinese,
  nextLessonOfEng3a,
} from '@/data/workbenchNext'

export type NextLessonKind = StarlightLevel | 'chinese' | 'eng3a'

/** 首页卡片上的「继续学 · 第 N 课」：异步取数，加载中退回旧文案，不阻塞首屏。 */
export function useNextLesson(kind: NextLessonKind): NextLesson | undefined {
  const lessonCompleted = useCourseStore((s) => s.lessonCompleted)
  const completedChinese = useCourseStore((s) => s.completedChinese)
  const completedEng3a = useCourseStore((s) => s.completedEng3a)
  const [next, setNext] = useState<NextLesson | undefined>(undefined)

  useEffect(() => {
    let alive = true
    const task =
      kind === 'chinese'
        ? nextLessonOfChinese(completedChinese)
        : kind === 'eng3a'
          ? nextLessonOfEng3a(completedEng3a)
          : nextLessonOfStarlight(kind, lessonCompleted)
    void task.then((r) => {
      if (alive) setNext(r)
    })
    return () => {
      alive = false
    }
  }, [kind, lessonCompleted, completedChinese, completedEng3a])

  return next
}
