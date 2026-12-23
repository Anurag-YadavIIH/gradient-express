/** Turns the plain-text lesson files into typed data. The format is described in CONTRIBUTING.md. */

export type Question =
  | { id: string; kind: 'choice'; prompt: string; right: string; wrong: string[]; why: string }
  | { id: string; kind: 'number'; prompt: string; answer: number; tolerance: number; check: string; why: string }
  | { id: string; kind: 'order'; prompt: string; lines: string[]; why: string }

export interface Stop {
  id: string
  title: string
  idea: string
  formula: string
  steps: string[]
  example: string
  watch: string
  talk: string
  talkPoints: string
  questions: Question[]
}

export function parseLessons(text: string): Stop[] {
  const stops: Stop[] = []
  let stop: Stop | undefined
  let q: Question | undefined

  const need = <T,>(value: T | undefined, line: string): T => {
    if (!value) throw new Error(`Line out of place: ${line}`)
    return value
  }

  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    const tag = line[0]
    const body = line.slice(2)

    if (tag === '@') {
      const [id, title] = body.split(' | ')
      stop = {
        id: id.trim(), title: title.trim(), idea: '', formula: '', steps: [],
        example: '', watch: '', talk: '', talkPoints: '', questions: [],
      }
      stops.push(stop)
      q = undefined
      continue
    }

    const s = need(stop, line)
    const nextId = () => `${s.id}-${s.questions.length + 1}`
    switch (tag) {
      case 'I': s.idea = body; break
      case 'F': s.formula = body; break
      case 'S': s.steps.push(body); break
      case 'X': s.example = body; break
      case 'W': s.watch = body; break
      case 'T': {
        const [talk, points] = body.split(' || ')
        s.talk = talk
        s.talkPoints = points ?? ''
        break
      }
      case '?':
        q = { id: nextId(), kind: 'choice', prompt: body, right: '', wrong: [], why: '' }
        s.questions.push(q)
        break
      case '#':
        q = { id: nextId(), kind: 'number', prompt: body, answer: NaN, tolerance: 0, check: '', why: '' }
        s.questions.push(q)
        break
      case '%':
        q = { id: nextId(), kind: 'order', prompt: body, lines: [], why: '' }
        s.questions.push(q)
        break
      case '+': { const c = need(q, line); if (c.kind === 'choice') c.right = body; break }
      case '-': { const c = need(q, line); if (c.kind === 'choice') c.wrong.push(body); break }
      case '|': { const c = need(q, line); if (c.kind === 'order') c.lines.push(body); break }
      case '=': {
        const c = need(q, line)
        if (c.kind === 'number') {
          const [answer, tolerance, check] = body.split(' | ')
          c.answer = Number(answer)
          c.tolerance = Number(tolerance)
          c.check = check
        }
        break
      }
      case '>': need(q, line).why = body; break
      default: throw new Error(`Unknown line: ${line}`)
    }
  }
  return stops
}

/** Accepts 0.75, 3/4, 75%, 1,024 and a decimal comma such as 0,75. */
export function readNumber(input: string): number {
  let t = input.trim().replace(/\s+/g, '').replace('−', '-')
  if (!t) return NaN
  let scale = 1
  if (t.endsWith('%')) { t = t.slice(0, -1); scale = 0.01 }
  if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '')
  else if (/^-?\d*,\d+$/.test(t)) t = t.replace(',', '.')
  const parts = t.split('/')
  if (parts.length > 2 || parts.some((p) => !/^-?(\d+\.?\d*|\.\d+)$/.test(p))) return NaN
  const value = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0])
  return value * scale
}

export function isRight(q: Question, given: string | string[]): boolean {
  if (q.kind === 'choice') return given === q.right
  if (q.kind === 'order') return Array.isArray(given) && given.length === q.lines.length && given.every((l, i) => l === q.lines[i])
  if (typeof given !== 'string') return false
  const v = readNumber(given)
  const close = (x: number) => Math.abs(x - q.answer) <= q.tolerance + 1e-9
  // "1%" is also right when the question asks for a number in percent.
  return Number.isFinite(v) && (close(v) || (given.includes('%') && close(v * 100)))
}
