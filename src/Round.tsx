import { useEffect, useMemo, useRef, useState } from 'react'
import { Rich } from './Rich'
import { findQuestion } from './content'
import { isRight, type Question } from './parse'
import { shuffle } from './random'
import { play } from './sound'
import { addToReview, update } from './store'
import { clock, Cup } from './ui'

export interface Result {
  marks: boolean[]
  given: Array<string | string[]>
  mistakes: number
  bestCombo: number
  seconds: number
  finished: boolean
}

interface Props {
  questions: Question[]
  color: string
  /** practice: feedback after each question and three cups. exam: no feedback until the end. */
  mode: 'practice' | 'exam'
  cups?: number
  limit?: number
  onAnswer?: (q: Question, right: boolean) => void
  onEnd: (r: Result) => void
}

export function Round({ questions, color, mode, cups, limit, onAnswer, onEnd }: Props) {
  const [queue, setQueue] = useState(questions)
  const [at, setAt] = useState(0)
  const [given, setGiven] = useState<string | string[]>('')
  const [checked, setChecked] = useState<boolean | null>(null)
  const [combo, setCombo] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const log = useRef({ marks: [] as boolean[], given: [] as Array<string | string[]>, mistakes: 0, best: 0, start: Date.now(), done: false })
  const next = useRef<HTMLButtonElement>(null)

  const q = queue[at]
  const total = questions.length
  const solved = mode === 'exam' ? at : log.current.marks.length - log.current.mistakes
  const left = cups === undefined ? undefined : cups - log.current.mistakes

  const finish = (finished: boolean) => {
    const l = log.current
    if (l.done) return
    l.done = true
    update((p) => ({ bestCombo: Math.max(p.bestCombo, l.best) }))
    onEnd({ marks: l.marks, given: l.given, mistakes: l.mistakes, bestCombo: l.best, seconds: (Date.now() - l.start) / 1000, finished })
  }

  useEffect(() => {
    if (!limit) return
    const t = setInterval(() => {
      const s = (Date.now() - log.current.start) / 1000
      setSeconds(s)
      if (s >= limit) { clearInterval(t); finish(false) }
    }, 250)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit])

  useEffect(() => { if (checked !== null) next.current?.focus({ preventScroll: true }) }, [checked])

  const move = () => {
    if (left !== undefined && left <= 0) return finish(false)
    if (at + 1 >= queue.length) return finish(true)
    setAt(at + 1)
    setGiven('')
    setChecked(null)
    window.scrollTo(0, 0)
  }

  const check = (value: string | string[]) => {
    if (checked !== null) return
    const right = isRight(q, value)
    const l = log.current
    l.marks.push(right)
    l.given.push(value)
    if (!right) { l.mistakes++; addToReview(q.id) }
    onAnswer?.(q, right)
    if (mode === 'exam') {
      play('tap')
      if (at + 1 >= queue.length) return finish(true)
      setAt(at + 1)
      setGiven('')
      window.scrollTo(0, 0)
      return
    }
    setGiven(value)
    setChecked(right)
    play(right ? 'right' : 'wrong')
    if (right) {
      l.best = Math.max(l.best, combo + 1)
      setCombo(combo + 1)
    } else {
      setCombo(0)
      if (cups !== undefined) setQueue([...queue, q]) // it comes back at the end
      navigator.vibrate?.(60)
    }
  }

  const ready = q.kind === 'order' ? given.length === q.lines.length : !!given
  const from = findQuestion(q.id)?.place

  return (
    <div className="round" style={{ '--line': color } as React.CSSProperties}>
      <div className="round-top">
        <div className="rail" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={solved}>
          <div className="rail-done" style={{ width: `${(solved / total) * 100}%` }}><span className="rail-loco" /></div>
        </div>
        <div className="round-info">
          <span>{mode === 'exam' ? `Question ${at + 1} of ${total}` : `${queue.length - at} to go`}</span>
          {combo >= 3 && <span className="combo">{combo} in a row</span>}
          {limit && <span className={limit - seconds < 20 ? 'time time-low' : 'time'}>{clock(Math.max(0, limit - seconds))}</span>}
          {left !== undefined && (
            <span className="cups" role="img" aria-label={`${left} of ${cups} cups left`}>
              {Array.from({ length: cups! }, (_, i) => <Cup key={i} full={i < left} />)}
            </span>
          )}
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if (checked !== null) move(); else if (ready) check(given) }}>
        {mode !== 'practice' || cups === undefined ? from && <p className="round-from">{from.stop.title}</p> : null}
        <h2 className="prompt"><Rich text={q.prompt} /></h2>
        <Answer key={`${q.id}-${at}`} q={q} given={given} checked={checked} onChange={setGiven} />

        {checked !== null && (
          <div className={checked ? 'verdict verdict-right' : 'verdict verdict-wrong'} role="status">
            <strong>{checked ? 'Right' : 'Not quite'}</strong>
            {!checked && q.kind === 'number' && <p>The answer is {q.answer}.</p>}
            {!checked && q.kind === 'order' && <pre className="code">{q.lines.join('\n')}</pre>}
            <p><Rich text={q.why} /></p>
          </div>
        )}

        <div className="dock">
          {checked === null
            ? <button className="btn btn-main" disabled={!ready}>{mode === 'exam' ? 'Lock answer' : 'Check'}</button>
            : <button className="btn btn-main" ref={next}>{left === 0 ? 'See result' : 'Continue'}</button>}
        </div>
      </form>
    </div>
  )
}

function Answer({ q, given, checked, onChange }: {
  q: Question
  given: string | string[]
  checked: boolean | null
  onChange: (v: string | string[]) => void
}) {
  const options = useMemo(() => (q.kind === 'choice' ? shuffle([q.right, ...q.wrong]) : []), [q])
  const pool = useMemo(() => {
    if (q.kind !== 'order') return []
    let p = shuffle(q.lines.map((text, id) => ({ id, text })))
    if (p.every((l, i) => l.id === i)) p = [...p].reverse()
    return p
  }, [q])
  const [picked, setPicked] = useState<number[]>([])

  if (q.kind === 'choice') {
    return (
      <div className="options" role="radiogroup" aria-label="Answers">
        {options.map((o) => {
          const state = checked === null ? '' : o === q.right ? ' is-right' : o === given ? ' is-wrong' : ' is-off'
          return (
            <button type="button" role="radio" aria-checked={given === o} key={o} disabled={checked !== null}
              className={`option${given === o ? ' is-picked' : ''}${state}`} onClick={() => { onChange(o); play('tap') }}>
              <Rich text={o} />
            </button>
          )
        })}
      </div>
    )
  }

  if (q.kind === 'number') {
    return (
      <label className="number">
        <span>Your answer</span>
        <input inputMode="decimal" autoComplete="off" autoFocus value={given as string} disabled={checked !== null}
          onChange={(e) => onChange(e.target.value)} placeholder="Number or fraction" />
      </label>
    )
  }

  const change = (ids: number[]) => {
    setPicked(ids)
    onChange(ids.map((id) => q.lines[id]))
    play('tap')
  }
  const isCode = q.lines.some((l) => /^\s|[=(){}:;]|^SELECT|^FROM/.test(l))
  return (
    <div className={isCode ? 'order order-code' : 'order'}>
      <ol className="order-built" aria-label="Your order">
        {picked.map((id) => (
          <li key={id}><button type="button" disabled={checked !== null} onClick={() => change(picked.filter((x) => x !== id))}>{q.lines[id]}</button></li>
        ))}
        {picked.length < q.lines.length && <li className="order-slot">{picked.length ? 'Tap the next line' : 'Tap the lines below in the right order'}</li>}
      </ol>
      {checked === null && picked.length < q.lines.length && (
        <div className="order-pool">
          {pool.filter((l) => !picked.includes(l.id)).map((l) => (
            <button type="button" key={l.id} onClick={() => change([...picked, l.id])}>{isCode ? l.text.trimStart() : l.text}</button>
          ))}
        </div>
      )}
    </div>
  )
}
