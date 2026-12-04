// Starlight 主课进度 slice：单元/课级完成、故事通关、测验完成、每日节律。
// 跨域写（activityLog / lessonDoneOn）保持与主文件原实现逐字一致：同一个 set 内多字段。
import { touchActivity } from '@/data/activityLog'
import { dayStamp, lessonsOf } from './shared'
import type { SliceCreator } from './shared'

export interface ProgressSlice {
  completedPreviews: string[]
  completedQuizzes: string[]
  lessonCompleted: Record<string, number[]>
  completedStories: string[]
  lessonDoneOn: number
  readingDoneOn: number
  markPreviewDone: (slug: string, lessonIds?: number[]) => void
  markLessonDone: (unitId: string, lessonId: number, totalLessons?: number) => void
  markQuizDone: (slug: string) => void
  markStoryDone: (slug: string) => void
  markLessonToday: () => void
  markReadingToday: () => void
}

export const createProgressSlice: SliceCreator<ProgressSlice> = (set) => ({
  completedPreviews: [],
  completedQuizzes: [],
  lessonCompleted: {},
  completedStories: [],
  lessonDoneOn: 0,
  readingDoneOn: 0,

  markPreviewDone: (slug, lessonIds) =>
    set((s) => {
      const lessons = lessonIds ?? lessonsOf(slug).map((l) => l.id)
      const completedPreviews = s.completedPreviews.includes(slug)
        ? s.completedPreviews
        : [...s.completedPreviews, slug]
      if (lessons.length === 0) return { completedPreviews }
      const prev = s.lessonCompleted[slug] ?? []
      const merged = [...prev]
      let changed = false
      for (const id of lessons) {
        if (!merged.includes(id)) {
          merged.push(id)
          changed = true
        }
      }
      const lessonDoneOn = dayStamp()
      const activityLog = touchActivity(s.activityLog, 'lesson', `starlight:${slug}`)
      return changed
        ? { completedPreviews, lessonCompleted: { ...s.lessonCompleted, [slug]: merged }, lessonDoneOn, activityLog }
        : { completedPreviews, lessonDoneOn, activityLog }
    }),

  markLessonDone: (unitId, lessonId, totalLessons) =>
    set((s) => {
      const today = dayStamp()
      const prev = s.lessonCompleted[unitId] ?? []
      const activityLog = touchActivity(s.activityLog, 'lesson', `starlight:${unitId}-${lessonId}`, today)
      if (prev.includes(lessonId)) return { lessonDoneOn: today, activityLog }
      const next = { ...s.lessonCompleted, [unitId]: [...prev, lessonId] }
      const total = totalLessons ?? lessonsOf(unitId).length
      const allDone = total > 0 && next[unitId].length >= total
      const completedPreviews =
        allDone && !s.completedPreviews.includes(unitId)
          ? [...s.completedPreviews, unitId]
          : s.completedPreviews
      return { lessonCompleted: next, completedPreviews, lessonDoneOn: today, activityLog }
    }),

  markQuizDone: (slug) =>
    set((s) =>
      s.completedQuizzes.includes(slug)
        ? s
        : { completedQuizzes: [...s.completedQuizzes, slug] }
    ),

  markStoryDone: (slug) =>
    set((s) =>
      s.completedStories.includes(slug)
        ? s
        : { completedStories: [...s.completedStories, slug] }
    ),

  markLessonToday: () =>
    set((s) => ({
      lessonDoneOn: dayStamp(),
      activityLog: touchActivity(s.activityLog, 'lesson', `lesson:${dayStamp()}`),
    })),
  markReadingToday: () =>
    set((s) => ({
      readingDoneOn: dayStamp(),
      activityLog: touchActivity(s.activityLog, 'reading', `reading:${dayStamp()}`),
    })),
})
