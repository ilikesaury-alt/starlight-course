import { HashRouter as Router, Routes, Route, useLocation, Navigate, useParams } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import Layout from '@/components/Layout'
import SafeBoundary from '@/components/SafeBoundary'
import AudioDebugPanel from '@/components/AudioDebugPanel'
import { cancelSpeech } from '@/utils/speak'

// 路由级代码分割:每个页面(含其专属课程数据)按需加载,减小首屏 bundle。
// 数据文件(如 starlight-book/绘本原文)只被对应页面引用,会随页面 chunk 一起懒加载。
const Home = lazy(() => import('@/pages/Home'))
const Courses = lazy(() => import('@/pages/Courses'))
const BookWall = lazy(() => import('@/pages/BookWall'))
const WinnieHome = lazy(() => import('@/pages/WinnieHome'))
const FrogAndToadHome = lazy(() => import('@/pages/FrogAndToadHome'))
const LessonList = lazy(() => import('@/pages/LessonList'))
const LessonPreview = lazy(() => import('@/pages/LessonPreview'))
const UnitQuiz = lazy(() => import('@/pages/UnitQuiz'))
const WrongBook = lazy(() => import('@/pages/WrongBook'))
const Progress = lazy(() => import('@/pages/Progress'))
const AlphabetPage = lazy(() => import('@/pages/AlphabetPage'))
const SmartReview = lazy(() => import('@/pages/SmartReview'))
const RocketGirlHome = lazy(() => import('@/pages/RocketGirlHome'))
const FlyGuyHome = lazy(() => import('@/pages/FlyGuyHome'))
const StarlightHome = lazy(() => import('@/pages/StarlightHome'))
const ChineseHome = lazy(() => import('@/pages/ChineseHome'))
const ChineseUnit = lazy(() => import('@/pages/ChineseUnit'))
const ChineseLesson = lazy(() => import('@/pages/ChineseLesson'))
const Eng3aHome = lazy(() => import('@/pages/Eng3aHome'))
const Eng3aUnit = lazy(() => import('@/pages/Eng3aUnit'))
const Eng3aLesson = lazy(() => import('@/pages/Eng3aLesson'))
const Eng3aPlay = lazy(() => import('@/pages/Eng3aPlay'))
const Eng3aPlayScript = lazy(() => import('@/pages/Eng3aPlayScript'))
const DictationPage = lazy(() => import('@/pages/DictationPage'))
const AlphablocksPage = lazy(() => import('@/pages/AlphablocksPage'))
const ReadWordsPage = lazy(() => import('@/pages/ReadWordsPage'))
const MathPractice = lazy(() => import('@/pages/MathPractice'))
const WordGuardPage = lazy(() => import('@/pages/WordGuardPage'))
const ReadingPage = lazy(() => import('@/pages/ReadingPage'))
// Starlight 是一个系列：阅读模块也分两册，共用 ReadingBook 组件
const ReadingPage1 = lazy(() => import('@/pages/ReadingPage1'))
const NotFound = lazy(() => import('@/pages/NotFound'))

// 分包加载中的兜底:轻量居中提示(儿童向文案)
// 加一层骨架:阅读模块 chunk 含 96 篇短文，冷启动时先出骨架再出内容，
// 避免首屏“空白一下”。
function PageLoading() {
  return (
    <div className="page-loading" role="status" aria-label="页面加载中">
      <div className="pl-skeleton" aria-hidden="true">
        <div className="pl-line pl-line--title" />
        <div className="pl-line" />
        <div className="pl-line pl-line--short" />
        <div className="pl-cards">
          <div className="pl-card" />
          <div className="pl-card" />
          <div className="pl-card" />
        </div>
      </div>
      <p className="pl-note">📖 正在翻开这一页…</p>
    </div>
  )
}

// 内层:在 Router 内部使用 useLocation,路由变化时重置 SafeBoundary
function AppRoutes() {
  const location = useLocation()

  // 离开页面 / 切换路由时立即停止任何残留的语音播放
  useEffect(() => {
    cancelSpeech()
  }, [location.pathname, location.search, location.hash])

  return (
    <SafeBoundary key={location.pathname}>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/books" element={<BookWall />} />
          <Route path="/winnie" element={<WinnieHome />} />
          <Route path="/frog-and-toad" element={<FrogAndToadHome />} />
          <Route path="/preview" element={<Navigate to="/starlight" replace />} />
          <Route path="/preview/:unitId" element={<LessonList />} />
          <Route path="/preview/:unitId/:lessonId" element={<LessonPreview />} />
          <Route path="/preview/:unitId/quiz" element={<UnitQuiz />} />
          {/* 旧路由兜底：重定向到课程列表，兼容已存书签 */}
          <Route path="/preview/:unitId/vocab" element={<RedirectToLessonList />} />
          <Route path="/preview/:unitId/patterns" element={<RedirectToLessonList />} />
          <Route path="/preview/:unitId/dialogue" element={<RedirectToLessonList />} />
          <Route path="/smart" element={<SmartReview />} />
          <Route path="/wrong" element={<WrongBook />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/alphabet" element={<AlphabetPage />} />
          <Route path="/rocketgirl" element={<RocketGirlHome />} />
          {/* Rocket Girl 已整体并入阅读模块：旧的单集路由重定向回阅读目录，
              兼容已存的书签（以前是 108 个「关卡页」）。 */}
          <Route path="/rocketgirl/:slug" element={<Navigate to="/rocketgirl" replace />} />
          <Route path="/flyguy" element={<FlyGuyHome />} />
          {/* Fly Guy 已整体并入阅读模块：旧的单本路由重定向回书架，
              兼容已存的书签（以前是 22 个「关卡页」）。 */}
          <Route path="/flyguy/:slug" element={<Navigate to="/flyguy" replace />} />
          <Route path="/starlight" element={<StarlightHome />} />
          {/* Starlight 是一个系列：第一册（Book 1）与预备级共用同一套页面，按 level 取数据 */}
          <Route path="/starlight1" element={<StarlightHome level="starlight1" />} />
          <Route path="/chinese" element={<ChineseHome />} />
          <Route path="/chinese/:unitId" element={<ChineseUnit />} />
          <Route path="/chinese/:unitId/:lessonId" element={<ChineseLesson />} />
          <Route path="/eng3a" element={<Eng3aHome />} />
          {/* 小剧场路由必须排在 :unitId 之前，否则 play 会被当成单元 id */}
          <Route path="/eng3a/play" element={<Eng3aPlay />} />
          <Route path="/eng3a/play/:playId" element={<Eng3aPlayScript />} />
          <Route path="/eng3a/:unitId" element={<Eng3aUnit />} />
          <Route path="/eng3a/:unitId/:lessonId" element={<Eng3aLesson />} />
          <Route path="/dictation" element={<DictationPage />} />
          <Route path="/alphablocks" element={<AlphablocksPage />} />
          <Route path="/read" element={<ReadWordsPage />} />
          <Route path="/math" element={<MathPractice />} />
          <Route path="/word-guard" element={<WordGuardPage />} />
          <Route path="/reading" element={<ReadingPage />} />
          <Route path="/reading1" element={<ReadingPage1 />} />
          {/* 兜底:HashRouter 下任何写错/失效的 hash 路径都走这里,避免白屏 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </SafeBoundary>
  )
}

// 旧预习子路径(单词/句型/对话)重定向回课程列表,避免书签白屏
function RedirectToLessonList() {
  const { unitId = '' } = useParams()
  return <Navigate to={`/preview/${unitId}`} replace />
}

export default function App() {
  // ⚠️ 不在首屏预热 Kokoro（曾在这里 warmupKokoro()）。原因：
  //   默认关闭时它立刻早退（零开销），但 opt-in 用户会在「还没发音」时就下载 86MB 权重；
  //   而 speakService.ts 在「首次点词且模型未就绪」时已会 warmupKokoro()——本次走云 TTS
  //   1~3s 出声、下载后台并行，第二次点击即命中。删这里不影响「点词即响」，别再加回来。
  return (
    <Router>
      <Layout>
        <AppRoutes />
      </Layout>
      {/* 语音诊断面板：仅 ?debug=audio 时渲染，默认不产生任何 DOM */}
      <AudioDebugPanel />
    </Router>
  )
}
