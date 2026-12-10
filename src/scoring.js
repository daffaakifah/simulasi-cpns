export const LET = ['A', 'B', 'C', 'D', 'E']

export const itemPts = (it, a) => (a < 0 || a == null ? 0 : Number(it.pts[a]))
export const itemMax = (it) => Math.max(...it.pts.split('').map(Number))
export const bestIdx = (it) => it.pts.indexOf(String(itemMax(it)))

export const total = (sec, ans) => sec.items.reduce((t, it, i) => t + itemPts(it, ans[i]), 0)

/** Status: [kelas, teks]. Subtes dengan batas lolos: kompetitif / lolos / di bawah. Tanpa batas: target 80% / 60%. */
export function statusOf(sec, t) {
  if (sec.pass != null) {
    if (t >= sec.pass && t >= sec.target) return ['good', 'Di zona kompetitif']
    if (t >= sec.pass) return ['mid', 'Lolos batas, belum kompetitif']
    return ['bad', 'Di bawah batas lolos']
  }
  if (t >= sec.target) return ['good', 'Di atas target 80%']
  if (t >= 0.6 * sec.max) return ['mid', 'Perlu penguatan']
  return ['bad', 'Belum siap']
}

/** Persentase poin per aspek, terlemah dulu. */
export function aspekStats(sec, ans) {
  const m = new Map()
  sec.items.forEach((it, i) => {
    const r = m.get(it.aspek) || { aspek: it.aspek, got: 0, max: 0, n: 0 }
    r.got += itemPts(it, ans[i])
    r.max += itemMax(it)
    r.n += 1
    m.set(it.aspek, r)
  })
  return [...m.values()].map((r) => ({ ...r, pct: r.max ? Math.round((100 * r.got) / r.max) : 0 })).sort((a, b) => a.pct - b.pct)
}

export function mmss(s) {
  const neg = s < 0
  s = Math.abs(Math.round(s))
  return (neg ? '-' : '') + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
}
