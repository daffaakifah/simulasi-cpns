import { useEffect, useState } from 'react'
import List from './List.jsx'
import Exam from './Exam.jsx'

function parseHash() {
  const m = /^#\/paket\/([^/?#]+)/.exec(window.location.hash)
  return m ? decodeURIComponent(m[1]) : null
}

export default function App() {
  const [id, setId] = useState(parseHash())
  useEffect(() => {
    const f = () => {
      setId(parseHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return <main className="wrap">{id ? <Exam key={id} id={id} /> : <List />}</main>
}
