import { useEffect, useRef, useState } from 'react'
import { idToken } from './account'
import { Rich } from './Rich'
import { blocks, inline } from './answer'

interface Turn { role: 'user' | 'assistant'; text: string }

// Asked once per visit. Without a key on the server the box stays hidden.
let ready: Promise<boolean> | undefined
const isReady = () => (ready ??= fetch('/api/ask').then((r) => (r.ok ? r.json() : null)).then((x) => x?.ready === true).catch(() => false))

const starters = ['Explain it more simply', 'Show me another example', 'Where is this used in real work?']

function Inline({ text }: { text: string }) {
  return inline(text).map((part, i) => (part.kind === 'bold' ? <b key={i}><Rich text={part.text} /></b> : part.kind === 'code' ? <code key={i}>{part.text}</code> : <Rich key={i} text={part.text} />))
}

function Answer({ text }: { text: string }) {
  return blocks(text).map((b, i) =>
    b.kind === 'code' ? <pre key={i} className="code">{b.text}</pre>
    : b.kind === 'list' ? <ul key={i}>{b.items.map((x, j) => <li key={j}><Inline text={x} /></li>)}</ul>
    : <p key={i}><Inline text={b.text} /></p>)
}

export function Ask({ stop }: { stop: string }) {
  const [on, setOn] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')
  const last = useRef<HTMLDivElement>(null)
  useEffect(() => { let here = true; isReady().then((r) => { if (here) setOn(r) }); return () => { here = false } }, [])
  useEffect(() => { if (turns.length) last.current?.scrollIntoView({ block: 'nearest' }) }, [turns, waiting, error])
  if (!on) return null

  const ask = async (question: string) => {
    const q = question.trim()
    if (!q || waiting) return
    const next: Turn[] = [...turns, { role: 'user', text: q }]
    setTurns(next); setText(''); setError(''); setWaiting(true)
    let answer = '', problem = 'You seem to be offline. Try again when you are connected.'
    try {
      const token = await idToken()
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify({ stop, turns: next.slice(-5) }) })
      const x = await r.json().catch(() => ({}))
      answer = r.ok ? x.answer ?? '' : ''
      problem = x.error ?? 'The tutor did not answer. Try again.'
    } catch { /* keep the offline message */ }
    setWaiting(false)
    if (answer) setTurns([...next, { role: 'assistant', text: answer }])
    else { setTurns(turns); setText(q); setError(problem) }
  }

  return (
    <section className="card ask-box">
      <h2>Ask a doubt</h2>
      <div className="chat" aria-live="polite">
        {turns.map((t, i) => (
          <div key={i} className={t.role === 'user' ? 'said said-you' : 'said'}>{t.role === 'user' ? <p>{t.text}</p> : <Answer text={t.text} />}</div>
        ))}
        {waiting && <p className="hint">Thinking</p>}
        {error && <p className="say-bad">{error}</p>}
        <div ref={last} />
      </div>
      {turns.length === 0 && !waiting && (
        <div className="starters">{starters.map((s) => <button key={s} className="btn btn-quiet" onClick={() => ask(s)}>{s}</button>)}</div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); ask(text) }}>
        <textarea rows={2} maxLength={500} value={text} aria-label="Your question" placeholder={turns.length ? 'Ask a follow-up' : 'What is not clear?'}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text) } }} />
        <button className="btn btn-main" disabled={waiting || !text.trim()}>Ask</button>
      </form>
      <p className="hint">An AI answers, through Groq, and it can be wrong. Check it against the lesson, and do not type personal details.</p>
    </section>
  )
}
