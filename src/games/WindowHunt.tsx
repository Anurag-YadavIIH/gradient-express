import { useCallback, useMemo, useState } from 'react'
import { gauss, hash, seeded } from '../random'
import type { GameProps } from './Play'
import { Canvas, Say, Slider } from './shared'

const N = 200

const cases = [
  { where: 'liver', ask: 'A spot in the liver, about 35 HU darker than its surroundings.', tip: 'Try a level near 60 and a narrow width, about 120.' },
  { where: 'lung', ask: 'A small nodule in one lung. Lung tissue is mostly air, near -800 HU.', tip: 'Try a level near -600 and a width of about 800.' },
  { where: 'bone', ask: 'A dark defect inside the spine. Bone is above 600 HU.', tip: 'Try a level near 700 and a width of about 600.' },
] as const

/** A simplified chest slice in Hounsfield units. */
function makeSlice(kind: (typeof cases)[number]['where'], seed: number) {
  const rnd = seeded(seed)
  const hu = new Float32Array(N * N)
  const inside = (x: number, y: number, cx: number, cy: number, a: number, b: number) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1
  const spot = { liver: [62 + rnd() * 24, 112 + rnd() * 20, 8], lung: [rnd() < 0.5 ? 58 + rnd() * 16 : 126 + rnd() * 16, 62 + rnd() * 18, 5], bone: [96 + rnd() * 8, 155 + rnd() * 7, 4.5] }[kind]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = -1000
    if (inside(x, y, 100, 102, 92, 76)) v = -95 // fat
    if (inside(x, y, 100, 102, 84, 68)) v = 45 // muscle
    if (inside(x, y, 64, 74, 27, 30) || inside(x, y, 136, 74, 27, 30)) v = -820 // lungs
    if (inside(x, y, 76, 122, 40, 25)) v = 78 // liver
    if (inside(x, y, 104, 84, 13, 17)) v = 55 // heart
    if (inside(x, y, 100, 158, 14, 13)) v = 720 // spine
    if (Math.hypot(x - spot[0], y - spot[1]) < spot[2]) v += { liver: -35, lung: 420, bone: -190 }[kind]
    hu[y * N + x] = v + (v > -900 ? 15 : 6) * gauss(rnd)
  }
  return { hu, spot }
}

export function WindowHunt({ onEnd }: GameProps) {
  const [seed] = useState(() => hash(String(Math.random())))
  const [round, setRound] = useState(0)
  const [level, setLevel] = useState(0)
  const [width, setWidth] = useState(3000)
  const [misses, setMisses] = useState(0)
  const [points, setPoints] = useState(0)
  const [found, setFound] = useState(false)
  const [mark, setMark] = useState<[number, number]>()
  const slice = useMemo(() => makeSlice(cases[round].where, seed + round), [round, seed])
  const over = found || misses >= 3

  const draw = useCallback((c: CanvasRenderingContext2D) => {
    const img = new ImageData(N, N)
    const lo = level - width / 2
    for (let i = 0; i < N * N; i++) {
      const v = Math.max(0, Math.min(255, ((slice.hu[i] - lo) / width) * 255))
      img.data.set([v, v, v, 255], i * 4)
    }
    const off = new OffscreenCanvas(N, N)
    off.getContext('2d')!.putImageData(img, 0, 0)
    c.drawImage(off, 0, 0, 400, 400)
    if (over) {
      c.strokeStyle = found ? '#2ebe78' : '#ffc61a'
      c.lineWidth = 4
      c.beginPath(); c.arc(slice.spot[0] * 2, slice.spot[1] * 2, slice.spot[2] * 2 + 10, 0, 7); c.stroke()
    } else if (mark) {
      c.strokeStyle = '#ff5a5a'; c.lineWidth = 3
      c.beginPath(); c.moveTo(mark[0] - 8, mark[1] - 8); c.lineTo(mark[0] + 8, mark[1] + 8); c.moveTo(mark[0] + 8, mark[1] - 8); c.lineTo(mark[0] - 8, mark[1] + 8); c.stroke()
    }
  }, [slice, level, width, over, found, mark])

  const tap = (x: number, y: number) => {
    if (over) return
    if (Math.hypot(x / 2 - slice.spot[0], y / 2 - slice.spot[1]) < slice.spot[2] + 5) {
      setFound(true)
      setPoints(points + [34, 24, 14][misses])
    } else {
      setMark([x, y])
      setMisses(misses + 1)
    }
  }

  return (
    <>
      <p className="lesson-count">Case {round + 1} of 3. {cases[round].ask} Adjust the window, then tap it.</p>
      <Canvas size={400} draw={draw} onPoint={tap} label="CT slice of a chest. Adjust the window and tap the hidden spot." />
      <Slider label="Level (centre)" value={level} min={-1000} max={1000} step={10} onChange={setLevel} show={`${level} HU`} />
      <Slider label="Width" value={width} min={50} max={3000} step={10} onChange={setWidth} show={`${width} HU`} />
      {found && <Say tone="good">Found it.</Say>}
      {!found && misses > 0 && <Say tone="bad">{misses >= 3 ? 'It was inside the yellow ring.' : `Not there. ${cases[round].tip}`}</Say>}
      {over && <button className="btn btn-main" onClick={() => {
        if (round === 2) return onEnd(points)
        setRound(round + 1); setLevel(0); setWidth(3000); setMisses(0); setFound(false); setMark(undefined)
      }}>{round === 2 ? 'See score' : 'Next case'}</button>}
    </>
  )
}
