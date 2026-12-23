import { useState, type FormEvent } from 'react'
import type { GameProps } from './Play'
import { Say } from './shared'

/** The host answers so that as many numbers as possible remain, so luck does not help. */
export function BinaryHunt({ onEnd }: GameProps) {
  const [lo, setLo] = useState(1)
  const [hi, setHi] = useState(1000)
  const [text, setText] = useState('')
  const [log, setLog] = useState<Array<{ g: number; more: boolean; left: number; before: number }>>([])
  const [won, setWon] = useState(false)
  const last = log.at(-1)

  const ask = (e: FormEvent) => {
    e.preventDefault()
    const g = Math.round(Number(text))
    if (!Number.isFinite(g) || g < lo || g > hi) return
    setText('')
    const before = hi - lo + 1
    if (before === 1) { setWon(true); return }
    const more = hi - g >= g - lo
    if (more) setLo(g + 1); else setHi(g - 1)
    setLog([...log, { g, more, left: more ? hi - g : g - lo, before }])
  }

  const asked = log.length + (won ? 1 : 0)
  return (
    <>
      <p className="lesson-count">I am thinking of a number from 1 to 1,000. I answer "higher" or "lower", and I never make it easy.</p>
      <div className="range" role="img" aria-label={`Numbers left: ${lo} to ${hi}`}>
        <div style={{ left: `${((lo - 1) / 1000) * 100}%`, width: `${Math.max(0.6, ((hi - lo + 1) / 1000) * 100)}%` }} />
      </div>
      <p className="range-text"><b>{lo}</b> to <b>{hi}</b>, {hi - lo + 1} {hi === lo ? 'number' : 'numbers'} left</p>
      {!won ? (
        <form className="ask" onSubmit={ask}>
          <label className="number"><span>Question {log.length + 1}: is it</span><input inputMode="numeric" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} placeholder={`${lo} to ${hi}`} /></label>
          <button className="btn btn-main" disabled={!text}>Ask</button>
        </form>
      ) : (
        <>
          <Say tone="good">It was {lo}. You needed {asked} questions.</Say>
          <button className="btn btn-main" onClick={() => onEnd(asked <= 10 ? 100 : 100 - (asked - 10) * 12)}>See score</button>
        </>
      )}
      {!won && last && <Say>{last.g}? {last.more ? 'Higher' : 'Lower'}. That question removed {Math.round((1 - last.left / last.before) * 100)}% of the numbers.</Say>}
      <ol className="asked">{log.map((l, i) => <li key={i}>{l.g}: {l.more ? 'higher' : 'lower'}, {l.left} left</li>)}</ol>
    </>
  )
}
