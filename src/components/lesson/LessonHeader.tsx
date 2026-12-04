// 课前预习页头部（面包屑 + 标题行）—— 纯展示，从 LessonPreview 抽出以压薄主函数。
// ⚠️ DOM 结构与文案逐字不变（e2e 锚点）：.page-head / .sl-title-row / .sl-action。
import { Link } from 'react-router-dom'
import Breadcrumb from '@/components/Breadcrumb'
import UnitGlyph from '@/components/UnitGlyph'
import type { SeriesModule } from '@/data/starlightSeriesData'

interface Props {
  mcStyle: React.CSSProperties
  mod: SeriesModule
  unitId: string
  lesson: { id: number; title: string; titleZh?: string }
  lessons: { id: number }[]
  wordsCount: number
  sentencesCount: number
  nextLesson?: { id: number; title: string }
}

export default function LessonHeader({
  mcStyle, mod, unitId, lesson, lessons, wordsCount, sentencesCount, nextLesson,
}: Props) {
  return (
    <>
      <Breadcrumb
        items={[
          { label: '🏠', to: '/' },
          { label: mod.title, to: `/preview/${unitId}` },
          { label: `Lesson ${lesson.id}` },
        ]}
      />
      <div className="page-head" style={mcStyle}>
        <span className="page-emoji">
          <UnitGlyph
            unitId={mod.id}
            level={mod.level}
            fallback={mod.emoji}
            color={mod.color}
            soft={mod.colorSoft}
            size={30}
          />
        </span>
        <div className="sl-title-row">
          <div>
            <h1 className="page-title">{lesson.title}{lesson.titleZh ? ` · ${lesson.titleZh}` : ''}</h1>
            <p className="sl-sub">
              Lesson {lesson.id} / {lessons.length} · {wordsCount} 词 · {sentencesCount} 句 · 课本第 {lesson.id} 页
            </p>
          </div>
          {nextLesson && (
            <Link className="sl-action" to={`/preview/${unitId}/${nextLesson.id}`}>
              下一课 · {nextLesson.title} →
            </Link>
          )}
        </div>
      </div>
    </>
  )
}
