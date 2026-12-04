// 课前预习页 Tab 栏 —— 纯展示，从 LessonPreview 抽出。
// ⚠️ e2e 契约：`.tab-btn` 恰好 4 个（SHOW_SPEAK_TAB=false 时），文案逐字不变。

export type LessonTab = 'vocab' | 'speak' | 'frame' | 'read' | 'quiz'

interface Props {
  mcStyle: React.CSSProperties
  tab: LessonTab
  setTab: (t: LessonTab) => void
  showSpeakTab: boolean
}

export default function LessonTabBar({ mcStyle, tab, setTab, showSpeakTab }: Props) {
  return (
    <div className="tab-bar" style={mcStyle}>
      <button
        type="button"
        className={'tab-btn' + (tab === 'vocab' ? ' active' : '')}
        onClick={() => setTab('vocab')}
      >
        🎴 单词卡
      </button>
      {showSpeakTab && (
        <button
          type="button"
          className={'tab-btn' + (tab === 'speak' ? ' active' : '')}
          onClick={() => setTab('speak')}
        >
          🗣️ 跟读
        </button>
      )}
      <button
        type="button"
        className={'tab-btn' + (tab === 'frame' ? ' active' : '')}
        onClick={() => setTab('frame')}
      >
        🧩 句型
      </button>
      <button
        type="button"
        className={'tab-btn' + (tab === 'read' ? ' active' : '')}
        onClick={() => setTab('read')}
      >
        📚 阅读
      </button>
      <button
        type="button"
        className={'tab-btn' + (tab === 'quiz' ? ' active' : '')}
        onClick={() => setTab('quiz')}
      >
        🎯 闯关
      </button>
    </div>
  )
}
