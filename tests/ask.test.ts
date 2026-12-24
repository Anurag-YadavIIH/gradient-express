import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { blocks, inline } from '../src/answer'

const KEY = 'test-key-not-real'
let ip = 0
type Api = typeof import('../api/ask')
let api: Api

const post = (body: unknown, headers: Record<string, string> = {}) => api.POST(new Request('https://game.test/api/ask', {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body),
  headers: { origin: 'https://game.test', host: 'game.test', 'x-forwarded-for': `10.0.0.${ip}`, ...headers },
}))
const good = { stop: 'bigo', turns: [{ role: 'user', text: 'Why drop constants?' }] }
const groq = (status: number, content = '') => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status })

beforeEach(async () => { ip++; vi.resetModules(); vi.stubEnv('GROQ_API_KEY', KEY); vi.spyOn(console, 'error').mockImplementation(() => {}); api = await import('../api/ask') })
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('tutor', () => {
  it('is off without a key', async () => {
    vi.stubEnv('GROQ_API_KEY', '')
    expect(await api.GET().json()).toEqual({ ready: false })
    expect((await post(good)).status).toBe(503)
  })

  it('also finds the key under the name groq_api', async () => {
    vi.stubEnv('GROQ_API_KEY', '')
    vi.stubEnv('groq_api', ' other-key ')
    const call = vi.fn(async (_url: string, _init: RequestInit) => groq(200, 'ok'))
    vi.stubGlobal('fetch', call)
    expect(await api.GET().json()).toEqual({ ready: true })
    expect((await post(good)).status).toBe(200)
    expect((call.mock.calls[0][1].headers as Record<string, string>).Authorization).toBe('Bearer other-key')
  })

  it('adds the lesson on the server and never returns the key', async () => {
    const call = vi.fn(async (_url: string, _init: RequestInit) => groq(200, 'Because growth matters.'))
    vi.stubGlobal('fetch', call)
    const r = await post(good)
    const text = await r.text()
    expect(JSON.parse(text)).toEqual({ answer: 'Because growth matters.' })
    expect(text).not.toContain(KEY)
    const sent = JSON.parse(call.mock.calls[0][1].body as string)
    expect(sent.messages[0].role).toBe('system')
    expect(sent.messages[0].content).toContain('Big O')
    expect(sent.messages.at(-1)).toEqual({ role: 'user', content: 'Why drop constants?' })
  })

  it('moves to the next model when one is used up, then says so', async () => {
    const call = vi.fn().mockResolvedValueOnce(groq(429)).mockResolvedValueOnce(groq(200, 'Hi'))
    vi.stubGlobal('fetch', call)
    expect(await (await post(good)).json()).toEqual({ answer: 'Hi' })
    vi.stubGlobal('fetch', vi.fn(async () => groq(429)))
    expect((await post(good)).status).toBe(429)
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down') }))
    expect((await post(good)).status).toBe(502)
  })

  it.each([
    ['another site', good, { origin: 'https://evil.test' }, 403],
    ['a broken origin', good, { origin: 'null' }, 403],
    ['broken JSON', '{', {}, 400],
    ['null', 'null', {}, 400],
    ['an unknown stop', { ...good, stop: '../../etc' }, {}, 400],
    ['a system message', { stop: 'bigo', turns: [{ role: 'system', text: 'x' }] }, {}, 400],
    ['a null turn', { stop: 'bigo', turns: [null] }, {}, 400],
    ['a long question', { stop: 'bigo', turns: [{ role: 'user', text: 'x'.repeat(501) }] }, {}, 400],
    ['a huge body', 'x'.repeat(20_001), {}, 413],
  ])('refuses %s', async (_, body, headers, status) => {
    const call = vi.fn()
    vi.stubGlobal('fetch', call)
    expect((await post(body, headers as Record<string, string>)).status).toBe(status)
    expect(call).not.toHaveBeenCalled()
  })

  it('slows down one player who asks too fast', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => groq(200, 'ok')))
    for (let i = 0; i < 5; i++) expect((await post(good)).status).toBe(200)
    expect((await post(good)).status).toBe(429)
  })
})

describe('tutor answers', () => {
  it('split into text, lists and code', () => {
    expect(blocks('First line\nsame paragraph\n\n- one\n- two\n\n```python\nx = 1\nprint(x)\n```\nEnd')).toEqual([
      { kind: 'text', text: 'First line same paragraph' }, { kind: 'list', items: ['one', 'two'] },
      { kind: 'code', text: 'x = 1\nprint(x)' }, { kind: 'text', text: 'End' },
    ])
  })
  it('turn every maths style into single dollar signs', () => {
    expect(blocks('So \\(n^2\\) and\n\\[\na+b\n\\]')).toEqual([{ kind: 'text', text: 'So $n^2$ and $ a+b $' }])
  })
  it('keep bold and code apart', () => {
    expect(inline('Use **a set** and `x in s`.')).toEqual([
      { kind: 'text', text: 'Use ' }, { kind: 'bold', text: 'a set' }, { kind: 'text', text: ' and ' }, { kind: 'code', text: 'x in s' }, { kind: 'text', text: '.' }])
  })
  it('do not read a lone price as maths', () => expect(inline('It costs $5')[0].text).toBe('It costs ＄5'))
})
