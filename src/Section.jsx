import { useEffect, useState } from 'react'
import { LET, itemPts, bestIdx, total, statusOf, aspekStats, mmss } from './scoring.js'

export default function Section({ sec, state, update }) {
  const [paused, setPaused] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [wipe, setWipe] = useState(false)
  const n = sec.items.length
  const { ans, flag, cur, phase, elapsed, revealed } = state
  const working = phase === 'work'

  // Timer: hanya berjalan di bagian yang terbuka, saat mengerjakan dan tidak dijeda.
  useEffect(() => {
    if (!working || paused) return
    const t = setInterval(() => update((p) => ({ elapsed: p.elapsed + 1 })), 1000)
    return () => clearInterval(t)
  }, [working, paused]) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i) => update((p) => ({ ans: p.ans.map((a, k) => (k === p.cur ? (a === i ? -1 : i) : a)) }))
  const go = (k) => update({ cur: Math.max(0, Math.min(n - 1, k)) })
  const toggleFlag = () => update((p) => ({ flag: p.flag.map((f, k) => (k === p.cur ? !f : f)) }))

  // Keyboard: A-E / 1-5 memilih, panah kiri-kanan pindah soal, F menandai ragu.
  useEffect(() => {
    if (!working || paused || confirming) return
    const h = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      const i = 'abcde'.indexOf(k) >= 0 && k.length === 1 ? 'abcde'.indexOf(k) : '12345'.indexOf(k) >= 0 && k.length === 1 ? '12345'.indexOf(k) : -1
      if (i >= 0) pick(i)
      else if (e.key === 'ArrowRight') go(cur + 1)
      else if (e.key === 'ArrowLeft') go(cur - 1)
      else if (k === 'f') toggleFlag()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }) // dipasang ulang tiap render agar selalu memakai state terbaru

  const answered = ans.filter((a) => a >= 0).length
  const left = sec.budgetSec - elapsed

  if (phase === 'result') return <Result sec={sec} state={state} update={update} wipe={wipe} setWipe={setWipe} />

  const it = sec.items[cur]
  return (
    <section className="card" aria-label={`Soal ${sec.label}`}>
      <div className="bar">
        <div className="qno">{sec.label} · soal {cur + 1} dari {n} <span className="asp">{it.aspek}</span></div>
        <div className={'timer' + (left < 0 ? ' over' : '')} role="timer" aria-label="Sisa waktu">
          {left < 0 ? `lewat ${mmss(-left)}` : mmss(left)}
          <button className="btn sm" onClick={() => setPaused((p) => !p)}>{paused ? 'Lanjut' : 'Jeda'}</button>
        </div>
      </div>

      {paused ? (
        <div className="paused">
          <p><strong>Ujian dijeda.</strong> Soal disembunyikan selama jeda.</p>
          <button className="btn pri" onClick={() => setPaused(false)}>Lanjutkan</button>
        </div>
      ) : confirming ? (
        <div className="confirmbox" role="alertdialog" aria-label="Konfirmasi kirim jawaban">
          <h2 className="sec">Kirim jawaban {sec.label}?</h2>
          <p>{answered} dari {n} soal terjawab. {n - answered > 0 ? <strong>{n - answered} soal belum terjawab dan akan bernilai 0.</strong> : 'Semua soal terjawab.'}</p>
          {flag.some(Boolean) && <p className="sub">{flag.filter(Boolean).length} soal masih bertanda ragu.</p>}
          <div className="row">
            <button className="btn pri" onClick={() => { update({ phase: 'result' }); setConfirming(false) }}>Ya, kirim</button>
            <button className="btn" onClick={() => setConfirming(false)}>Kembali mengerjakan</button>
          </div>
        </div>
      ) : (
        <>
          <p className="qtext">{it.q}</p>
          <div className="opts" role="group" aria-label="Pilihan jawaban">
            {it.opts.map((o, i) => (
              <button key={i} className="opt" aria-pressed={ans[cur] === i} onClick={() => pick(i)}>
                <span className="ltr">{LET[i]}</span>
                <span>{o}</span>
              </button>
            ))}
          </div>
          <div className="row nav">
            <button className="btn" disabled={cur === 0} onClick={() => go(cur - 1)}>← Sebelumnya</button>
            <button className="btn" aria-pressed={flag[cur]} onClick={toggleFlag}>{flag[cur] ? '⚑ Ragu' : '⚐ Tandai ragu'}</button>
            <button className="btn" disabled={cur === n - 1} onClick={() => go(cur + 1)}>Berikutnya →</button>
          </div>
          <p className="hint">Pintasan: A–E memilih, ← → pindah soal, F tandai ragu. Klik pilihan yang sama untuk membatalkan.</p>
        </>
      )}

      <div className="sheet" aria-label="Lembar jawaban">
        <h3 className="sec">Lembar jawaban</h3>
        <div className="nums">
          {sec.items.map((_, k) => (
            <button key={k} className={'nb' + (ans[k] >= 0 ? ' done' : '') + (flag[k] ? ' flag' : '') + (k === cur ? ' cur' : '')}
              aria-label={`Soal ${k + 1}${ans[k] >= 0 ? ', terjawab ' + LET[ans[k]] : ', belum terjawab'}${flag[k] ? ', ragu' : ''}`}
              aria-current={k === cur ? 'true' : undefined} onClick={() => { setPaused(false); setConfirming(false); go(k) }}>
              {k + 1}
            </button>
          ))}
        </div>
        <div className="row">
          <span className="sub">{answered} / {n} terjawab</span>
          <button className="btn pri" data-act="ask" disabled={confirming} onClick={() => setConfirming(true)}>Kirim jawaban {sec.label}</button>
        </div>
      </div>
    </section>
  )
}

function Result({ sec, state, update, wipe, setWipe }) {
  const { ans, elapsed, revealed } = state
  const t = total(sec, ans)
  const [k, txt] = statusOf(sec, t)
  const stats = aspekStats(sec, ans)
  const weak = stats.slice(0, 2)
  const n = sec.items.length
  const best = sec.items.filter((it, i) => itemPts(it, ans[i]) === 5).length
  const fresh = () => update({ ans: Array(n).fill(-1), flag: Array(n).fill(false), elapsed: 0, cur: 0, phase: 'work', revealed: false })

  return (
    <section className="card" aria-label={`Hasil ${sec.label}`}>
      <div className="score">
        <div>
          <div className="big" data-testid="score">{t}</div>
          <div className="sub">dari {sec.max} poin {sec.label}</div>
        </div>
        <div>
          <span className={'tag ' + k}>{txt}</span>
          <p className="sub">{best} dari {n} soal bernilai 5. Waktu terpakai {mmss(elapsed)} dari anggaran {mmss(sec.budgetSec)}.</p>
          <p className="sub">{sec.pass != null ? `Batas lolos ${sec.pass}, target ${sec.target}.` : `Tanpa batas lolos resmi, target ${sec.target} (80%).`}</p>
        </div>
      </div>
      <h3 className="sec">Evaluasi per aspek</h3>
      <div className="tw">
        <table>
          <thead><tr><th>Aspek</th><th>Soal</th><th>Poin</th><th>Capaian</th></tr></thead>
          <tbody>
            {stats.map((r) => (
              <tr key={r.aspek}>
                <td>{r.aspek}</td><td>{r.n}</td><td>{r.got} / {r.max}</td>
                <td><span className="meter" aria-hidden="true"><i style={{ width: r.pct + '%' }} /></span> {r.pct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="next"><strong>Fokus berikutnya:</strong> {weak.map((w) => w.aspek).join(' dan ')}. {sec.tip}</p>
      <div className="row">
        {!revealed && <button className="btn pri" data-act="reveal" onClick={() => update({ revealed: true })}>Tampilkan kunci dan pembahasan</button>}
        {!wipe ? (
          <button className="btn" onClick={() => setWipe(true)}>Ulangi {sec.label}</button>
        ) : (
          <span className="confirm" role="alertdialog">Hapus hasil dan mulai ulang {sec.label}?
            <button className="btn sm danger" onClick={() => { fresh(); setWipe(false) }}>Ya, ulangi</button>
            <button className="btn sm" onClick={() => setWipe(false)}>Batal</button>
          </span>
        )}
      </div>
      {revealed && (
        <div className="review">
          <h3 className="sec">Kunci dan pembahasan</h3>
          {sec.items.map((it, i) => {
            const b = bestIdx(it)
            const tkp = it.pts.split('').some((c) => c !== '0' && c !== '5')
            return (
              <article className="rq" key={i}>
                <p className="qno">Soal {i + 1} · {it.aspek} · <strong>{itemPts(it, ans[i])} poin</strong>{ans[i] < 0 && ' (tidak dijawab)'}</p>
                <p className="qtext">{it.q}</p>
                <ul className="ro">
                  {it.opts.map((o, j) => (
                    <li key={j} className={(j === b ? 'best ' : '') + (j === ans[i] ? 'mine' : '')}>
                      <span className="ltr">{LET[j]}</span> {o}
                      {tkp && <em className="pt"> ({it.pts[j]} poin)</em>}
                      {j === b && <strong className="chk"> ✓ kunci</strong>}
                      {j === ans[i] && <span className="chk"> ← jawaban Anda</span>}
                    </li>
                  ))}
                </ul>
                <p className="exp"><strong>Pembahasan:</strong> {it.exp}</p>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
