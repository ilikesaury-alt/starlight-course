// 统一洗牌：Fisher–Yates，不修改原数组。
// 曾有四份各自实现（dictation / mathPractice / wordGuard / bookQuiz），
// 其中 bookQuiz 用 sort(() => Math.random() - 0.5) 是**有偏洗牌**
// （比较器不满足传递性，元素落到各位置概率不均），会悄悄改变出题分布。
// 统一到这里；需要可复现的调用方传自己的随机源 rnd。

export type Rng = () => number

/** 用给定随机源洗牌（0..1），不修改原数组。 */
export function shuffleWith<T>(list: readonly T[], rnd: Rng): T[] {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** 默认用 Math.random 洗牌。 */
export function shuffle<T>(list: readonly T[]): T[] {
  return shuffleWith(list, Math.random)
}
