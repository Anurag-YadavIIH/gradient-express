import { useEffect, useRef, useState } from 'react'
import { play } from '../sound'
import type { GameProps } from './Play'

const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
const openers = ['(', '[', '{']
const closer = (o: string) => ({ '(': ')', '[': ']', '{': '}' })[o]!
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

type Move = 'push' | 'pop' | 'broken'

function nextChar(stack: string[]): string {
  if (!stack.length) return Math.random() < 0.12 ? closer(any(openers)) : any(openers)
  const r = Math.random()
  if (r < 0.14) return closer(any(openers.filter((o) => o !== stack.at(-1))))
  return r < 0.14 + 0.14 * stack.length + 0.18 ? closer(stack.at(-1)!) : any(openers)
}

const correct = (c: string, stack: string[]): Move => (!pairs[c] ? 'push' : stack.at(-1) === pairs[c] ? 'pop' : 'broken')

const TIME = 45

export function Brackets({ onEnd }: GameProps) {
  const [on, setOn] = useState(false)
  const [stack, setStack] = useState<string[]>([])
  const [char, setChar] = useState('(')
  const [right, setRight] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [left, setLeft] = useState(TIME)
  const [flash, setFlash] = useState<'good' | 'bad' | ''>('')
  const tally = useRef({ right: 0, wrong: 0 })

  useEffect(() => {
    if (!on) return
    const start = Date.now()
    const t = setInterval(() => {
      const s = TIME - (Date.now() - start) / 1000
      setLeft(Math.max(0, s))
      if (s <= 0) { clearInterval(t); onEnd((tally.current.right - 2 * tally.current.wrong) * 2.5) }
    }, 100)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on])

  const move = (m: Move) => {
    const want = correct(char, stack)
    const ok = m === want
    if (ok) { tally.current.right++; setRight(right + 1); play('tap') } else { tally.current.wrong++; setWrong(wrong + 1); play('wrong') }
    setFlash(ok ? 'good' : 'bad')
    const s = want === 'push' ? [...stack, char] : want === 'pop' ? stack.slice(0, -1) : []
    setStack(s)
    setChar(nextChar(s))
  }

  if (!on) {
    return (
      <>
        <ul className="rules">
          <li><b>Push</b> an opening bracket.</li>
          <li><b>Pop</b> if the closing bracket matches the top of the stack.</li>
          <li><b>Broken</b> if it does not match. The stack is then cleared.</li>
        </ul>
        <button className="btn btn-main" onClick={() => setOn(true)}>Start, 45 seconds</button>
      </>
    )
  }
  return (
    <>
      <p className="lesson-count">{right} right, {wrong} wrong. {Math.ceil(left)} seconds left.</p>
      <div className={`bracket ${flash}`} aria-live="assertive">{char}</div>
      <div className="stack" aria-label={`Stack, top first: ${[...stack].reverse().join(' ') || 'empty'}`}>
        {stack.length ? [...stack].reverse().slice(0, 6).map((c, i) => <span key={stack.length - i}>{c}</span>) : <em>Stack is empty</em>}
      </div>
      <div className="row three">
        <button className="btn btn-main" onClick={() => move('push')}>Push</button>
        <button className="btn btn-main" onClick={() => move('pop')}>Pop</button>
        <button className="btn btn-main" onClick={() => move('broken')}>Broken</button>
      </div>
    </>
  )
}
