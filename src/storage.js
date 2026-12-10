// Progres tersimpan di localStorage per id paket. Semua akses dibungkus try/catch.
const KEY = (id) => 'cpns-sim:v1:' + id

export function loadProgress(id) {
  try {
    return JSON.parse(localStorage.getItem(KEY(id)) || 'null')
  } catch {
    return null
  }
}
export function saveProgress(id, data) {
  try {
    localStorage.setItem(KEY(id), JSON.stringify(data))
  } catch {
    /* penyimpanan tidak tersedia: aplikasi tetap berjalan tanpa simpan */
  }
}
export function clearProgress(id) {
  try {
    localStorage.removeItem(KEY(id))
  } catch {
    /* abaikan */
  }
}
/** Ringkasan progres untuk kartu daftar paket. */
export function progressSummary(id) {
  const d = loadProgress(id)
  if (!d) return null
  const secs = Object.values(d)
  const done = secs.filter((s) => s.phase === 'result').length
  const answered = secs.reduce((n, s) => n + (s.ans || []).filter((a) => a >= 0).length, 0)
  return { done, sections: secs.length, answered }
}
