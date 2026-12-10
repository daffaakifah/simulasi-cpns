import { useEffect, useMemo, useState } from 'react'
import { progressSummary } from './storage.js'

const url = (p) => import.meta.env.BASE_URL + p

export default function List() {
  const [man, setMan] = useState(null)
  const [err, setErr] = useState('')
  const [tag, setTag] = useState('Semua')

  useEffect(() => {
    fetch(url('data/manifest.json'), { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(setMan)
      .catch((e) => setErr('Gagal memuat daftar paket: ' + e.message))
  }, [])

  const pkgs = useMemo(() => (man ? [...man.packages].sort((a, b) => (b.updated || '').localeCompare(a.updated || '')) : []), [man])
  const tags = useMemo(() => ['Semua', ...new Set(pkgs.flatMap((p) => p.tags || []))], [pkgs])
  const shown = pkgs.filter((p) => tag === 'Semua' || (p.tags || []).includes(tag))

  return (
    <>
      <header className="top">
        <h1>Simulasi CPNS</h1>
        <p className="sub">Latihan SKD dan SKB. Pilih paket, kerjakan per bagian, lalu buka kunci dan pembahasan setelah selesai.</p>
      </header>
      {err && <p className="notice bad" role="alert">{err}</p>}
      {!man && !err && <p className="sub">Memuat paket...</p>}
      {man && (
        <>
          <div className="chips" role="group" aria-label="Filter paket">
            {tags.map((t) => (
              <button key={t} className="chip" aria-pressed={t === tag} onClick={() => setTag(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="grid">
            {shown.map((p) => {
              const pr = progressSummary(p.id)
              return (
                <article className="card pkg" key={p.id}>
                  <div className="tags">{(p.tags || []).map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                  <h2>{p.title}</h2>
                  <p className="sub">{p.description}</p>
                  <p className="meta">{Object.entries(p.counts).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(' · ')}</p>
                  <p className="meta">Diperbarui {p.updated}</p>
                  {pr && <p className="meta prog">{pr.done} dari {pr.sections} bagian selesai, {pr.answered} soal terjawab</p>}
                  <a className="btn pri" href={`#/paket/${encodeURIComponent(p.id)}`}>{pr ? 'Lanjutkan' : 'Mulai'}</a>
                </article>
              )
            })}
          </div>
          {shown.length === 0 && <p className="sub">Belum ada paket untuk filter ini.</p>}
        </>
      )}
    </>
  )
}
