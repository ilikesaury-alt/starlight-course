// 听写反馈横幅（答对 / 再试 / 揭晓）—— 纯展示，从 DictationPlayer 抽出。
// ⚠️ DOM 与文案逐字不变（e2e 锚点）：.dt-feedback.ok|warn|bad / .dt-answer / .dt-retry。
interface Props {
  status: string
  mode: 'spell' | 'choice'
  answer: string
  retry: () => void
  onAdvance: () => void
}

export default function DictationFeedback({ status, mode, answer, retry, onAdvance }: Props) {
  return (
    <>
      {status === 'correct' && (
        <div className="dt-feedback ok" role="status" aria-live="polite">
          <span className="dt-fb-icon" aria-hidden="true">🎉</span>
          <div className="dt-fb-body">
            <div className="dt-fb-title">太棒了，拼得完全正确！</div>
            <div className="dt-fb-text">一个字母都没错，准备下一个词啦。</div>
          </div>
        </div>
      )}
      {status === 'wrong' && (
        <div className="dt-feedback warn" role="status" aria-live="polite">
          <span className="dt-fb-icon" aria-hidden="true">🤔</span>
          <div className="dt-fb-body">
            <div className="dt-fb-title">差一点点，再试一次！</div>
            {/* ⚠️ 三选一没有输入框、没有格子可清 —— 这里必须换一套文案，
                否则「看看哪个格子是红的」「清空重写」在 choice 下是误导。 */}
            {mode === 'spell' ? (
              <>
                <div className="dt-fb-text">
                  看看下面哪个格子是红的，把它改过来。也可以点 🔊 再听一遍。
                </div>
                <button type="button" className="dt-retry" onClick={retry}>
                  ✏️ 清空重写
                </button>
              </>
            ) : (
              <>
                <div className="dt-fb-text">
                  再听一遍，然后重新选一个。也可以点 🔊 再听一遍。
                </div>
                <button type="button" className="dt-retry" onClick={retry}>
                  🔁 重新选
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {status === 'revealed' && (
        <div className="dt-feedback bad" role="status" aria-live="polite">
          <span className="dt-fb-icon" aria-hidden="true">💡</span>
          <div className="dt-fb-body">
            <div className="dt-fb-title">
              正确答案是：<b className="dt-answer">{answer}</b>
            </div>
            <div className="dt-reveal-hint">跟着下面的拼读卡读两遍，下次就能自己写出来。</div>
            <button type="button" className="dt-retry" onClick={onAdvance}>
              下一个 →
            </button>
          </div>
        </div>
      )}
    </>
  )
}
