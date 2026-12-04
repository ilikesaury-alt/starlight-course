// 自然拼读桥接面板（音素格子 + 字母金字塔）—— 纯展示，从 DictationPlayer 抽出。
// ⚠️ DOM 与文案逐字不变（e2e 锚点）：.dt-phonics / .dt-boxes / .dt-box--* /
//    .dt-box-text / .dt-pyramid-step.is-on / .dt-pyramid-next。
import SpeakButton from '@/components/SpeakButton'
import { phonemeSegments, spellingPyramid } from '@/data/phonics'

type Boxes = ReturnType<typeof phonemeSegments>
type Pyramid = ReturnType<typeof spellingPyramid>

interface Props {
  boxes: Boxes
  pyramid: Pyramid
  pyramidStep: number
  setPyramidStep: (n: number | ((prev: number) => number)) => void
}

export default function DictationPhonics({ boxes, pyramid, pyramidStep, setPyramidStep }: Props) {
  return (
    <section className="dt-phonics">
      <div className="dt-phonics-title">🔤 把声音拆成字母（自然拼读）</div>
      <p className="dt-phonics-legend">
        和《字母积木》一样：<b>字母小队</b>合成一个音，<b>手拉手</b>各发各的音，
        <b>魔法E</b>自己不出声、但让前面的元音发长音。
      </p>
      <div className="dt-boxes" aria-label="音素格子">
        {boxes.map((b, i) => (
          <span className={`dt-box dt-box--${b.kind}`} key={i}>
            <span className="dt-box-num" aria-hidden="true">{i + 1}</span>
            <span className="dt-box-text">{b.text}</span>
            {/* 魔法E / 不发音字母：点一下读的是"字母名"，对孩子没用 —— 不给喇叭 */}
            {b.kind !== 'magic-e' && b.kind !== 'silent' && (
              <SpeakButton text={b.text} label={b.text} />
            )}
            <span className="dt-box-tag" aria-hidden="true">
              {b.kind === 'letter' ? '' : b.label}
            </span>
          </span>
        ))}
      </div>
      <div className="dt-phonics-title">🪜 一个字母一个字母拼</div>
      <div className="dt-pyramid">
        {pyramid.map((step, i) => (
          <div key={i} className={`dt-pyramid-step${i <= pyramidStep ? ' is-on' : ''}`}>
            {step}
          </div>
        ))}
      </div>
      {pyramidStep < pyramid.length - 1 && (
        <button
          type="button"
          className="dt-pyramid-next"
          onClick={() => setPyramidStep((n) => Math.min(n + 1, pyramid.length - 1))}
        >
          多给一个字母 ▸
        </button>
      )}
    </section>
  )
}
