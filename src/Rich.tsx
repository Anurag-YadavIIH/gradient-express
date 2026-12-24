import katex from 'katex'
import 'katex/dist/katex.min.css'
import { memo, useMemo } from 'react'

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const tex = (s: string, displayMode: boolean) => katex.renderToString(s, { throwOnError: false, displayMode })

/** Lesson text with $inline maths$. Everything outside the maths is escaped, and KaTeX runs without trust, so tutor answers are safe too. */
export const Rich = memo(function Rich({ text, className }: { text: string; className?: string }) {
  const html = useMemo(
    () => text.split('$').map((part, i) => (i % 2 ? tex(part, false) : escape(part))).join(''),
    [text],
  )
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
})

export const Formula = memo(function Formula({ children }: { children: string }) {
  const html = useMemo(() => tex(children, true), [children])
  return <div className="formula" tabIndex={0} role="group" aria-label="Formula" dangerouslySetInnerHTML={{ __html: html }} />
})
