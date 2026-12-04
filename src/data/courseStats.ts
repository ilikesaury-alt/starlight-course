// 首页卡片上的「规模数字」预计算常量 —— 零依赖、零数据 import。
//
// 为什么单独成文件：CourseEntries 是首页首屏组件，此前为了显示「7 单元 / 35 关 / 201 词」
// 等几个数字，静态 import 了 eng3a.ts(1592 行) / chinese.ts(2176 行) / bookWall.ts，
// 把整套课程数据拖进首屏 chunk。这些数字都是静态的，提在这里即可。
//
// ⚠️ 维护约定：教材数据增删改后这些数字会过期。courseStats.test.ts 会拿这里的常量
// 与数据模块实时计算结果逐一比对，不一致就红灯，强制同步 —— 所以不会悄悄脱钩。

export const COURSE_STATS = {
  /** 三年级英语（外研版）单元数 */
  eng3aUnits: 7,
  /** 三年级英语总关卡数 */
  eng3aLessons: 35,
  /** 三年级英语词数 */
  eng3aWords: 201,
  /** 语文（三年级上册）总课时数 */
  chineseLessons: 51,
  /** 绘本桥梁书馆：书单总数 / 可读数 */
  bookWallTotal: 14,
  bookWallAvailable: 4,
} as const
