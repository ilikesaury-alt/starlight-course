// 首页入口：**主课优先**结构（2026-11-16 重设计）。
//
// 旧版问题（实测）：8 张卡片全是 474×177px 等高、2 列平铺 —— 语文/英语/主课/RG/
// FlyGuy/听写/积木/阅读 全部平级，视觉上分不出「主课」和「听写练习」，
// 而且首屏滚很久才看完。**信息没有层次 = 用户没有决策依据。**
//
// 新结构（三档）：
//   ① 主课区（大卡，2 列）：Starlight 主课 / 语文 / 英语 —— 真正要"学"的三门
//   ② 阅读区（中卡，恒定 2 卡）：阅读小故事 / 绘本桥梁书馆 —— 后者收录所有 IP 书单，
//      新增书单只加 bookWall.ts 数据，这里永不增卡（2026-11-17 聚合书墙）
//   ③ 练习区（紧凑条，横排）：听写 / 字母积木 / 字母表 —— 工具性质，不该占大块
//
// ⚠️ **所有 e2e class 锚点一个都不能改名**（tests/*.spec.ts 靠它们定位）：
//    .cn-home-entry .en3-home-entry .sl-home-entry .rd-home-entry .rd1-home-entry
//    .bw-home-entry .dt-home-entry .ab-home-entry
// 改动只调**结构与尺寸**，不动 class 名。旧的 `.home-entries` 保留为外层容器
// （e2e 与样式仍引用），内部改为分区。
//
// 阅读卡的数字一律静态取数据文件（bookWallStats 等），不再 import() 动态取数 ——
// 那会在 vitest 环境 teardown 后 resolve，偶发 EnvironmentTeardownError。

import { Link } from 'react-router-dom'
import {
  Sparkles, BookText, Languages, Library, BookOpen,
  PenLine, Blocks, ScanText, Calculator, ClipboardCheck,
  Type, ChartColumn, Shield,
} from 'lucide-react'
import { totalEngLessons, eng3aWordCount, eng3aUnits } from '@/data/eng3a'
import { chineseUnits } from '@/data/chinese'
import { bookWallStats } from '@/data/bookWall'
import { useCourseStore } from '@/store/useCourseStore'
import type { ModuleId } from '@/data/modules'
import StarlightLevelSwitch from './StarlightLevelSwitch'
import { useHomeLevel } from '@/hooks/useHomeLevel'
import { useNextLesson } from '@/hooks/useNextLesson'
import { STARLIGHT_LEVELS, levelOfUnitSlug, type StarlightLevel } from '@/data/starlightSeries'

export default function CourseEntries() {
  const completedPreviews = useCourseStore((s) => s.completedPreviews)
  const completedChinese = useCourseStore((s) => s.completedChinese)
  const completedEng3a = useCourseStore((s) => s.completedEng3a)
  const getTodayDueCount = useCourseStore((s) => s.getTodayDueCount)

  const [level, changeLevel] = useHomeLevel()
  const meta = STARLIGHT_LEVELS[level]
  const readingPath = level === 'starlight1' ? '/reading1' : '/reading'

  // 「继续学」精确到下一课。链接仍指目录页（e2e 钉死 href），文字给方向感。
  const slNext = useNextLesson(level)
  const cnNext = useNextLesson('chinese')
  const enNext = useNextLesson('eng3a')
  const continueLabel = (next?: { label: string }) =>
    next ? `继续学 · ${next.label} →` : '继续学 ›'

  const pct = (done: number, total?: number) =>
    total && total > 0 ? Math.round((done / total) * 100) : undefined

  const chineseLessonTotal = chineseUnits.reduce((n, u) => n + u.lessons.length, 0)
  const eng3aLessonTotal = eng3aUnits.reduce((n, u) => n + u.lessons.length, 0)

  // Starlight 是系列：两册共用一份 completedPreviews（按单元 slug 记），
  // 进度必须各算各的，否则学完第一册会把预备级的进度条顶上去。
  const doneByLevel = { starlight: 0, starlight1: 0 }
  for (const slug of completedPreviews) {
    const l = levelOfUnitSlug(slug)
    if (l) doneByLevel[l] += 1
  }
  const unitTotalOf = (l: StarlightLevel) => STARLIGHT_LEVELS[l].unitCount

  /** 进度环：主课卡上的核心视觉（比进度条更有"到达感"） */
  const Ring = ({ percent, tone }: { percent?: number; tone: string }) => {
    const p = percent ?? 0
    const r = 17
    const circ = 2 * Math.PI * r
    return (
      <span className="hall-ring" data-tone={tone} aria-hidden="true">
        <svg viewBox="0 0 40 40" width="40" height="40">
          <circle cx="20" cy="20" r={r} className="hall-ring-track" />
          <circle
            cx="20"
            cy="20"
            r={r}
            className="hall-ring-fill"
            strokeDasharray={`${(p / 100) * circ} ${circ}`}
            transform="rotate(-90 20 20)"
          />
        </svg>
        {/* 0% 不写数字：满屏「0%」像没数据的 demo，空环本身就表示「还没开始」 */}
        <span className="hall-ring-text">{p > 0 ? `${p}%` : ''}</span>
      </span>
    )
  }

  const badges: Partial<Record<ModuleId, { percent?: number; due: number }>> = {
    chinese: { percent: pct(completedChinese.length, chineseLessonTotal), due: getTodayDueCount('chinese') },
    eng3a: { percent: pct(completedEng3a.length, eng3aLessonTotal), due: getTodayDueCount('eng3a') },
    starlight: { percent: pct(doneByLevel.starlight, unitTotalOf('starlight')), due: getTodayDueCount('starlight') },
    starlight1: { percent: pct(doneByLevel.starlight1, unitTotalOf('starlight1')), due: getTodayDueCount('starlight1') },
    rocketgirl: { due: getTodayDueCount('rocketgirl') },
    // Fly Guy 已并入阅读模块（2026-11-17）：阅读不记「已读/已通关」进度，
    // 所以不再画进度环。历史 flyguy SRS 卡仍会到期，Due 徽章保留。
    flyguy: { due: getTodayDueCount('flyguy') },
  }

  /** 到期复习徽章（"12 待复习"）—— 只在真的有时才出现 */
  const Due = ({ id }: { id: ModuleId }) => {
    const d = badges[id]?.due ?? 0
    return d > 0 ? <span className="hall-due">{d} 待复习</span> : null
  }

  return (
    <>
      {/* 册次切换条：管着下面 Starlight 卡的链接/文案/进度 */}
      <div className="sl-level-block" data-level={level}>
        <StarlightLevelSwitch current={level} onChange={changeLevel} />
        <Link to="/reading1" className="rd1-home-entry sl-direct-book1">
          阅读小故事 · 第一册 <span aria-hidden="true">↗</span>
        </Link>
      </div>

      {/* 外层容器保留 .home-entries（e2e 与旧样式仍引用），内部改为分区 */}
      <div className="home-entries hall">

        {/* ① 主课区 —— 三门真正要「学」的课，大卡 + 进度环 */}
        <div className="hall-section hall-section--main">
          <h2 className="hall-heading">
            <span className="hall-heading-emoji" aria-hidden="true">🌟</span>
            主课
            <span className="hall-heading-note">每天从这里开始</span>
          </h2>

          <div className="hall-main">
            <Link to={meta.path} className="sl-home-entry hall-card hall-card--main">
              <span className="hall-card-glyph" aria-hidden="true">
                <Sparkles size={26} strokeWidth={1.9} />
              </span>
              <div className="sl-home-body hall-card-body">
                {/* ⚠️ 文案必须是「Starlight 主课 · {册}」—— e2e 靠 `getByText('Starlight 主课')`
                定位这个入口（tests/home.spec.ts 两条 + tests/eng3a.spec.ts）。
                重设计时我一度改成「Starlight · 预备级」，两条 e2e 立刻红。
                排版调整不能顺手改既有文案 —— 文案是契约。 */}
                <div className="sl-home-title">Starlight 主课 · {meta.labelZh}</div>
                <div className="sl-home-sub">
                  {meta.bookTitle} · {meta.unitCount} 单元 / {meta.lessonCount} 课
                </div>
                <div className="hall-card-foot">
                  <Due id={level} />
                  <span className="hall-card-go">{continueLabel(slNext)}</span>
                </div>
              </div>
              <Ring percent={badges[level]?.percent} tone="amber" />
            </Link>

            <Link to="/chinese" className="cn-home-entry hall-card hall-card--main">
              <span className="hall-card-glyph" aria-hidden="true">
                <BookText size={26} strokeWidth={1.9} />
              </span>
              <div className="cn-home-body hall-card-body">
                <div className="cn-home-title">三年级上册语文</div>
                <div className="cn-home-sub">人教版 · 8 单元 · 古诗词 / 课文 / 生字</div>
                <div className="hall-card-foot">
                  <Due id="chinese" />
                  <span className="hall-card-go">{continueLabel(cnNext)}</span>
                </div>
              </div>
              <Ring percent={badges.chinese?.percent} tone="rose" />
            </Link>

            <Link to="/eng3a" className="en3-home-entry hall-card hall-card--main">
              <span className="hall-card-glyph" aria-hidden="true">
                <Languages size={26} strokeWidth={1.9} />
              </span>
              <div className="en3-home-body hall-card-body">
                <div className="en3-home-title">三年级上册英语</div>
                <div className="en3-home-sub">
                  外研版 · {eng3aUnits.length} 单元 / {totalEngLessons} 关 · {eng3aWordCount} 词
                </div>
                <div className="hall-card-foot">
                  <Due id="eng3a" />
                  <span className="hall-card-go">{continueLabel(enNext)}</span>
                </div>
              </div>
              <Ring percent={badges.eng3a?.percent} tone="blue" />
            </Link>
          </div>
        </div>

        {/* ② 阅读区 —— 恒定 2 卡：教材配套 + 所有 IP 书单的书馆。
            ⚠️ 新增书单只加 bookWall.ts 的数据，这里永远是 2 张卡（e2e 锚点稳定）。
            .rd-home-entry 是重契约（href 随册次切换 + "阅读小故事" 文案），一个字不动。 */}
        <div className="hall-section">
          <h2 className="hall-heading">
            <span className="hall-heading-emoji" aria-hidden="true">📖</span>
            阅读
            <span className="hall-heading-note">想读哪本就读哪本</span>
          </h2>

          <div className="hall-reading">
            <Link to={readingPath} className="rd-home-entry hall-card hall-card--read">
              <span className="hall-card-go hall-card-go--arrow" aria-hidden="true">→</span>
              <span className="hall-card-glyph" aria-hidden="true">
                <BookOpen size={22} strokeWidth={1.9} />
              </span>
              <div className="rd-home-body hall-card-body">
                <div className="rd-home-title">阅读小故事</div>
                <div className="rd-home-sub">{meta.labelZh} · {meta.lessonCount} 篇</div>
              </div>
            </Link>

            <Link to="/books" className="bw-home-entry hall-card hall-card--read">
              <span className="hall-card-go hall-card-go--arrow" aria-hidden="true">→</span>
              <span className="hall-card-glyph" aria-hidden="true">
                <Library size={22} strokeWidth={1.9} />
              </span>
              <div className="bw-home-body hall-card-body">
                <div className="bw-home-title">绘本桥梁书馆</div>
                <div className="bw-home-sub">
                  {bookWallStats.total} 套书 · {bookWallStats.available} 套可读 · 按蓝思选
                </div>
                <div className="hall-card-foot">
                  <Due id="flyguy" />
                  <Due id="rocketgirl" />
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* ③ 练习区 —— 工具性质，紧凑条横排，不占大块 */}
        <div className="hall-section">
          <h2 className="hall-heading">
            <span className="hall-heading-emoji" aria-hidden="true">✏️</span>
            练一练
          </h2>

          <div className="hall-tools">
            <Link to="/dictation" className="dt-home-entry hall-tool">
              <span className="hall-tool-emoji" aria-hidden="true">
                <PenLine size={20} strokeWidth={1.9} />
              </span>
              <span className="hall-tool-body">
                <span className="dt-home-title">听写练习</span>
                <span className="dt-home-sub">听音写词 · 自然拼读</span>
              </span>
            </Link>

            <Link to="/alphablocks" className="ab-home-entry hall-tool">
              <span className="hall-tool-emoji" aria-hidden="true">
                <Blocks size={20} strokeWidth={1.9} />
              </span>
              <span className="hall-tool-body">
                <span className="ab-home-title">字母积木</span>
                <span className="ab-home-sub">听音搭积木</span>
              </span>
            </Link>

            {/* 读词训练：补"听得懂 → 看得懂"那座桥。
                与字母积木同族（都用 phonemeSegments），挨着放。
                class 用新前缀 .rw-home-entry，不动任何既有 e2e 锚点。 */}
            <Link to="/read" className="rw-home-entry hall-tool">
              <span className="hall-tool-emoji" aria-hidden="true">
                <ScanText size={20} strokeWidth={1.9} />
              </span>
              <span className="hall-tool-body">
                <span className="rw-home-title">读词训练</span>
                <span className="rw-home-sub">自己拼 · 快速认</span>
              </span>
            </Link>

            {/* 数学专项（北师大三上）：针对计算出错 / 读题不细 / 不圈关键词，
                self-contained 模块，anchor .ma-home-entry 是 e2e 新契约，别改名。 */}
            <Link to="/math" className="ma-home-entry hall-tool">
              <span className="hall-tool-emoji" aria-hidden="true">
                <Calculator size={20} strokeWidth={1.9} />
              </span>
              <span className="hall-tool-body">
                <span className="ma-home-title">专项练习</span>
                <span className="ma-home-sub">应用题 · 读题三步走</span>
              </span>
            </Link>

            {/* 单词守卫战：游戏化看中文选英文，答对种守卫。错词进错题本但不进 SRS。
                anchor .wg-home-entry 是 e2e 新契约，别改名。 */}
            <Link to="/word-guard" className="wg-home-entry hall-tool">
              <span className="hall-tool-emoji" aria-hidden="true">
                <Shield size={20} strokeWidth={1.9} />
              </span>
              <span className="hall-tool-body">
                <span className="wg-home-title">单词守卫战</span>
                <span className="wg-home-sub">答对就出击 · 守住单词星球</span>
              </span>
            </Link>

            {/* 前三单元复习测验：独立单文件页面（public/review.html），
                用原生 <a> 相对路径 + 新标签打开 —— 不能用 <Link>，否则会被 HashRouter 当站内路由。
                相对路径在 GitHub Pages 子路径 / 本地 / Electron file:// 下都能正确解析。 */}
            <a href="review.html" target="_blank" rel="noopener noreferrer" className="rv-home-entry hall-tool">
              <span className="hall-tool-emoji" aria-hidden="true">
                <ClipboardCheck size={20} strokeWidth={1.9} />
              </span>
              <span className="hall-tool-body">
                <span className="rv-home-title">前三单元复习</span>
                <span className="rv-home-sub">单词 · 句型 · 字母 · 测验</span>
              </span>
            </a>

            <Link to="/alphabet" className="hall-tool hall-tool--plain">
              <Type size={20} strokeWidth={1.9} aria-hidden="true" />
              <span className="hall-tool-body">
                <span className="hall-tool-title">字母表</span>
                <span className="hall-tool-sub">26 个字母发音</span>
              </span>
            </Link>

            <Link to="/progress" className="hall-tool hall-tool--plain">
              <ChartColumn size={20} strokeWidth={1.9} aria-hidden="true" />
              <span className="hall-tool-body">
                <span className="hall-tool-title">学习进度</span>
                <span className="hall-tool-sub">星星与成就</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}