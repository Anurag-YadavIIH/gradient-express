import { useCallback, useRef, useState } from 'react'
import type { GameProps } from './Play'
import { Canvas, Say, Slider, useFrames } from './shared'

const W = 400, H = 260

interface Hill { text: string; f: (x: number) => number; d: (x: number) => number; start: number; goal: number; top: number; steps: number; momentum: boolean; max: number }

const wavy = (x: number) => 0.12 * (x - 1.6) ** 2 + 0.42 * Math.cos(2.6 * x) + 0.45
const hills: Hill[] = [
  { text: 'A gentle bowl. Reach the flag in 10 steps or fewer.', f: (x) => 0.5 * x * x, d: (x) => x, start: -2.6, goal: 0, top: 3.8, steps: 10, momentum: false, max: 2.5 },
  { text: 'A steep bowl with 5 times the curvature. The old rate may throw you out.', f: (x) => 2.5 * x * x, d: (x) => 5 * x, start: -2.4, goal: 0, top: 16, steps: 10, momentum: false, max: 1 },
  { text: 'Two dips on the way. Use momentum to roll through to the deepest valley. You have 80 steps.', f: wavy, d: (x) => 0.24 * (x - 1.6) - 1.092 * Math.sin(2.6 * x), start: -2.8, goal: 1.235, top: 3, steps: 80, momentum: true, max: 0.5 },
]

export function GradientRide({ onEnd }: GameProps) {
  const [round, setRound] = useState(0)
  const [rate, setRate] = useState(0.1)
  const [beta, setBeta] = useState(0)
  const [path, setPath] = useState<number[]>([hills[0].start])
  const [running, setRunning] = useState(false)
  const [tries, setTries] = useState(0)
  const [state, setState] = useState<'ready' | 'won' | 'lost' | 'out'>('ready')
  const [points, setPoints] = useState(0)
  const v = useRef(0)
  const tick = useRef(0)
  const hill = hills[round]

  useFrames(running, () => {
    if (++tick.current % (hill.steps > 20 ? 4 : 18)) return
    const x = path.at(-1)!
    v.current = beta * v.current + hill.d(x)
    const nx = x - rate * v.current
    const all = [...path, nx]
    setPath(all)
    const stop = (s: 'won' | 'lost' | 'out') => {
      setRunning(false)
      setState(s)
      if (s === 'won') setPoints(points + Math.max(10, 34 - 6 * tries))
    }
    if (Math.abs(nx) > 3.4) return stop('out')
    const settled = Math.abs(nx - hill.goal) < 0.08 && Math.abs(rate * v.current) < 0.08
    if (settled) return stop('won')
    if (all.length > hill.steps) stop('lost')
  })

  const draw = useCallback((c: CanvasRenderingContext2D) => {
    const X = (x: number) => ((x + 3.2) / 6.4) * W
    const Y = (y: number) => H - 30 - (y / hill.top) * (H - 60)
    const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0f1a33'); sky.addColorStop(1, '#23345f')
    c.fillStyle = sky; c.fillRect(0, 0, W, H)
    c.beginPath(); c.moveTo(0, H)
    for (let px = 0; px <= W; px += 2) c.lineTo(px, Y(hill.f((px / W) * 6.4 - 3.2)))
    c.lineTo(W, H); c.closePath(); c.fillStyle = '#12714a'; c.fill()
    c.beginPath()
    for (let px = 0; px <= W; px += 2) c.lineTo(px, Y(hill.f((px / W) * 6.4 - 3.2)))
    c.strokeStyle = '#ffc61a'; c.lineWidth = 3; c.stroke()
    const gx = X(hill.goal), gy = Y(hill.f(hill.goal))
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx, gy - 38); c.stroke()
    c.fillStyle = '#ff5a5a'; c.beginPath(); c.moveTo(gx, gy - 38); c.lineTo(gx + 18, gy - 31); c.lineTo(gx, gy - 24); c.fill()
    c.fillStyle = 'rgba(255,255,255,.4)'
    path.slice(0, -1).forEach((x) => { c.beginPath(); c.arc(X(x), Y(hill.f(x)) - 6, 3, 0, 7); c.fill() })
    const x = path.at(-1)!
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X(x), Math.max(10, Y(hill.f(x)) - 9), 9, 0, 7); c.fill()
  }, [hill, path])

  const reset = () => { v.current = 0; tick.current = 0; setPath([hill.start]); setState('ready') }

  return (
    <>
      <p className="lesson-count">Hill {round + 1} of 3. {hill.text}</p>
      <Canvas size={W} height={H} draw={draw} label="A hill with a ball and a flag at the lowest point" />
      <Slider label="Learning rate" value={rate} min={0.01} max={hill.max} step={0.01} onChange={(x) => { if (!running) { setRate(x); if (state !== 'ready' && state !== 'won') reset() } }} show={rate.toFixed(2)} />
      {hill.momentum && <Slider label="Momentum" value={beta} min={0} max={0.99} step={0.01} onChange={(x) => { if (!running) { setBeta(x); if (state !== 'ready' && state !== 'won') reset() } }} show={beta.toFixed(2)} />}
      <Say tone={state === 'won' ? 'good' : state === 'ready' ? undefined : 'bad'}>
        {state === 'ready' && `Step ${path.length - 1} of ${hill.steps}`}
        {state === 'won' && `You reached the flag in ${path.length - 1} steps.`}
        {state === 'lost' && (Math.abs(path.at(-1)! - hill.goal) < 0.6 ? 'Close, but not settled in time. Adjust the rate.' : hill.momentum ? 'Stuck in a smaller dip. More momentum carries you through.' : 'Too slow. Try a larger rate.')}
        {state === 'out' && 'It overshot and flew off. The rate is too high.'}
      </Say>
      {state === 'won'
        ? <button className="btn btn-main" onClick={() => {
            if (round === 2) return onEnd(points)
            const h = hills[round + 1]
            v.current = 0; tick.current = 0
            setRound(round + 1); setPath([h.start]); setRate(Math.min(rate, h.max)); setBeta(0); setTries(0); setState('ready')
          }}>{round === 2 ? 'See score' : 'Next hill'}</button>
        : <div className="row">
            <button className="btn btn-main" disabled={running} onClick={() => { if (state !== 'ready') { reset(); } setTries(state === 'ready' && tries === 0 ? 0 : tries + 1); setRunning(true) }}>{state === 'ready' ? 'Release the ball' : 'Try again'}</button>
            {tries >= 3 && !running && <button className="btn btn-quiet" onClick={() => {
              if (round === 2) return onEnd(points)
              const h = hills[round + 1]
              v.current = 0; tick.current = 0
              setRound(round + 1); setPath([h.start]); setRate(0.1); setBeta(0); setTries(0); setState('ready')
            }}>Skip</button>}
          </div>}
    </>
  )
}
