import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'

/** A canvas that redraws whenever `draw` changes. Drawing units are fixed, the display size is up to CSS. */
export function Canvas({ size, height, draw, label, onPoint, onPaint }: {
  size: number
  height?: number
  draw: (c: CanvasRenderingContext2D) => void
  label: string
  onPoint?: (x: number, y: number) => void
  onPaint?: (x: number, y: number, first: boolean) => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const down = useRef(false)
  const h = height ?? size
  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (c) { c.save(); draw(c); c.restore() }
  }, [draw])
  const at = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * size, ((e.clientY - r.top) / r.height) * h] as const
  }
  return (
    <canvas ref={ref} width={size} height={h} role="img" aria-label={label} className={onPaint ? 'screen screen-paint' : 'screen'}
      onPointerDown={(e) => {
        const [x, y] = at(e)
        onPoint?.(x, y)
        if (onPaint) { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); onPaint(x, y, true) }
      }}
      onPointerMove={(e) => { if (onPaint && down.current) onPaint(...at(e), false) }}
      onPointerUp={() => { down.current = false }}
      onPointerCancel={() => { down.current = false }} />
  )
}

export function Slider({ label, value, min, max, step, onChange, show }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; show?: string
}) {
  return (
    <label className="slider">
      <span>{label}</span><output>{show ?? value}</output>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

export function Say({ children, tone }: { children: ReactNode; tone?: 'good' | 'bad' }) {
  return <p className={`say${tone ? ` say-${tone}` : ''}`} role="status">{children}</p>
}

export function useFrames(run: boolean, step: () => void) {
  const latest = useRef(step)
  latest.current = step
  useEffect(() => {
    if (!run) return
    let id = requestAnimationFrame(function loop() { latest.current(); id = requestAnimationFrame(loop) })
    return () => cancelAnimationFrame(id)
  }, [run])
}
