import { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet } from 'jose'
import { describe, expect, it, vi } from 'vitest'
import { playerOf, POST } from '../api/ask'
import { toCsv } from '../src/csv'
import { empty, merge, stamp, type Progress } from '../src/progress'

const make = (p: Partial<Progress>): Progress => ({ ...empty, ...p })

describe('joining two devices', () => {
  it('keeps the best of both', () => {
    const m = merge(make({ xp: 50, stars: { bigo: 1, rv: 3 }, lastDay: '2026-12-24', streak: 2 }), make({ xp: 90, stars: { bigo: 3 }, exams: { ml: 8 }, lastDay: '2026-12-23', streak: 9 }))
    expect(m).toMatchObject({ xp: 90, stars: { bigo: 3, rv: 3 }, exams: { ml: 8 }, streak: 2, lastDay: '2026-12-24' })
  })
  it('uses the newest note, and a deleted note stays deleted', () => {
    const start = make({ notes: { a: 'old', b: 'keep' } })
    const phone = stamp(start, { ...start, notes: { a: 'new', b: 'keep' } }, 100)
    const laptop = stamp(start, { ...start, notes: { a: 'old' } }, 200)
    for (const m of [merge(phone, laptop), merge(laptop, phone)]) expect(m.notes).toEqual({ a: 'new' })
  })
  it('does not bring back a question that was learned', () => {
    const start = make({ review: { q: { box: 2, due: '2026-12-24' } } })
    expect(merge(start, stamp(start, { ...start, review: {} }, 5)).review).toEqual({})
  })
  it('keeps the newest profile', () => {
    const named = stamp(empty, { ...empty, profile: { name: 'Asha' } }, 10)
    expect(merge(empty, named).profile).toEqual({ name: 'Asha' })
  })
  it('starting over wins over older copies', () => {
    expect(merge(make({ xp: 900 }), make({ epoch: 5 })).xp).toBe(0)
    expect(merge(make({ epoch: 5 }), make({ xp: 900 })).xp).toBe(0)
  })
  it('changes nothing when joined twice', () => {
    const a = make({ xp: 5, notes: { a: 'x' }, changed: { 'notes/a': 3 } })
    expect(merge(a, merge(a, a))).toEqual(merge(a, a))
  })
})

describe('players file', () => {
  it('escapes commas and quotes, and disarms formulas', () => {
    expect(toCsv([['a,b', 'say "hi"', '=1+1', -5, null]])).toBe('\uFEFF"a,b","say ""hi""",\'=1+1,-5,')
  })
})

describe('tutor sign-in', async () => {
  const good = await generateKeyPair('RS256'), other = await generateKeyPair('RS256')
  const jwks = createLocalJWKSet({ keys: [{ ...(await exportJWK(good.publicKey)), kid: 'k', alg: 'RS256' }] })
  const token = (o: { project?: string; exp?: string | number; key?: typeof good } = {}) => new SignJWT({}).setProtectedHeader({ alg: 'RS256', kid: 'k' })
    .setSubject('player-1').setIssuer(`https://securetoken.google.com/${o.project ?? 'game'}`).setAudience(o.project ?? 'game').setIssuedAt().setExpirationTime(o.exp ?? '1h').sign((o.key ?? good).privateKey)
  const ask = (t?: string) => new Request('https://game.test/api/ask', { method: 'POST', headers: { origin: 'https://game.test', host: 'game.test', ...(t && { authorization: `Bearer ${t}` }) }, body: '{}' })

  it('accepts a real token', async () => expect(await playerOf(ask(await token()), 'game', jwks)).toBe('player-1'))
  it('refuses missing, foreign, old and forged ones', async () => {
    for (const t of [undefined, 'junk', await token({ project: 'other' }), await token({ exp: 1000 }), await token({ key: other })]) expect(await playerOf(ask(t), 'game', jwks)).toBeUndefined()
  })
  it('asks for sign-in when accounts are on', async () => {
    vi.stubEnv('GROQ_API_KEY', 'x'); vi.stubEnv('VITE_FIREBASE_CONFIG', '{"projectId":"game"}')
    expect((await POST(ask())).status).toBe(401)
    vi.unstubAllEnvs()
  })
})
