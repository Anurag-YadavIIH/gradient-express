import { useSyncExternalStore } from 'react'

export interface Player { uid: string; name: string; email: string; photo?: string }
export interface Account {
  /** off: this copy of the site has no accounts set up. */
  status: 'off' | 'loading' | 'out' | 'in'
  player?: Player
  admin?: boolean
  saved?: 'yes' | 'saving' | 'no'
}

const raw = import.meta.env.VITE_FIREBASE_CONFIG as string | undefined
let account: Account = { status: raw ? 'loading' : 'off' }
const listeners = new Set<() => void>()

export function setAccount(change: Partial<Account>) {
  account = { ...account, ...change }
  listeners.forEach((l) => l())
}
export const getAccount = () => account
export const useAccount = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, getAccount)

// Loaded on its own, so that the first screen does not wait for it.
const cloud = raw ? import('./cloud').then((c) => { c.start(raw); return c }) : undefined
cloud?.catch(() => setAccount({ status: 'out' }))

const need = () => cloud ?? Promise.reject(new Error('Accounts are off'))
export const signIn = async () => (await need()).signIn()
export const signOut = async () => (await need()).signOut()
export const deleteAccount = async () => (await need()).deleteAccount()
export const listPlayers = async (after?: unknown) => (await need()).listPlayers(after)
export const idToken = async () => (cloud ? (await cloud).idToken() : undefined)
