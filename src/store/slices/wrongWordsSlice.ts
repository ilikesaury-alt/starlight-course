// 错词本 slice。
import type { ModuleId } from '@/data/modules'
import type { WrongWord } from '../useCourseStore'
import type { SliceCreator } from './shared'

export interface WrongWordsSlice {
  wrongWords: WrongWord[]
  addWrongWord: (w: WrongWord) => void
  removeWrongWord: (en: string, module?: ModuleId) => void
  clearWrongWords: () => void
  getWrongWords: (module?: ModuleId) => WrongWord[]
}

export const createWrongWordsSlice: SliceCreator<WrongWordsSlice> = (set, get) => ({
  wrongWords: [],
  addWrongWord: (w) =>
    set((s) =>
      s.wrongWords.some((x) => x.en === w.en && x.module === w.module)
        ? s
        : { wrongWords: [...s.wrongWords, w] }
    ),
  removeWrongWord: (en, module) =>
    set((s) => ({
      wrongWords: s.wrongWords.filter(
        (w) => !(w.en === en && (module === undefined || w.module === module))
      ),
    })),
  clearWrongWords: () => set({ wrongWords: [] }),
  getWrongWords: (module) => {
    const all = get().wrongWords
    return module ? all.filter((w) => w.module === module) : all
  },
})
