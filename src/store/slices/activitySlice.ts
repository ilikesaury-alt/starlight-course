// 活动日志 slice（v11）：家长周报数据源，按天聚合，不做连击/热力图。
// 注意：其它 slice 的跨域 action 也直接写 activityLog（保持原有「同一 set 内多字段」语义），
// 本 slice 只负责 activityLog/totalStars 的初始值与自己专属的 action。
import type { ActivityLog, ActivityKind } from '@/data/activityLog'
import { addStarsToActivity, touchActivity } from '@/data/activityLog'
import type { SliceCreator } from './shared'

export interface ActivitySlice {
  activityLog: ActivityLog
  totalStars: number
  addStars: (n: number) => void
  recordActivity: (kind: ActivityKind, key?: string) => void
}

export const createActivitySlice: SliceCreator<ActivitySlice> = (set) => ({
  activityLog: {},
  totalStars: 0,
  addStars: (n) =>
    set((s) => ({
      totalStars: s.totalStars + n,
      activityLog: addStarsToActivity(s.activityLog, n),
    })),
  recordActivity: (kind, key) =>
    set((s) => ({ activityLog: touchActivity(s.activityLog, kind, key) })),
})
