import { readdirSync, readFileSync } from 'node:fs'
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { isRight, parseLessons, readNumber } from '../src/parse'
import { parseStudy } from '../src/study'

const dir = new URL('../src/content/', import.meta.url)
const files = readdirSync(dir).filter((f) => f.endsWith('.txt'))
const stops = files.flatMap((f) => parseLessons(readFileSync(new URL(f, dir), 'utf8')))
const questions = stops.flatMap((s) => s.questions)

const inlineMath = (text: string) => text.split('$').filter((_, i) => i % 2 === 1)

describe('lessons', () => {
  it('have unique ids', () => {
    expect(new Set(stops.map((s) => s.id)).size).toBe(stops.length)
  })

  it.each(stops.map((s) => [s.id, s] as const))('%s is complete', (_, s) => {
    for (const part of [s.idea, s.formula, s.example, s.watch, s.talk, s.talkPoints]) expect(part).not.toBe('')
    expect(s.steps.length).toBeGreaterThanOrEqual(3)
    expect(s.questions.length).toBeGreaterThanOrEqual(3)
  })

  it.each(stops.map((s) => [s.id, s] as const))('%s has valid formulas', (_, s) => {
    const texts = [s.idea, ...s.steps, s.example, s.watch, s.talk, s.talkPoints, ...s.questions.flatMap((q) => [q.prompt, q.why])]
    for (const t of texts) expect(t.split('$').length % 2, t).toBe(1)
    for (const f of [s.formula, ...texts.flatMap(inlineMath)]) {
      expect(() => katex.renderToString(f, { throwOnError: true, strict: 'error' }), f).not.toThrow()
    }
  })
})

describe('questions', () => {
  it.each(questions.map((q) => [q.id, q] as const))('%s is well formed', (_, q) => {
    expect(q.why).not.toBe('')
    if (q.kind === 'choice') {
      expect(q.right).not.toBe('')
      expect(q.wrong).toHaveLength(3)
      expect(new Set([q.right, ...q.wrong]).size).toBe(4)
      expect(isRight(q, q.right)).toBe(true)
      for (const w of q.wrong) expect(isRight(q, w)).toBe(false)
    }
    if (q.kind === 'order') {
      expect(q.lines.length).toBeGreaterThanOrEqual(4)
      expect(isRight(q, q.lines)).toBe(true)
      expect(isRight(q, [...q.lines].reverse())).toBe(false)
    }
    if (q.kind === 'number') {
      // Every numeric answer is recomputed from its own expression.
      const value = new Function(`return ${q.check}`)() as number
      expect(Math.abs(value - q.answer)).toBeLessThanOrEqual(q.tolerance)
      expect(isRight(q, String(value))).toBe(true)
      expect(isRight(q, String(q.answer + q.tolerance * 3 + 0.5))).toBe(false)
    }
  })

  it('do not give the answer away by length', () => {
    const choice = questions.filter((q) => q.kind === 'choice')
    const longest = choice.filter((q) => q.kind === 'choice' && q.wrong.every((w) => w.length < q.right.length))
    expect(longest.length / choice.length).toBeLessThan(0.45)
  })
})

describe('number input', () => {
  it.each([['0.75', 0.75], ['3/4', 0.75], ['75%', 0.75], ['1,024', 1024], ['0,75', 0.75], ['0,125', 0.125], ['-2', -2], ['.5', 0.5]])('%s', (t, v) => {
    expect(readNumber(t)).toBeCloseTo(v)
  })
  it.each(['', 'abc', '1/2/3', '--1', '1e9x'])('rejects "%s"', (t) => expect(readNumber(t)).toBeNaN())
})

describe('study material', () => {
  const study = parseStudy(readFileSync(new URL('../src/study.txt', import.meta.url), 'utf8'))
  it('covers every stop and nothing else', () => expect([...study.keys()].sort()).toEqual(stops.map((s) => s.id).sort()))
  it.each([...study])('%s has a video and notes', (_, list) => {
    expect(list.some((s) => s.kind === 'video')).toBe(true)
    expect(list.some((s) => s.kind === 'notes')).toBe(true)
    for (const s of list) {
      expect(s.url).toMatch(s.kind === 'video' ? /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/ : /^https:\/\/\S+$/)
      expect(s.title).toBeTruthy()
      expect(s.by).toBeTruthy()
    }
    expect(new Set(list.map((s) => s.url)).size).toBe(list.length)
  })
})
