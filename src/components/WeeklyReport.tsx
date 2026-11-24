// 家长周报：只给家长模式，孩子路径上不渲染。
// 数据来自 v11 的 activityLog（按日聚合），不做连击 / 热力图 / 打卡激励。

import { useCourseStore } from '@/store/useCourseStore'
import { dayLabel, prettyActivityKey, weeklyReportOf } from '@/data/weeklyReport'

export default function WeeklyReport() {
  const activityLog = useCourseStore((s) => s.activityLog)
  const report = weeklyReportOf(activityLog)

  return (
    <section className="wr-card" aria-label="本周学习周报">
      <div className="wr-head">
        <div>
          <div className="wr-kicker">家长报告</div>
          <h2 className="wr-title">这一周的学习</h2>
          <p className="wr-range">
            {dayLabel(report.fromDay)} — {dayLabel(report.toDay)} · 按本地日历日统计
          </p>
        </div>
        <button type="button" className="btn btn--soft wr-print-btn" onClick={() => window.print()}>
          🖨️ 打印周报
        </button>
      </div>

      <div className="wr-stats">
        <div className="wr-stat"><strong>{report.activeDays}</strong><span>学习天数</span></div>
        <div className="wr-stat"><strong>{report.reviews}</strong><span>复习次数</span></div>
        <div className="wr-stat"><strong>{report.lessons.length}</strong><span>新课</span></div>
        <div className="wr-stat"><strong>{report.readings.length}</strong><span>阅读篇数</span></div>
      </div>

      <table className="wr-table">
        <thead>
          <tr><th>日期</th><th>复习</th><th>新课</th><th>阅读</th><th>练习</th></tr>
        </thead>
        <tbody>
          {report.days.map((d) => (
            <tr key={d.day}>
              <td>{d.label}</td>
              <td>{d.reviews || '—'}</td>
              <td>{d.lessons || '—'}</td>
              <td>{d.readings || '—'}</td>
              <td>{d.practice || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="wr-lists">
        <div>
          <h3>本周学过</h3>
          {report.lessons.length ? (
            <ul>{report.lessons.map((k) => <li key={k}>{prettyActivityKey(k)}</li>)}</ul>
          ) : <p className="wr-empty">这一周还没有新课记录。</p>}
        </div>
        <div>
          <h3>本周读过的篇目</h3>
          {report.readings.length ? (
            <ul>{report.readings.map((k) => <li key={k}>{prettyActivityKey(k)}</li>)}</ul>
          ) : <p className="wr-empty">这一周还没有阅读记录。</p>}
        </div>
      </div>
      <p className="wr-note">本周获得 {report.stars} 颗星 · 数据只存在本机，清除浏览器数据会一并丢失。</p>
    </section>
  )
}
