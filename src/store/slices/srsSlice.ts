// SRS 智能复习 slice：卡片播种、复习调度、到期队列。
import type { StateCreator } from 'zustand'
import type { SrsCard } from '@/data/srs'
import { createNewCard, scheduleNext, isDue, dueOf, sortDueCards, dayStamp } from '@/data/srs'
import type { ModuleId } from '@/data/modules'
import type { CourseStore } from '../useCourseStore'
import type { SentenceFrame } from '@/data/sentenceFrame'
import { frameCardKey } from '@/data/sentenceFrame'
import { touchActivity } from '@/data/activityLog'

export interface SrsSlice {
  srsCards: Record<string, SrsCard>
  seedCard: (en: string, module: ModuleId) => void
  seedCards: (ens: string[], module: ModuleId) => void
  seedSentenceFrames: (frames: SentenceFrame[], module: ModuleId) => void
  recordReview: (en: string, correct: boolean, module?: ModuleId) => void
  getDueCards: (limit?: number, module?: ModuleId) => SrsCard[]
  getTodayDueCount: (module?: ModuleId) => number
  getTomorrowDueCount: () => number
}

export const createSrsSlice: StateCreator<CourseStore, [], [], SrsSlice> = (set, get) => ({
  srsCards: {},

  seedCard: (en, module) =>
    set((s) => {
      const existing = s.srsCards[en]
      if (existing) {
        if (existing.modules.includes(module)) return s
        return {
          srsCards: {
            ...s.srsCards,
            [en]: { ...existing, modules: [...existing.modules, module] },
          },
        }
      }
      return { srsCards: { ...s.srsCards, [en]: createNewCard(en, module) } }
    }),

  seedCards: (ens, module) =>
    set((s) => {
      const today = dayStamp()
      let changed = false
      const next = { ...s.srsCards }
      for (const en of ens) {
        const existing = next[en]
        if (existing) {
          if (!existing.modules.includes(module)) {
            next[en] = { ...existing, modules: [...existing.modules, module] }
            changed = true
          }
        } else {
          next[en] = createNewCard(en, module, today)
          changed = true
        }
      }
      return changed ? { srsCards: next } : s
    }),

  seedSentenceFrames: (frames, module) =>
    set((s) => {
      let changed = false
      const next = { ...s.srsCards }
      for (const f of frames) {
        const en = frameCardKey(f)
        const existing = next[en]
        if (existing) {
          if (!existing.modules.includes(module)) {
            next[en] = { ...existing, modules: [...existing.modules, module] }
            changed = true
          }
        } else {
          next[en] = { ...createNewCard(en, module), kind: 'sentence', frame: f }
          changed = true
        }
      }
      return changed ? { srsCards: next } : s
    }),

  recordReview: (en, correct, module) =>
    set((s) => {
      const today = dayStamp()
      const existing = s.srsCards[en] ?? createNewCard(en, module ?? 'starlight', today)
      const next = scheduleNext(existing, correct, today)
      const modules = [...(existing.modules ?? [])]
      if (module && !modules.includes(module)) modules.push(module)
      const updatedCard: SrsCard = { ...existing, ...next, en, modules }
      return {
        srsCards: { ...s.srsCards, [en]: updatedCard },
        activityLog: touchActivity(s.activityLog, 'review', undefined, today),
      }
    }),

  getDueCards: (limit, module) => {
    const today = dayStamp()
    let all = Object.values(get().srsCards).filter((c) => isDue(c, today))
    if (module) all = all.filter((c) => c.modules.includes(module))
    const sorted = sortDueCards(all, today)
    return typeof limit === 'number' ? sorted.slice(0, limit) : sorted
  },

  getTodayDueCount: (module) => {
    const today = dayStamp()
    let all = Object.values(get().srsCards)
    if (module) all = all.filter((c) => c.modules.includes(module))
    return all.filter((c) => isDue(c, today)).length
  },

  getTomorrowDueCount: () => {
    const tomorrow = dayStamp() + 1
    return Object.values(get().srsCards).filter((c) => dueOf(c) === tomorrow).length
  },
})
