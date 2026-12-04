// store slice 的共享物：类型、共享 helper、slice 工厂签名。
// 只放纯逻辑，不 import useCourseStore（避免循环）。

import type { StateCreator } from 'zustand'
import { modules as starlightModules, type Word } from '@/data/starlight'
import { dayStamp } from '@/data/srs'
import type { ModuleId } from '@/data/modules'

export type { Word }
export { dayStamp }

/** Starlight 预备级：单元 slug → 全部课 id。仅用于迁移旧数据与课级完成的补完。 */
export const lessonsOf = (unitId: string) =>
  starlightModules.find((m) => m.slug === unitId)?.lessons ?? []

/** 拓展词属于哪一册：预备级 lessonKey 形如 `${单元}-${课}`，第一册形如 `s1-${单元}-${课}`。 */
export const moduleOfLessonKey = (lessonKey: string): ModuleId =>
  lessonKey.startsWith('s1-') ? 'starlight1' : 'starlight'

/** 所有 slice 共享同一 set/get（单个 create）—— 类型签名。 */
export type SliceCreator<T> = StateCreator<
  import('../useCourseStore').CourseStore,
  [],
  [],
  T
>
