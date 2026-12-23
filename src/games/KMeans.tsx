import { useCallback, useMemo, useRef, useState } from 'react'
import { gauss, hash, seeded } from '../random'
import type { GameProps } from './Play'
import { Canvas, Say, useFrames } from './shared'

type P = [number, number]
const W = 400, H = 320
const colors = ['#ff8a5c', '#6fa8ff', '#2ebe78', '#ffc61a', '#d98cff']

const near = (p: P, cs: P[]) => {
  let b = 0, d = Infinity
  cs.forEach((c, i) => { const e = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2; if (e < d) { d = e; b = i } })
  return [b, d] as const
}
const cost = (ps: P[], cs: P[]) => ps.reduce((s, p) => s + near(p, cs)[1], 0)
function means(ps: P[], cs: P[]): P[] {
  const sum = cs.map(() => [0, 0, 0])
  ps.forEach((p) => { const s = sum[near(p, cs)[0]]; s[0] += p[0]; s[1] += p[1]; s[2]++ })
  return cs.map((c, i) => (sum[i][2] ? [sum[i][0] / sum[i][2], sum[i][1] / sum[i][2]] : c))
}
function settle(ps: P[], cs: P[]) {
  for (let i = 0; i < 60; i++) cs = means(ps, cs)
  return cost(ps, cs)
}

function makePoints(k: number, seed: number) {
  const rnd = seeded(seed)
  const centres: P[] = []
  for (let tries = 0; centres.length < k && tries < 5000; tries++) {
    const c: P = [50 + rnd() * (W - 100), 50 + rnd() * (H - 100)]
    if (centres.every((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) > 92)) centres.push(c)
  }
  const points = centres.flatMap((c) => Array.from({ length: 26 + Math.floor(rnd() * 16) }, (): P => [
    Math.max(6, Math.min(W - 6, c[0] + 19 * gauss(rnd))), Math.max(6, Math.min(H - 6, c[1] + 19 * gauss(rnd)))]))
  let best = settle(points, centres)
  for (let r = 0; r < 25; r++) best = Math.min(best, settle(points, Array.from({ length: centres.length }, () => points[Math.floor(rnd() * points.length)])))
  return { points, best, k: centres.length }
}

export function KMeans({ onEnd }: GameProps) {
  const [seed] = useState(() => hash(String(Math.random())))
  const [round, setRound] = useState(0)
  const [cs, setCs] = useState<P[]>([])
  const [state, setState] = useState<'place' | 'run' | 'done'>('place')
  const [steps, setSteps] = useState(0)
  const [points, setPoints] = useState(0)
  const tick = useRef(0)
  const data = useMemo(() => makePoints(3 + round, seed + round), [round, seed])
  const J = cs.length === data.k ? cost(data.points, cs) : undefined
  const got = J === undefined ? 0 : Math.min(1, data.best / J)

  useFrames(state === 'run', () => {
    if (++tick.current % 28) return
    const n = means(data.points, cs)
    const moved = Math.max(...n.map((c, i) => Math.hypot(c[0] - cs[i][0], c[1] - cs[i][1])))
    setCs(n)
    if (moved < 0.3) { setState('done'); setPoints(points + Math.min(1, data.best / cost(data.points, n))) } else setSteps((s) => s + 1)
  })

  const draw = useCallback((c: CanvasRenderingContext2D) => {
    c.fillStyle = '#0f1a33'; c.fillRect(0, 0, W, H)
    const on = state !== 'place'
    data.points.forEach((p) => {
      c.fillStyle = on ? colors[near(p, cs)[0]] : '#c9d4ea'
      c.beginPath(); c.arc(p[0], p[1], 4, 0, 7); c.fill()
    })
    cs.forEach((p, i) => {
      c.fillStyle = colors[i]; c.strokeStyle = '#fff'; c.lineWidth = 3
      c.beginPath(); c.arc(p[0], p[1], 11, 0, 7); c.fill(); c.stroke()
    })
  }, [data, cs, state])

  return (
    <>
      <p className="lesson-count">Round {round + 1} of 3. Tap to place {data.k} centres, then let k-means move them.</p>
      <Canvas size={W} height={H} draw={draw} label="Scattered points in groups. Tap to place centres."
        onPoint={(x, y) => { if (state === 'place' && cs.length < data.k) setCs([...cs, [x, y]]) }} />
      {state === 'place' && <div className="row">
        <button className="btn btn-quiet" disabled={!cs.length} onClick={() => setCs(cs.slice(0, -1))}>Undo</button>
        <button className="btn btn-main" disabled={cs.length < data.k} onClick={() => setState('run')}>{cs.length < data.k ? `Place ${data.k - cs.length} more` : 'Run k-means'}</button>
      </div>}
      {state === 'run' && <Say>Moving. Step {steps + 1}.</Say>}
      {state === 'done' && <>
        <Say tone={got > 0.97 ? 'good' : 'bad'}>{got > 0.97 ? `The best grouping, after ${steps} ${steps === 1 ? 'step' : 'steps'}.` : `Stuck in a poor answer: the error is ${(1 / got).toFixed(1)} times the best one. Two centres share a group.`}</Say>
        <button className="btn btn-main" onClick={() => {
          if (round === 2) return onEnd((points / 3) * 100)
          setRound(round + 1); setCs([]); setSteps(0); setState('place')
        }}>{round === 2 ? 'See score' : 'Next round'}</button>
      </>}
    </>
  )
}
