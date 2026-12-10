import { useEffect, useRef, useState } from 'react'
import Section from './Section.jsx'
import { loadProgress, saveProgress, clearProgress } from './storage.js'
import { total, statusOf } from './scoring.js'

const url = (p) => import.meta.env.BASE_URL + p
const blank = (n) => ({ ans: Array(n).fill(-1), flag: Array(n).fill(false), elapsed: 0, cur: 0, phase: 'work', revealed: false })

function initState(pkg) {
  const saved = loadProgress(pkg.id) || {}
  const st = {}
  pkg.sections.forEach((s) => {
    const d = saved[s.id]
    const n = s.items.length
    st[s.id] = d && Array.isArray(d.ans) && d.ans.length === n ? { ...blank(n), ...d } : blank(n)
  })
  return st
}

export default function Exam({ id }) {
  const [pkg, setPkg] = useState(null)
  const [err, setErr] = useState('')
  const [st, setSt] = useState(null)
  const [act, setAct] = useState(null)
  const [wipe, setWipe] = useState(false)
  const ready = useRef(false)

  useEffect(() => {
    fetch(url('data/manifest.json'), { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('manifest HTTP ' + r.status))))
      .then((m) => {
        const e = m.packages.find((p) => p.id === id)
        if (!e) throw new Error('Paket "' + id + '" tidak ada di manifest.')
        return fetch(url(e.file), { cache: 'no-cache' })
      })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('paket HTTP ' + r.status))))
      .then((p) => {
        setPkg(p)
        setSt(initState(p))
        setAct(p.sections[0].id)
        ready.current = true
      })
      .catch((e) => setErr(e.message))
  }, [id])

  useEffect(() => {
    if (ready.current && st) saveProgress(id, st)
  }, [st, id])

  const update = (sid, fn) => setSt((s) => ({ ...s, [sid]: { ...s[sid], ...(typeof fn === 'function' ? fn(s[sid]) : fn) } }))

  if (err) return <><a className="back" href="#/">← Semua paket</a><p className="notice bad" role="alert">{err}</p></>
  if (!pkg || !st) return <p className="sub">Memuat paket...</p>

  const sec = pkg.sections.find((s) => s.id === act)
  const done = pkg.sections.filter((s) => st[s.id].phase === 'result')
  const skdIds = ['tkp', 'twk', 'tiu']
  const skd = skdIds.map((i) => pkg.sections.find((s) => s.id === i))
  const skdAll = skd.every((s) => s && st[s.id].phase === 'result')

  const resetAll = () => {
    clearProgress(id)
    setSt(initState({ ...pkg, id: id + '\u0000none' }))
    setWipe(false)
  }

  return (
    <>
      <a className="back" href="#/">← Semua paket</a>
      <header className="top">
        <h1>{pkg.title}</h1>
        <p className="sub">{pkg.description}</p>
        <div className="row">
          {!wipe ? (
            <button className="btn sm" onClick={() => setWipe(true)}>Hapus progres paket</button>
          ) : (
            <span className="confirm" role="alertdialog" aria-label="Konfirmasi hapus progres">
              Hapus semua jawaban dan hasil paket ini?
              <button className="btn sm danger" onClick={resetAll}>Ya, hapus</button>
              <button className="btn sm" onClick={() => setWipe(false)}>Batal</button>
            </span>
          )}
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="Bagian soal">
        {pkg.sections.map((s) => {
          const a = st[s.id].ans.filter((x) => x >= 0).length
          const r = st[s.id].phase === 'result'
          return (
            <button key={s.id} role="tab" className="tab" aria-selected={s.id === act} onClick={() => setAct(s.id)}>
              {s.label}
              <small>{s.items.length} soal, {r ? 'selesai' : `${a} / ${s.items.length} terjawab`}</small>
            </button>
          )
        })}
      </div>

      {done.length > 0 && (
        <section className="card recap" aria-label="Rekap simulasi">
          <h2 className="sec">Rekap simulasi</h2>
          <div className="tw">
            <table>
              <thead><tr><th>Bagian</th><th>Nilai</th><th>Batas</th><th>Status</th></tr></thead>
              <tbody>
                {done.map((s) => {
                  const t = total(s, st[s.id].ans)
                  const [k, txt] = statusOf(s, t)
                  return (
                    <tr key={s.id}>
                      <td>{s.label}</td>
                      <td>{t} / {s.max}</td>
                      <td>{s.pass == null ? 'tanpa batas resmi' : `min. ${s.pass}`}</td>
                      <td><span className={'tag ' + k}>{txt}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {skdAll && (() => {
            const sum = skd.reduce((a, s) => a + total(s, st[s.id].ans), 0)
            const ok = skd.every((s) => total(s, st[s.id].ans) >= s.pass)
            return (
              <p className="sub" style={{ marginTop: 10 }}>
                <strong>Total SKD simulasi: {sum} / 550.</strong>{' '}
                {ok ? 'Ketiga subtes melewati batas lolos.' : 'Ada subtes yang belum melewati batas lolos (TKP 166, TWK 65, TIU 80), jadi total tinggi tidak menolong.'}
              </p>
            )
          })()}
        </section>
      )}

      <Section key={sec.id} sec={sec} state={st[sec.id]} update={(fn) => update(sec.id, fn)} />
    </>
  )
}
