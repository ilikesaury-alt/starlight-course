#!/usr/bin/env node
// 生成 src/data/lessonIndex.ts —— 首屏用的轻量课目录。
//
// 为什么需要它：store 与 TodayTasks 为了「迁移旧数据补课号」和「继续学 · 第 N 课」
// 静态 import 了 starlight / chinese / eng3a 三套完整教材（含单词、句子、题目），
// 把整套课程塞进首屏 chunk（实测 +125KB gzip）。这里只抽出真正需要的几个字段：
// 单元 slug、课号、显示文案、跳转路径 —— 一个几十 KB 的静态索引。
//
// 用法：node scripts/gen-lesson-index.mjs
// ⚠️ 教材数据增删改后必须重跑；lessonIndex.test.ts 会逐项比对，不一致即红灯。

import { build } from 'esbuild'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = process.cwd()
const OUT = mkdtempSync(join(tmpdir(), 'lesson-index-'))
const ENTRY = join(OUT, 'entry.ts')
const BUNDLE = join(OUT, 'bundle.mjs')

writeFileSync(
  ENTRY,
  `import { modules } from '@/data/starlight'
import { chineseUnits } from '@/data/chinese'
import { eng3aUnits } from '@/data/eng3a'

export function collect() {
  return {
    starlightLessonIds: Object.fromEntries(modules.map((m) => [m.slug, m.lessons.map((l) => l.id)])),
    starlight: modules.flatMap((m) =>
      m.lessons.map((l) => ({
        unitSlug: m.slug,
        lessonId: l.id,
        label: \`Lesson \${l.id} · \${l.title}\`,
        path: \`/preview/\${m.slug}/\${l.id}\`,
      })),
    ),
    chinese: chineseUnits.flatMap((u) =>
      u.lessons.map((l) => ({
        unitSlug: u.slug,
        lessonId: 0,
        lessonSlug: l.slug,
        label: \`\${u.title} · \${l.title}\`,
        path: \`/chinese/\${u.slug}/\${l.slug}\`,
      })),
    ),
    eng3a: eng3aUnits.flatMap((u) =>
      u.lessons.map((l) => ({
        unitSlug: u.slug,
        lessonId: l.id,
        lessonSlug: l.slug,
        label: \`\${u.title} · 第 \${l.id} 课 \${l.title}\`,
        path: \`/eng3a/\${u.slug}/\${l.slug}\`,
      })),
    ),
  }
}
`,
)

try {
  await build({
    entryPoints: [ENTRY],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    outfile: BUNDLE,
    alias: { '@': join(ROOT, 'src') },
    // eng3a.ts 用 import.meta.glob 做图片映射（Vite 专有）；索引不关心图片，
    // 给 node 侧一个空实现就能把课程标题/课号取出来。
    define: { 'import.meta.glob': 'globalThis.__viteGlobStub' },
    banner: { js: 'globalThis.__viteGlobStub = () => ({});' },
    logLevel: 'silent',
  })
  const { collect } = await import(pathToFileURL(BUNDLE).href)
  const data = collect()
  // 每条课压缩成一行：索引要小，可读性由单测保证（与教材逐项比对）。
  const idsJson =
    '{\n' +
    Object.entries(data.starlightLessonIds)
      .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
      .join(',\n') +
    '\n}'
  const listJson = (arr) =>
    arr.length ? '[\n' + arr.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n]' : '[]'

  const out = `// 本文件由 scripts/gen-lesson-index.mjs 生成 —— 不要手改。
// 教材数据增删改后重跑：node scripts/gen-lesson-index.mjs
// ⚠️ lessonIndex.test.ts 会拿它与教材数据源逐项比对，不一致即红灯。

/** 首屏只需要课号/标题/路径，不需要整份教材（单词、句子、题目）。 */
export interface LessonRef {
  unitSlug: string
  lessonId: number
  /** chinese / eng3a 的课级 key；预备级按 unitSlug + lessonId 判定 */
  lessonSlug?: string
  /** 完整的「继续学」文案，与 TodayTasks 原有拼接口径一致 */
  label: string
  path: string
}

/** 预备级：单元 slug → 该单元全部课号（迁移旧数据用） */
export const STARLIGHT_LESSON_IDS: Record<string, number[]> = ${idsJson}

/** 预备级「继续学」的有序课目录 */
export const STARLIGHT_LESSONS: LessonRef[] = ${listJson(data.starlight)}

/** 语文「继续学」的有序课目录 */
export const CHINESE_LESSONS: LessonRef[] = ${listJson(data.chinese)}

/** 英语 3A「继续学」的有序课目录 */
export const ENG3A_LESSONS: LessonRef[] = ${listJson(data.eng3a)}
`

  const target = resolve(ROOT, 'src/data/lessonIndex.ts')
  writeFileSync(target, out, 'utf8')
  const count = data.starlight.length + data.chinese.length + data.eng3a.length
  console.log(`generated ${target} (${count} lesson refs)`)
} finally {
  rmSync(OUT, { recursive: true, force: true })
}
