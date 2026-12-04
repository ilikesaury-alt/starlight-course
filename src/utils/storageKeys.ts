// localStorage key 注册表（单一真源）—— 零依赖、不 import 任何运行模块。
//
// 背景：10 个 key 散落 9 个模块，三种命名风格（starlight-* / starlight.* / pvz*）。
// 集中登记只为「看得见、可审计」，**绝不改任何 key 的字面量**（改名即丢用户数据），
// 也绝不用前缀扫描（starlight- 与 starlight. 会各扫一半，pvz* 会漏）。
// backup=true 的三个是用户数据，纳入备份；其余是设备偏好/引擎开关，不备份。

export interface StorageKeyMeta {
  key: string
  /** 是否纳入备份导出/导入（用户数据） */
  backup: boolean
  /** 值形态，供备份校验用 */
  type: 'json-array' | 'persist-envelope' | 'string'
}

export const STORAGE_KEYS = {
  // store 自己管理的整份进度（zustand persist 的 name）
  course: { key: 'starlight-course', backup: false, type: 'persist-envelope' },
  // 设备/视图偏好 —— 不备份
  homeLevel: { key: 'starlight-home-level', backup: false, type: 'string' },
  viewMode: { key: 'starlight-view-mode', backup: false, type: 'string' },
  // 用户数据 —— 纳入备份
  mathWrong: { key: 'starlight-math-wrong', backup: true, type: 'json-array' },
  wordGuardBank: { key: 'starlight-wordguard-bank', backup: true, type: 'json-array' },
  wordGuardStats: { key: 'starlight-wordguard-stats', backup: true, type: 'json-array' },
  // 引擎开关/网络缓存 —— 不备份（恢复后不 reload 不生效，且属设备配置）
  edgeNeuralEnabled: { key: 'starlight.edgeneural.enabled', backup: false, type: 'string' },
  edgeTtsEnabled: { key: 'starlight.edgetts.enabled', backup: false, type: 'string' },
  kokoroEnabled: { key: 'starlight.kokoro.enabled', backup: false, type: 'string' },
  kokoroHost: { key: 'starlight.kokoro.host', backup: false, type: 'string' },
  debugAudio: { key: 'starlight.debug.audio', backup: false, type: 'string' },
} as const satisfies Record<string, StorageKeyMeta>

/** 纳入备份的 key 的逻辑名 → 原生 key（备份信封里只存逻辑名，不存原始 key） */
export const BACKUP_EXTRA_KEYS = {
  mathWrong: STORAGE_KEYS.mathWrong.key,
  wordGuardBank: STORAGE_KEYS.wordGuardBank.key,
  wordGuardStats: STORAGE_KEYS.wordGuardStats.key,
} as const

export type BackupExtraName = keyof typeof BACKUP_EXTRA_KEYS
