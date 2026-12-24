/** Splits a tutor answer (light Markdown) into parts the game can draw. Nothing becomes raw HTML. */

export type Block = { kind: 'text' | 'code'; text: string } | { kind: 'list'; items: string[] }
export type Part = { kind: 'text' | 'bold' | 'code'; text: string }

const bullet = /^\s*(?:[-*•]|\d+[.)])\s+/

export function blocks(raw: string): Block[] {
  return raw.split(/```/).flatMap((chunk, i): Block[] => {
    if (i % 2) return [{ kind: 'code', text: chunk.replace(/^[\w+-]*\n/, '').trimEnd() }]
    // Models write maths in several ways. The game reads only single dollar signs.
    const text = chunk.replace(/\\\[|\\\]|\$\$/g, '$').replace(/\\\(\s*|\s*\\\)/g, '$')
    const out: Block[] = []
    // Join a formula that was spread over several lines.
    for (const line of text.replace(/\$[^$]*\$/g, (m) => m.replace(/\s*\n\s*/g, ' ')).split('\n')) {
      if (!line.trim()) { out.push({ kind: 'text', text: '' }); continue }
      const last = out.at(-1)
      if (bullet.test(line)) {
        const item = line.replace(bullet, '')
        if (last?.kind === 'list') last.items.push(item)
        else out.push({ kind: 'list', items: [item] })
      } else {
        const clean = line.replace(/^#+\s*/, '').trim()
        if (last?.kind === 'text' && last.text) last.text += ` ${clean}`
        else out.push({ kind: 'text', text: clean })
      }
    }
    return out.filter((b) => b.kind !== 'text' || b.text)
  })
}

export function inline(text: string): Part[] {
  // An unpaired dollar sign is money, not maths.
  const safe = text.split('$').length % 2 ? text : text.replaceAll('$', '＄')
  return safe.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((p): Part =>
    /^\*\*[^*]+\*\*$/.test(p) ? { kind: 'bold', text: p.slice(2, -2) }
    : /^`[^`]+`$/.test(p) ? { kind: 'code', text: p.slice(1, -1) }
    : { kind: 'text', text: p })
}
