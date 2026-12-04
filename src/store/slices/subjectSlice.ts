// 学科进度 slice：三年级语文 / 三年级英语（外研版）—— 打卡、自测成绩、课级完成。
// 与英语 SRS 解耦，只做打卡/成绩记录；「标记完成」额外刷今日戳（今日清单第 2 项）。
import { touchActivity } from '@/data/activityLog'
import { dayStamp } from './shared'
import type { SliceCreator } from './shared'

type Score = { score: number; total: number; date: number }

export interface SubjectSlice {
  reciteCheckins: Record<string, number[]>
  chineseQuiz: Record<string, Score>
  eng3aRecite: Record<string, number[]>
  eng3aQuiz: Record<string, Score>
  completedChinese: string[]
  completedEng3a: string[]
  markRecite: (slug: string) => void
  markChineseQuiz: (slug: string, score: number, total: number) => void
  markEng3aRecite: (slug: string) => void
  markEng3aQuiz: (slug: string, score: number, total: number) => void
  markChineseDone: (slug: string) => void
  markEng3aDone: (slug: string) => void
}

export const createSubjectSlice: SliceCreator<SubjectSlice> = (set) => ({
  reciteCheckins: {},
  chineseQuiz: {},
  eng3aRecite: {},
  eng3aQuiz: {},
  completedChinese: [],
  completedEng3a: [],

  markRecite: (slug) =>
    set((s) => {
      const today = dayStamp()
      const prev = s.reciteCheckins[slug] ?? []
      if (prev.includes(today)) return s
      return { reciteCheckins: { ...s.reciteCheckins, [slug]: [...prev, today] } }
    }),

  markChineseQuiz: (slug, score, total) =>
    set((s) => ({
      chineseQuiz: { ...s.chineseQuiz, [slug]: { score, total, date: dayStamp() } },
    })),

  markEng3aRecite: (slug) =>
    set((s) => {
      const today = dayStamp()
      const prev = s.eng3aRecite[slug] ?? []
      if (prev.includes(today)) return s
      return { eng3aRecite: { ...s.eng3aRecite, [slug]: [...prev, today] } }
    }),

  markEng3aQuiz: (slug, score, total) =>
    set((s) => ({
      eng3aQuiz: { ...s.eng3aQuiz, [slug]: { score, total, date: dayStamp() } },
    })),

  // ⚠️ 不能「已包含就 return s」：今天重做一节昨天学过的课，
  // 累积集合没变，但「今天完成了一节课」这个事实变了。
  markChineseDone: (slug) =>
    set((s) => ({
      completedChinese: s.completedChinese.includes(slug)
        ? s.completedChinese
        : [...s.completedChinese, slug],
      lessonDoneOn: dayStamp(),
      activityLog: touchActivity(s.activityLog, 'lesson', `chinese:${slug}`),
    })),

  markEng3aDone: (slug) =>
    set((s) => ({
      completedEng3a: s.completedEng3a.includes(slug)
        ? s.completedEng3a
        : [...s.completedEng3a, slug],
      lessonDoneOn: dayStamp(),
      activityLog: touchActivity(s.activityLog, 'lesson', `eng3a:${slug}`),
    })),
})
