// 模块注册表：把五个「预习模块」（Starlight 主课 / Fly Guy / Rocket Girl / 语文 / 英语3A）
// 统一抽象为一个可枚举的注册表，供复习系统按模块筛选与导航。
//
// 数据加载策略：
//   - 单元类模块（starlight/chinese/eng3a）的元数据与取词同步可得；
//   - 故事类模块（flyguy/rocketgirl）词表体积大(合计 ~600KB 源码)，经 load() 动态
//     import() 按需加载，避免被打进首屏 chunk；注册表只保留主题与标签等轻量字段。
//   - 同步的 items/getWords 对故事类返回空壳,完整数据一律走 load()。

import { modules as starlightModules, getModule, STARLIGHT_THEME } from './starlight'
import { chineseUnits, CHINESE_THEME } from './chinese'
import { eng3aUnits, eng3aPlays, ENG3A_THEME, collectEngUnitWords, collectEngPlayWords } from './eng3a'
import { FG_THEME, RG_THEME } from './story-themes'
import type { Story } from './story-types'

export type ModuleId =
  | 'starlight'
  | 'starlight1'
  | 'flyguy'
  | 'rocketgirl'
  | 'chinese'
  | 'eng3a'
  | 'alphablocks'
  // 读词训练的两个子轨：练习型模块（无课程单元，仅 SRS/错题归属用）
  | 'decoding'
  | 'sightwords'
  // 单词守卫战：游戏化练习（错词进错题本，不进 SRS 复习队列）
  | 'wordguard'

export interface ReviewItem {
  /** 单元 slug（Starlight）或故事 slug（故事类） */
  id: string
  title: string
  titleZh: string
  emoji: string
}

export interface ReviewWord {
  en: string
  zh: string
  emoji?: string
}

/** 模块完整数据：复习项列表 + 取词函数 */
export interface ModuleData {
  items: ReviewItem[]
  getWords: (itemId: string) => ReviewWord[]
}

export interface ModuleMeta {
  id: ModuleId
  label: string
  labelZh: string
  color: string
  colorSoft: string
  /** unit = 按单元组织（Starlight）；story = 按故事组织（Fly Guy / Rocket Girl） */
  kind: 'unit' | 'story'
  /** 同步可得的复习项;故事类为空数组(数据在 load 后才有) */
  items: ReviewItem[]
  /** 同步取词;故事类未 load 时返回空 */
  getWords: (itemId: string) => ReviewWord[]
  /** 动态加载模块完整数据(故事类触发按需 chunk 下载) */
  load: () => Promise<ModuleData>
}

// ---- 公共模板 ----

/** 遍历单元课程并按 key 去重取词的公共模板(语文生字/英语单词共用) */
function collectUnitWords<L, W>(
  units: { slug: string; lessons: L[] }[],
  unitSlug: string,
  getLessonItems: (lesson: L) => W[] | undefined,
  wordKey: (w: W) => string,
  toReviewWord: (w: W) => ReviewWord,
): ReviewWord[] {
  const u = units.find((x) => x.slug === unitSlug)
  if (!u) return []
  const seen = new Set<string>()
  const out: ReviewWord[] = []
  for (const lesson of u.lessons) {
    for (const w of getLessonItems(lesson) ?? []) {
      const k = wordKey(w)
      if (seen.has(k)) continue
      seen.add(k)
      out.push(toReviewWord(w))
    }
  }
  return out
}

/** 故事类模块的轻量注册壳:词表大,数据一律经 load() 动态 import 按需加载 */
function makeStoryMeta(
  id: Extract<ModuleId, 'flyguy' | 'rocketgirl'>,
  label: string,
  labelZh: string,
  theme: { color: string; colorSoft: string },
  loadStories: () => Promise<Story[]>,
): ModuleMeta {
  return {
    id,
    label,
    labelZh,
    color: theme.color,
    colorSoft: theme.colorSoft,
    kind: 'story',
    items: [],
    getWords: () => [],
    load: async () => {
      const stories = await loadStories()
      return {
        items: stories.map((s) => ({
          id: s.slug,
          title: s.title,
          titleZh: '',
          emoji: s.emoji,
        })),
        getWords: (itemId) => {
          const st = stories.find((s) => s.slug === itemId)
          return st ? st.words.map((w) => ({ en: w.en, zh: w.zh, emoji: w.emoji })) : []
        },
      }
    },
  }
}

const starlightMeta: ModuleMeta = {
  id: 'starlight',
  label: 'Starlight',
  labelZh: '主课',
  color: STARLIGHT_THEME.color,
  colorSoft: STARLIGHT_THEME.colorSoft,
  kind: 'unit',
  items: starlightModules.map((m) => ({
    id: m.slug,
    title: m.title,
    titleZh: m.titleZh,
    emoji: m.emoji,
  })),
  getWords: (itemId) => {
    const mod = getModule(itemId)
    if (!mod) return []
    return mod.lessons.flatMap((l) => l.words).map((w) => ({ en: w.en, zh: w.zh, emoji: w.emoji }))
  },
  load: async () => ({ items: starlightMeta.items, getWords: starlightMeta.getWords }),
}

// Starlight 第一册（Book 1）：与预备级同构但独立成池 —— 两册的单词要能分开
// 复习、分模块统计进度，混在一个池子里就看不出孩子学到哪一册了。
//
// 词表体积大（9 单元 96 课 ≈ 350KB 源码），经 load() 动态 import 按需加载，
// 不进首屏 chunk（与 Fly Guy / Rocket Girl 同策略）。注册表只保留主题与标签等轻量字段。
const starlight1Meta: ModuleMeta = {
  id: 'starlight1',
  label: 'Starlight 1',
  labelZh: '主课一册',
  color: STARLIGHT_THEME.color,
  colorSoft: STARLIGHT_THEME.colorSoft,
  kind: 'unit',
  items: [],
  getWords: () => [],
  load: async () => {
    const { modules1 } = await import('./starlight1')
    const items = modules1.map((m) => ({
      id: m.slug,
      title: m.title,
      titleZh: m.titleZh,
      emoji: m.emoji,
    }))
    return {
      items,
      getWords: (itemId) => {
        const mod = modules1.find((m) => m.slug === itemId)
        if (!mod) return []
        return mod.lessons.flatMap((l) => l.words).map((w) => ({ en: w.en, zh: w.zh, emoji: w.emoji }))
      },
    }
  },
}

// 语文模块（三年级上册）：生字（汉字）作为 SRS 记忆卡，key = 汉字，zh = 拼音 · 组词，
// module='chinese'。进语文课（ChineseLesson）即播种到 SRS，统一走「智能复习」(/smart) 到期调度；
// 古诗/课文段落则在课程页内「自测练习」完成，不进 SRS。
const chineseMeta: ModuleMeta = {
  id: 'chinese',
  label: '语文',
  labelZh: '语文',
  color: CHINESE_THEME.color,
  colorSoft: CHINESE_THEME.colorSoft,
  kind: 'unit',
  items: chineseUnits.map((u) => ({
    id: u.slug,
    title: u.title,
    titleZh: u.titleZh,
    emoji: u.emoji,
  })),
  getWords: (unitSlug) =>
    collectUnitWords(
      chineseUnits,
      unitSlug,
      (l) => l.hanzi,
      (h) => h.char,
      (h) => ({ en: h.char, zh: `${h.pinyin} · ${h.group.join('、')}`, emoji: '🔤' }),
    ),
  load: async () => ({ items: chineseMeta.items, getWords: chineseMeta.getWords }),
}

// 三年级上册英语（外研版）：单词作为 SRS 记忆卡,key = 单词英文,zh = 中文释义,
// module='eng3a'。进英语课（Eng3aLesson）即播种到 SRS,统一走「智能复习」(/smart) 到期调度。
// 取词覆盖三处：单元重点词 + 补充词（moreWords，教材词汇表余下的功能词）+ 附录剧本重点词，
// 保证「教材里出现过的英语词」都能被复习系统调度到。
const eng3aMeta: ModuleMeta = {
  id: 'eng3a',
  label: '英语',
  labelZh: '英语',
  color: ENG3A_THEME.color,
  colorSoft: ENG3A_THEME.colorSoft,
  kind: 'unit',
  items: [
    ...eng3aUnits.map((u) => ({
      id: u.slug,
      title: u.title,
      titleZh: u.titleZh,
      emoji: u.emoji,
    })),
    ...eng3aPlays.map((p) => ({
      id: p.slug,
      title: p.title,
      titleZh: p.titleZh,
      emoji: p.emoji,
    })),
  ],
  getWords: (itemId) => {
    const words = itemId.startsWith('play-')
      ? collectEngPlayWords(itemId)
      : collectEngUnitWords(itemId)
    return words.map((w) => ({ en: w.en, zh: w.zh, emoji: w.emoji ?? '🔤' }))
  },
  load: async () => ({ items: eng3aMeta.items, getWords: eng3aMeta.getWords }),
}

// ---- 故事类模块:轻量壳 + 动态加载数据 ----

const flyGuyMeta: ModuleMeta = makeStoryMeta(
  'flyguy',
  'Fly Guy',
  '苍蝇小子',
  FG_THEME,
  async () => (await import('./flyguy')).flyGuyStories,
)

const rocketGirlMeta: ModuleMeta = makeStoryMeta(
  'rocketgirl',
  'Rocket Girl',
  '火箭女孩',
  RG_THEME,
  async () => (await import('./rocketgirl')).rocketGirlStories,
)

export const MODULES: Record<ModuleId, ModuleMeta> = {
  starlight: starlightMeta,
  starlight1: starlight1Meta,
  flyguy: flyGuyMeta,
  rocketgirl: rocketGirlMeta,
  chinese: chineseMeta,
  eng3a: eng3aMeta,
  // 字母积木：练习型模块（无课程单元，仅 SRS/错题回灌用）
  alphablocks: {
    id: 'alphablocks',
    label: 'Alphablocks',
    labelZh: '字母积木',
    color: '#ea580c',
    colorSoft: '#ffedd5',
    kind: 'unit',
    items: [],
    getWords: () => [],
    load: async () => ({ items: [], getWords: () => [] }),
  },
  // 读词训练：与 alphablocks 同构的练习型壳。
  // ⚠️ 不进 MODULE_LIST —— 那会让智能复习/错题本的筛选 chips 多出两项，
  //    而这两个模块的词只在读词训练页内自循环，不需要跨模块复习筛选。
  decoding: {
    id: 'decoding',
    label: 'Decoding',
    labelZh: '读词·拼一拼',
    color: '#0d9488',
    colorSoft: '#ccfbf1',
    kind: 'unit',
    items: [],
    getWords: () => [],
    load: async () => ({ items: [], getWords: () => [] }),
  },
  sightwords: {
    id: 'sightwords',
    label: 'Sight words',
    labelZh: '读词·快速认',
    color: '#0891b2',
    colorSoft: '#cffafe',
    kind: 'unit',
    items: [],
    getWords: () => [],
    load: async () => ({ items: [], getWords: () => [] }),
  },
  // 单词守卫战：与 alphablocks 同构的练习型壳。
  // ⚠️ 不进 MODULE_LIST —— 错词只在错题本出现，不进 SRS 复习队列，
  //    智能复习的筛选 chips 不应多出这一项。
  wordguard: {
    id: 'wordguard',
    label: 'Word Guard',
    labelZh: '单词守卫战',
    color: '#16a34a',
    colorSoft: '#dcfce7',
    kind: 'unit',
    items: [],
    getWords: () => [],
    load: async () => ({ items: [], getWords: () => [] }),
  },
}

export const MODULE_LIST: ModuleMeta[] = [
  starlightMeta,
  starlight1Meta,
  flyGuyMeta,
  rocketGirlMeta,
  chineseMeta,
  eng3aMeta,
]

export function getModuleMeta(id: string | undefined): ModuleMeta | undefined {
  if (!id) return undefined
  return MODULES[id as ModuleId]
}

/** 取某模块的 {color, colorSoft}，供 moduleThemeVars 展开为全套主题令牌 */
export function moduleThemeOf(id: string | undefined): { color: string; colorSoft: string } {
  const meta = getModuleMeta(id)
  if (meta) return { color: meta.color, colorSoft: meta.colorSoft }
  return { color: STARLIGHT_THEME.color, colorSoft: STARLIGHT_THEME.colorSoft }
}
