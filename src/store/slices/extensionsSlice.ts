// E 课堂拓展词 slice：按课录入/自动填充，自动播种进复习池（extension 来源）。
import type { StateCreator } from 'zustand'
import type { ModuleId } from '@/data/modules'
import type { Word } from '@/data/starlight'
import { EXT_LIMIT, type ExtWord } from '@/data/extensionTopics'
import { createNewCard } from '@/data/srs'
import type { CourseStore } from '../useCourseStore'
import { dayStamp, moduleOfLessonKey } from './shared'

export interface ExtensionsSlice {
  starlightExtensions: Record<string, ExtWord[]>
  extensionRound: Record<string, number>
  addExtensionWord: (lessonKey: string, w: Word) => boolean
  removeExtensionWord: (lessonKey: string, en: string) => void
  fillExtensionWords: (lessonKey: string, candidates: Word[], round: number) => number
}

export const createExtensionsSlice: StateCreator<CourseStore, [], [], ExtensionsSlice> = (set) => ({
  starlightExtensions: {},
  extensionRound: {},

  addExtensionWord: (lessonKey, w) => {
    const en = (w.en ?? '').trim()
    if (!en) return false
    let ok = false
    set((s) => {
      const list = s.starlightExtensions[lessonKey] ?? []
      if (list.length >= EXT_LIMIT) return s
      const dup = list.some((x) => x.en.toLowerCase() === en.toLowerCase())
      if (dup) return s
      const word: ExtWord = { en, zh: w.zh ?? '', emoji: w.emoji || '📝', ipa: w.ipa }
      ok = true
      const existing = s.srsCards[en]
      const srsCards = existing
        ? { ...s.srsCards }
        : {
            ...s.srsCards,
            [en]: createNewCard(en, moduleOfLessonKey(lessonKey), dayStamp(), 'extension'),
          }
      return {
        starlightExtensions: { ...s.starlightExtensions, [lessonKey]: [...list, word] },
        srsCards,
      }
    })
    return ok
  },

  removeExtensionWord: (lessonKey, en) =>
    set((s) => {
      const list = s.starlightExtensions[lessonKey]
      if (!list) return s
      const nextList = list.filter((x) => x.en !== en)
      const starlightExtensions = { ...s.starlightExtensions }
      if (nextList.length === 0) delete starlightExtensions[lessonKey]
      else starlightExtensions[lessonKey] = nextList
      const card = s.srsCards[en]
      const srsCards = card && card.source === 'extension'
        ? Object.fromEntries(Object.entries(s.srsCards).filter(([k]) => k !== en))
        : s.srsCards
      return { starlightExtensions, srsCards }
    }),

  fillExtensionWords: (lessonKey, candidates, round) => {
    let added = 0
    set((s) => {
      const list = s.starlightExtensions[lessonKey] ?? []
      const kept = list.filter((x) => !x.auto)
      const dropped = list.filter((x) => x.auto)
      let srsCards = s.srsCards
      const touch = () => {
        if (srsCards === s.srsCards) srsCards = { ...s.srsCards }
        return srsCards
      }
      for (const d of dropped) {
        const card = srsCards[d.en]
        if (card && card.source === 'extension') delete touch()[d.en]
      }
      const have = new Set(kept.map((x) => x.en.toLowerCase()))
      const picked: ExtWord[] = []
      for (const c of candidates) {
        if (kept.length + picked.length >= EXT_LIMIT) break
        const en = (c.en ?? '').trim()
        if (!en) continue
        const base = en.toLowerCase()
        if (have.has(base)) continue
        have.add(base)
        picked.push({ ...c, en, zh: c.zh ?? '', emoji: c.emoji || '📝', ipa: c.ipa, auto: true })
        if (!srsCards[en]) {
          touch()[en] = createNewCard(en, moduleOfLessonKey(lessonKey), dayStamp(), 'extension')
        }
      }
      added = picked.length
      const nextList = [...kept, ...picked]
      const starlightExtensions = { ...s.starlightExtensions }
      if (nextList.length === 0) delete starlightExtensions[lessonKey]
      else starlightExtensions[lessonKey] = nextList
      return {
        starlightExtensions,
        srsCards,
        extensionRound: { ...s.extensionRound, [lessonKey]: round },
      }
    })
    return added
  },
})
