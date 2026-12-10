import { useState, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import SpeakButton from '../components/SpeakButton'
import FcWord from '../components/FcWord'
import SafeBoundary from '../components/SafeBoundary'
import ModuleFilterChips, { type ModuleFilter } from '../components/ModuleFilterChips'
import SentenceReader from '../components/SentenceReader'
import { fillFrame } from '../data/sentenceFrame'
import { STARLIGHT_THEME } from '../data/starlight'
import { parseSeriesLessonKey } from '../data/starlightSeries'
import { MODULES, type ModuleId } from '../data/modules'
import { useCourseStore } from '../store/useCourseStore'
import { boxLabel, boxEmoji, type SrsCard } from '../data/srs'
import { speakText } from '../utils/speak'
import { pickLang } from '../utils/lang'
import { moduleThemeVars } from '../utils/theme'
import { quizStars, isPassed } from '../utils/stars'
import { mixReviewQueue } from '../utils/reviewQueue'
import { DAILY_REVIEW_CAP } from '../data/dailyPlan'
import { lookupZh, wordBase } from '../utils/bookDict'

// en → 内容元信息，供卡片渲染与错题本取 emoji / 中文。
// ⚠️ 旧实现在模块加载时把六个模块的词表全量下载并建索引（实测 16 个 chunk / 1.4MB raw JS），
// 还让孩子等最多 8 秒。现在按卡片所属模块懒加载：只碰正在复习的模块，
// 且卡片渲染有 bookDict 即时兜底 —— 词表没到也能翻面、能作答。
interface ContentMeta {
  en: string
  zh: string
  emoji?: string
  ipa?: string
  hint?: string
  from: string
  type: 'word' | 'sentence'
}
type MetaIndex = Record<string, ContentMeta>

const metaCache = new Map<ModuleId, Promise<MetaIndex>>()

/** 加载并缓存单个模块的词表索引；失败会释放缓存以便下次重试。 */
function loadModuleMeta(id: ModuleId): Promise<MetaIndex> {
  const cached = metaCache.get(id)
  if (cached) return cached
  const meta = MODULES[id]
  const task = meta
    ? meta
        .load()
        .then(({ items, getWords }) => {
          const idx: MetaIndex = {}
          for (const it of items) {
            for (const w of getWords(it.id)) {
              if (!idx[w.en]) {
                idx[w.en] = {
                  en: w.en,
                  zh: w.zh,
                  emoji: w.emoji,
                  from: `${meta.labelZh} · ${it.title || it.id}`,
                  type: 'word',
                }
              }
            }
          }
          return idx
        })
        .catch((e) => {
          console.warn('[SmartReview] 模块词表加载失败，改用词典兜底', id, e)
          metaCache.delete(id)
          return {}
        })
    : Promise.resolve({})
  metaCache.set(id, task)
  return task
}

interface SessionStats {
  correct: number
  wrong: number
  wrongWords: { en: string; zh: string; emoji?: string; from: string }[]
}

export default function SmartReview() {
  const recordReview = useCourseStore((s) => s.recordReview)
  const addWrongWord = useCourseStore((s) => s.addWrongWord)
  const removeWrongWord = useCourseStore((s) => s.removeWrongWord)
  const addStars = useCourseStore((s) => s.addStars)
  const getTomorrowDueCount = useCourseStore((s) => s.getTomorrowDueCount)
  const getDueCards = useCourseStore((s) => s.getDueCards)

  // 默认选中第一个模块(主课),「全部」在智能复习页已隐藏,改为按模块逐一复习
  const [filter, setFilter] = useState<ModuleFilter>('starlight')
  // 拍快照：进入页面/切换模块时一次性确定本次复习队列，避免复习过程中队列抖动
  // 先取全部到期卡片再按配额编排：句子框架卡必须留到席，否则会被数百张单词卡淹没。
  // 配额用 DAILY_REVIEW_CAP（40），与每日节律的承诺一致——原来写死 20 会让
  // 首页说「今天复习 40 张」、点进来只给 20 张，今日任务口径对不上。
  const loadQueue = (f: ModuleFilter) =>
    mixReviewQueue(getDueCards(undefined, f === 'all' ? undefined : f), DAILY_REVIEW_CAP)
  const [queue, setQueue] = useState<SrsCard[]>(() => loadQueue('starlight'))
  const [idx, setIdx] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [session, setSession] = useState<SessionStats>({ correct: 0, wrong: 0, wrongWords: [] })
  const [done, setDone] = useState(false)
  // 防连点:同一张卡在一次渲染周期内只结算一次,避免儿童快速双击导致 SRS 重复调度/进度跳两格
  const answeredRef = useRef(false)
  const total = queue.length
  const cur = queue[idx]
  const mcStyle = moduleThemeVars(STARLIGHT_THEME)

  // 只为当前卡所属模块加载词表；故事卡不会替主课卡白下 378KB 词表。
  const metaModule: ModuleId = cur?.modules[0] ?? (filter !== 'all' ? filter : 'starlight')
  const [moduleMeta, setModuleMeta] = useState<MetaIndex>({})
  useEffect(() => {
    let alive = true
    loadModuleMeta(metaModule).then((m) => {
      if (alive) setModuleMeta(m)
    })
    return () => {
      alive = false
    }
  }, [metaModule])

  // 拓展词卡不在教材词表里：直接从 store 建轻量索引（数据量小、同步可得）。
  const starlightExtensions = useCourseStore((s) => s.starlightExtensions)
  const extensionMeta = useMemo<MetaIndex>(() => {
    const idx: MetaIndex = {}
    for (const [lessonKey, list] of Object.entries(starlightExtensions ?? {})) {
      const parsed = parseSeriesLessonKey(lessonKey)
      const from = `课堂拓展词 · ${parsed?.level === 'starlight1' ? '第一册' : '主课'} L${parsed?.lessonId ?? '?'}`
      for (const w of list) {
        if (w?.en && !idx[w.en]) {
          idx[w.en] = { en: w.en, zh: w.zh, emoji: w.emoji, from, type: 'word' }
        }
      }
    }
    return idx
  }, [starlightExtensions])

  /** 词表未到 / 历史遗留词：用已有词典即时兜底，保证卡片立即可用。 */
  const metaOf = (en: string): ContentMeta => {
    const hit = moduleMeta[en] ?? extensionMeta[en]
    if (hit) return hit
    return {
      en,
      zh: lookupZh(wordBase(en)) ?? '',
      from: MODULES[metaModule]?.labelZh ?? '课堂收录',
      type: 'word',
    }
  }

  // 「去预习」按钮按当前筛选模块跳到对应课程首页,避免语文/故事卡片误跳 Starlight
  const previewTo =
    filter === 'all'
      ? '/starlight'
      : filter === 'chinese'
        ? '/chinese'
        : filter === 'flyguy'
          ? '/flyguy'
          : filter === 'rocketgirl'
            ? '/rocketgirl'
            : '/starlight'

  // 切换复习卡（进入/下一题/再复习一轮）时自动朗读单词,作为回忆提示
  // 语文卡片(汉字)用中文嗓音朗读
  useEffect(() => {
    answeredRef.current = false
    if (cur) speakText(cur.en, { lang: cur.modules.includes('chinese') ? 'zh' : 'en' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, queue])

  // 重置本次会话,重新拉一次到期队列(答错的词归零后会再次出现)
  const reload = () => {
    setQueue(loadQueue(filter))
    setIdx(0)
    setRevealed(false)
    setSession({ correct: 0, wrong: 0, wrongWords: [] })
    setDone(false)
  }

  // 切换模块过滤
  const changeFilter = (f: ModuleFilter) => {
    setFilter(f)
    setQueue(loadQueue(f))
    setIdx(0)
    setRevealed(false)
    setSession({ correct: 0, wrong: 0, wrongWords: [] })
    setDone(false)
  }

  // 队列为空 —— 空状态**不等**内容索引就绪。
  //
  // 「今天没有要复习的词」只依赖队列，而队列是进页面时从 store 同步取到的
  // （loadQueue）；内容索引（含 Fly Guy / Rocket Girl 的词表动态下载）是给
  // 「有卡要翻」时查释义用的。原先把空状态也挂在 metaReady 后面，于是词表一慢，
  // 空状态就跟着一起卡在「正在准备复习内容…」（e2e review.spec 的空状态用例
  // 就是这么偶发红的：它 5 秒内要看到空状态，而索引兜底要 8 秒）。
  if (total === 0) {
    return (
      <div className="page smart-review review-sheet" style={mcStyle}>
        <div className="page-head" style={mcStyle}>
          <div className="page-kicker">智能复习</div>
          <h1 className="page-title">今日复习</h1>
        </div>

        <SafeBoundary label="智能复习">
          {/* 空状态也要保留模块筛选 chips：切到空模块后仍可切回有内容的模块 */}
          <ModuleFilterChips value={filter} onChange={changeFilter} hideAll />

          <div className="smart-empty">
            <h2 className="smart-empty-title">今天没有需要复习的单词</h2>
            {/* §11：空态不该只有一个零 —— 把真实的学习进度摆出来，
                让孩子知道「今天 0 个」是正常的，而明天有 N 个在等着。 */}
            <p className="smart-empty-stat">
              今天 <b>0</b> 个 · 记忆保鲜期内 · 明天约 <b>{getTomorrowDueCount()}</b> 个到期
            </p>
            <p className="smart-empty-sub">
              已学过的单词都还在记忆保鲜期内，<br />
              去预习新内容或做听力测验吧！
            </p>
            <div className="smart-empty-actions">
              <Link to={previewTo} className="btn btn--sun">去预习</Link>
            </div>
          </div>
        </SafeBoundary>

        <div className="page-nav">
          <Link to="/" className="back-link">← 返回首页</Link>
        </div>
      </div>
    )
  }

  // 完成页
  if (done) {
    const allRight = session.correct === total
    // 统一星规口径(与 utils/stars.ts 的 isPassed 同阈值)
    const mostlyRight = isPassed(session.correct, total)
    const tomorrowCount = getTomorrowDueCount()
    return (
      <div className="page smart-review review-sheet" style={mcStyle}>
        <div className="page-head" style={mcStyle}>
          <div className="page-kicker">智能复习</div>
          <h1 className="page-title">本次复习完成</h1>
        </div>

        <SafeBoundary label="复习结果">
          <div className="smart-result">
            <h2 className="result-title">
              {allRight ? '全部记住啦!' : mostlyRight ? '记得很牢!' : '继续加油!'}
            </h2>
            <div className="result-score">
              答对 <b>{session.correct}</b> / {total} 题
            </div>
            <div className="result-bar">
              <div className="result-bar-fill" style={{ width: `${(session.correct / total) * 100}%` }} />
            </div>

            <div className="smart-stats-row">
              <div className="smart-stat">
                <div className="smart-stat-val">{session.correct}</div>
                <div className="smart-stat-label">答对</div>
              </div>
              <div className="smart-stat">
                <div className="smart-stat-val">{session.wrong}</div>
                <div className="smart-stat-label">忘了</div>
              </div>
              <div className="smart-stat">
                <div className="smart-stat-val">+{quizStars(session.correct, total)}</div>
                <div className="smart-stat-label">星星</div>
              </div>
            </div>

            {session.wrongWords.length > 0 && (
              <div className="smart-wrong-list">
                <h3 className="smart-wrong-title">这些内容需要再练</h3>
                {session.wrongWords.map((w) => (
                  <div key={w.en} className="smart-wrong-item">
                    <span className="sw-emoji">{w.emoji ?? '❓'}</span>
                    <span className="sw-en">{w.en}</span>
                    <span className="sw-zh">{w.zh}</span>
                    <span onClick={(e) => e.stopPropagation()}>
                      <SpeakButton text={w.en} label={w.en} lang={pickLang(w.en)} />
                    </span>
                  </div>
                ))}
              </div>
            )}

            <p className="smart-tomorrow-hint">
              📅 明天约有 <b>{tomorrowCount}</b> 个单词到期复习
            </p>

            <div className="result-actions">
              <button type="button" className="btn btn--sun" onClick={reload}>
                🔁 再复习一轮
              </button>
              <Link to="/wrong" className="btn btn--soft">错题本</Link>
              <Link to="/" className="btn btn--soft">返回首页</Link>
            </div>
          </div>
        </SafeBoundary>
      </div>
    )
  }

  const curModule: ModuleId = filter !== 'all' ? filter : cur.modules[0] ?? 'starlight'

  const answer = (correct: boolean) => {
    if (!cur || answeredRef.current) return
    answeredRef.current = true
    recordReview(cur.en, correct, curModule)
    // 答错自动加入错题本,答对则从错题本移除(已确认掌握)
    // 句型卡不走词卡式错题本（key 是 frame:<id>，没有词条中文），与旧行为保持一致。
    const w = cur.kind === 'sentence' ? undefined : metaOf(cur.en)
    const newWrong = !correct && w
      ? [...session.wrongWords, { en: w.en, zh: w.zh, emoji: w.emoji ?? '❓', from: w.from }]
      : session.wrongWords
    if (!correct && w) {
      addWrongWord({ en: w.en, zh: w.zh, emoji: w.emoji ?? '❓', from: w.from, module: curModule })
    } else if (correct) {
      removeWrongWord(cur.en)
    }

    const finalCorrect = session.correct + (correct ? 1 : 0)
    setSession({
      correct: finalCorrect,
      wrong: session.wrong + (correct ? 0 : 1),
      wrongWords: newWrong,
    })

    if (idx + 1 >= total) {
      // 最后一题:直接结算加星,不依赖 useEffect,避免重复触发
      addStars(quizStars(finalCorrect, total))
      setDone(true)
    } else {
      setIdx(idx + 1)
      setRevealed(false)
    }
  }

  const boxInfo = cur ? `${boxEmoji(cur.box)} ${boxLabel(cur.box)} · 盒 ${cur.box}` : ''
  // 队列是 SRS 卡的快照，内容索引未必覆盖每一张（自定义/历史遗留词），
  // 缺索引时用最小可用的元信息兜底，保证卡片能渲染、能翻面、能作答。
  const remainMeta: ContentMeta | undefined = cur ? metaOf(cur.en) : undefined
  // 句子框架卡：内容索引里没有（键为 frame:<id>），改由卡片自带的 frame 渲染
  const frameCard = cur?.kind === 'sentence' && cur.frame ? cur.frame : null
  const frameSentence = frameCard
    ? fillFrame(frameCard, frameCard.blanks.map((b) => b.answer))
    : ''
  // 句型卡没有「翻面」环节（说出整句由 SentenceReader 自动判分），
  // 所以底部的「记得/忘了」在这里是 STT 不可用、孩子又说不出来时的手动兜底，
  // 必须始终可点；否则没有麦克风的孩子会在句型卡上彻底卡死（按钮永远 disabled）。
  const isFrameCard = frameCard != null
  const canAnswer = revealed || isFrameCard

  return (
    <div className="page smart-review review-sheet" style={mcStyle}>
      <div className="page-head" style={mcStyle}>
        <div>
          <div className="page-kicker">智能复习 · 跨模块</div>
          <h1 className="page-title">今日复习</h1>
        </div>
      </div>

      <SafeBoundary label="智能复习">
        <div className="mode-badge mode-review">先回忆，再翻面</div>

        {/* 模块筛选 chips：统一隐藏「全部」，与空状态分支保持一致 */}
        <ModuleFilterChips value={filter} onChange={changeFilter} hideAll />

        <div className="quiz-meta">
          <span>第 {idx + 1} / {total} 张</span>
          <span>已答对 {session.correct} · 忘了 {session.wrong}</span>
        </div>
        <div className="quiz-progress">
          <div className="quiz-progress-fill" style={{ width: `${(idx / total) * 100}%` }} />
        </div>

        {frameCard && (
          <div className="smart-card" style={mcStyle}>
            <div className="smart-card-from">📍 句型框架 · 说出整句</div>
            <div className="sfc-pattern">
              {frameCard.blanks.length === 0
                ? frameCard.pattern
                : frameCard.pattern.split('___').join('（ ）')}
            </div>
            <div className="fc-zh">💡 {frameCard.zh}</div>
            {/* 说出整句 → 走跟读评分，达标记对并调度 SRS */}
            <SentenceReader
              sentence={frameSentence}
              zh={frameCard.zh}
              onPass={() => answer(true)}
            />
            <div className="smart-card-box">{boxInfo}</div>
          </div>
        )}

        {cur && remainMeta && !frameCard && (
          <div className="smart-card" style={mcStyle}>
            <div className="smart-card-from">📍 {remainMeta.from}</div>
            {remainMeta.emoji && <div className="smart-card-emoji">{remainMeta.emoji}</div>}

            <div className="fc-word-row">
              <FcWord text={remainMeta.en} lang={cur.modules.includes('chinese') ? 'zh' : 'en'} />
              <SpeakButton text={remainMeta.en} label={remainMeta.en} lang={cur.modules.includes('chinese') ? 'zh' : 'en'} />
              <SpeakButton text={remainMeta.en} label={`${remainMeta.en} 慢速`} slow lang={cur.modules.includes('chinese') ? 'zh' : 'en'} />
            </div>
            {remainMeta.ipa && <div className="fc-ipa">{remainMeta.ipa}</div>}

            {revealed ? (
              <div className="fc-zh" onClick={() => setRevealed(false)} title="点击隐藏">
                {remainMeta.zh}
                {remainMeta.hint && <div className="sent-hint">💡 {remainMeta.hint}</div>}
              </div>
            ) : (
              <button type="button" className="fc-reveal" onClick={() => setRevealed(true)}>
                {remainMeta.type === 'sentence'
                  ? '👀 想想这句的意思,然后翻面'
                  : cur.modules.includes('chinese')
                    ? '👀 想想拼音和组词,然后翻面'
                    : '👀 想想中文,然后翻面'}
              </button>
            )}

            <div className="smart-card-box">{boxInfo}</div>
            <div className="smart-card-stat">
              已复习 {cur.reviews} 次 · 连续答对 {cur.streak} 次
            </div>
          </div>
        )}

        <div className="smart-controls">
          <button
            type="button"
            className="btn smart-btn-wrong"
            onClick={() => answer(false)}
            disabled={!canAnswer}
          >
            忘了
          </button>
          <button
            type="button"
            className="btn smart-btn-right"
            onClick={() => answer(true)}
            disabled={!canAnswer}
          >
            记得
          </button>
        </div>
        {!canAnswer && (
          <p className="smart-hint">先在心里说出中文意思,再点「翻面」对照</p>
        )}
        {isFrameCard && (
          <p className="smart-hint">先「说出整句」让系统听；说不出来就直接点下面的按钮</p>
        )}
      </SafeBoundary>

      <div className="page-nav">
        <Link to="/" className="back-link">← 返回首页</Link>
      </div>
    </div>
  )
}
