// 档案 slice：孩子身份（单档案，name 空串 = 未设置昵称）。
// 只 import type 拿 Profile，defaultProfile 在此内联构造，避免与主文件形成运行时循环。
import type { Profile } from '../useCourseStore'
import { DEFAULT_GRADE, normalizeGrade } from '@/data/grades'
import { dayStamp } from './shared'
import type { SliceCreator } from './shared'

export interface ProfileSlice {
  profile: Profile
  updateProfile: (patch: Partial<Omit<Profile, 'id' | 'createdAt'>>) => void
}

export const createProfileSlice: SliceCreator<ProfileSlice> = (set) => ({
  profile: { id: 'main', name: '', avatar: '🐣', grade: DEFAULT_GRADE, createdAt: dayStamp() },
  updateProfile: (patch) =>
    set((s) => ({
      profile: {
        ...s.profile,
        ...patch,
        name: patch.name !== undefined ? patch.name.trim().slice(0, 12) : s.profile.name,
        avatar: patch.avatar !== undefined ? patch.avatar : s.profile.avatar,
        grade: patch.grade !== undefined ? normalizeGrade(patch.grade) : s.profile.grade,
      },
    })),
})
