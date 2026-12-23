import { useCallback, useMemo, useState } from 'react'
import { gauss, hash, seeded, shuffle } from '../random'
import type { GameProps } from './Play'
import { Canvas, Say } from './shared'

const N = 128

interface Kernel { name: string; k: number[][]; div?: number; offset?: number; why: string }

const kernels: Kernel[] = [
  { name: 'Box blur', k: Array.from({ length: 5 }, () => [1, 1, 1, 1, 1]), div: 25, why: 'Everything is soft. The weights are equal and add to 1.' },
  { name: 'Sharpen', k: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], why: 'Edges and noise pop out, but the picture keeps its brightness: the weights add to 1.' },
  { name: 'Sobel x', k: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], offset: 128, why: 'Only left-to-right changes remain, so upright edges are strong and level ones vanish.' },
  { name: 'Sobel y', k: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]], offset: 128, why: 'Only top-to-bottom changes remain, so level edges are strong and upright ones vanish.' },
  { name: 'Laplacian', k: [[0, 1, 0], [1, -4, 1], [0, 1, 0]], offset: 128, why: 'A thin double line on every edge, in every direction. Flat areas are grey because the weights add to 0.' },
  { name: 'Emboss', k: [[-2, -1, 0], [-1, 1, 1], [0, 1, 2]], why: 'It looks lit from one corner. The weights add to 1, so brightness survives.' },
  { name: 'Motion blur', k: Array.from({ length: 9 }, (_, y) => Array.from({ length: 9 }, (_, x) => (y === 4 ? 1 : 0) * (x >= 0 ? 1 : 0))), div: 9, why: 'Smeared sideways only. Level edges stay sharp, upright ones do not.' },
]

/** A small street scene with upright, level, slanted and round edges. */
function makePicture(seed: number) {
  const rnd = seeded(seed)
  const g = new Float32Array(N * N).fill(70)
  const rect = (x: number, y: number, w: number, h: number, v: number) => {
    for (let j = Math.max(0, y); j < Math.min(N, y + h); j++) for (let i = Math.max(0, x); i < Math.min(N, x + w); i++) g[j * N + i] = v
  }
  const r = (a: number, b: number) => Math.floor(a + rnd() * (b - a))
  const mx = r(85, 108), my = r(18, 30), mr = r(9, 14)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.hypot(i - mx, j - my) < mr) g[j * N + i] = 230
  let x = 4
  while (x < 112) {
    const w = r(20, 34), h = r(38, 78), v = r(110, 200)
    rect(x, N - 16 - h, w, h, v)
    for (let j = N - 10 - h; j < N - 24; j += 11) for (let i = x + 4; i < x + w - 5; i += 9) rect(i, j, 5, 6, v > 150 ? 50 : 235)
    x += w + r(3, 9)
  }
  rect(0, N - 16, N, 16, 35)
  rect(0, N - 9, N, 2, 220)
  for (let i = 0; i < g.length; i++) g[i] += 3 * gauss(rnd)
  return g
}

function filter(g: Float32Array, { k, div = 1, offset = 0 }: Kernel) {
  const out = new Float32Array(N * N)
  const h = k.length >> 1
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0
    for (let j = -h; j <= h; j++) for (let i = -h; i <= h; i++) {
      const w = k[j + h][i + h]
      if (w) s += w * g[Math.min(N - 1, Math.max(0, y + j)) * N + Math.min(N - 1, Math.max(0, x + i))]
    }
    out[y * N + x] = s / div + offset
  }
  return out
}

const paint = (g: Float32Array) => (c: CanvasRenderingContext2D) => {
  const img = new ImageData(N, N)
  g.forEach((v, i) => img.data.set([v, v, v, 255], i * 4))
  const off = new OffscreenCanvas(N, N)
  off.getContext('2d')!.putImageData(img, 0, 0)
  c.imageSmoothingEnabled = false
  c.drawImage(off, 0, 0, 256, 256)
}

const rounds = 6

export function KernelMatch({ onEnd }: GameProps) {
  const [seed] = useState(() => hash(String(Math.random())))
  const [order] = useState(() => shuffle(kernels).slice(0, rounds))
  const [round, setRound] = useState(0)
  const [right, setRight] = useState(0)
  const [pick, setPick] = useState<Kernel>()
  const answer = order[round]
  const options = useMemo(() => shuffle([answer, ...shuffle(kernels.filter((k) => k !== answer)).slice(0, 3)]), [answer])
  const picture = useMemo(() => makePicture(seed + round), [seed, round])
  const before = useCallback((c: CanvasRenderingContext2D) => paint(picture)(c), [picture])
  const after = useCallback((c: CanvasRenderingContext2D) => paint(filter(picture, answer))(c), [picture, answer])

  return (
    <>
      <p className="lesson-count">Picture {round + 1} of {rounds}. Which kernel turned the left one into the right one?</p>
      <div className="pair"><Canvas size={256} draw={before} label="Original picture of a street at night" /><Canvas size={256} draw={after} label="The same picture after a filter" /></div>
      <div className="kernels">
        {options.map((o) => {
          const state = !pick ? '' : o === answer ? ' is-right' : o === pick ? ' is-wrong' : ' is-off'
          return (
            <button key={o.name} disabled={!!pick} className={`option kernel${state}`} onClick={() => { setPick(o); if (o === answer) setRight(right + 1) }}>
              {o.k.length <= 5
                ? <span className="grid" style={{ gridTemplateColumns: `repeat(${o.k.length}, 1fr)` }}>{o.k.flat().map((v, i) => <i key={i}>{v}</i>)}</span>
                : <span className="grid-note">9 ones in a row</span>}
              <b>{pick ? o.name : o.div ? `divided by ${o.div}` : ' '}</b>
            </button>
          )
        })}
      </div>
      {pick && <>
        <Say tone={pick === answer ? 'good' : 'bad'}>{answer.name}. {answer.why}</Say>
        <button className="btn btn-main" onClick={() => { if (round === rounds - 1) return onEnd((right / rounds) * 100); setRound(round + 1); setPick(undefined) }}>{round === rounds - 1 ? 'See score' : 'Next picture'}</button>
      </>}
    </>
  )
}
