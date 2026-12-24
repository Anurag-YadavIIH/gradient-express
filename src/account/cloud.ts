import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, deleteUser, getAuth, GoogleAuthProvider, onAuthStateChanged, reauthenticateWithPopup,
  signInWithCredential, signInWithPopup, signOut as leave, type Auth, type User,
} from 'firebase/auth'
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, limit, orderBy, query,
  runTransaction, serverTimestamp, startAfter, type Firestore, type QueryDocumentSnapshot, type Timestamp,
} from 'firebase/firestore/lite'
import { trackStops } from '../content'
import { empty, merge, type Progress } from '../progress'
import { getProgress, onProgress, replaceProgress } from '../store'
import { getAccount, setAccount } from './index'

let auth: Auth
let db: Firestore
let applying = false
let timer: ReturnType<typeof setTimeout> | undefined

export function start(raw: string) {
  const app = initializeApp(JSON.parse(raw))
  auth = getAuth(app)
  db = getFirestore(app)
  if (import.meta.env.VITE_EMULATORS) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  onAuthStateChanged(auth, (user) => { if (user) void enter(user); else setAccount({ status: 'out', player: undefined, admin: false }) })
  onProgress(() => {
    if (applying || getAccount().status !== 'in') return
    setAccount({ saved: 'saving' })
    clearTimeout(timer)
    timer = setTimeout(() => void save(), 4000)
  })
  addEventListener('online', () => void save())
  document.addEventListener('visibilitychange', () => { if (document.hidden && getAccount().saved === 'saving') void save() })
}

const apply = (p: Progress) => { applying = true; replaceProgress(p); applying = false }

async function enter(user: User) {
  // On a shared computer, never mix the progress of two people.
  const local = getProgress()
  if (local.owner && local.owner !== user.uid) apply({ ...empty, owner: user.uid })
  else if (!local.owner) apply({ ...local, owner: user.uid })
  setAccount({
    status: 'in', saved: 'saving',
    player: { uid: user.uid, name: user.displayName ?? '', email: user.email ?? '', photo: user.photoURL ?? undefined },
  })
  await save()
  try { setAccount({ admin: (await getDoc(doc(db, 'admins', user.uid))).exists() }) } catch { setAccount({ admin: false }) }
}

/** The part the owner's page shows. The full progress is kept beside it as text. */
export function summary(p: Progress) {
  const visited = (t: 'ai' | 'dsa') => trackStops(t).filter((s) => p.stars[s.stop.id]).length
  return {
    points: p.xp, streak: p.streak, lastDay: p.lastDay, ai: visited('ai'), dsa: visited('dsa'),
    passed: Object.entries(p.exams).filter(([id, n]) => !id.startsWith('mock') && n >= 7).length,
    mockAi: p.exams.mock ?? null, mockDsa: p.exams['mock-dsa'] ?? null, goal: (p.profile.goal ?? '').slice(0, 120),
  }
}

/** Reads the saved copy, joins it with this device, and writes the result back in one step. */
async function save(): Promise<boolean> {
  clearTimeout(timer)
  const user = auth.currentUser
  if (!user) return false
  try {
    const ref = doc(db, 'users', user.uid)
    const before = getProgress()
    const joined = await runTransaction(db, async (t) => {
      const old = await t.get(ref)
      const p: Progress = old.exists() ? merge(before, { ...empty, ...JSON.parse(old.data().progress) }) : before
      t.set(ref, {
        name: (p.profile.name || user.displayName || 'Player').slice(0, 80), email: user.email,
        joined: old.exists() ? old.data().joined : serverTimestamp(), lastActive: serverTimestamp(),
        progress: JSON.stringify(p), summary: summary(p),
      })
      return p
    })
    // The player may have gone on playing, or left, while this was saving.
    if (auth.currentUser?.uid !== user.uid) return true
    const now = getProgress()
    apply(now === before ? joined : merge(now, joined))
    setAccount({ saved: now === before ? 'yes' : 'saving' })
    if (now !== before) timer = setTimeout(() => void save(), 4000)
    return true
  } catch (e) {
    console.warn('Not saved to the account', e instanceof Error ? e.message : e)
    setAccount({ saved: 'no' })
    return false
  }
}

const google = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p }

// Local tests cannot open Google's window, so they sign in with a made-up account. Not part of the published build.
const testUser = () => (import.meta.env.VITE_EMULATORS ? GoogleAuthProvider.credential(sessionStorage.getItem('test-user')) : undefined)

export async function signIn() {
  const test = testUser()
  await (test ? signInWithCredential(auth, test) : signInWithPopup(auth, google()))
}

/** Saves first. Returns false, and stays signed in, when that did not work. */
export async function signOut(): Promise<boolean> {
  if (!(await save())) return false
  await leave(auth)
  apply(empty)
  return true
}

export async function deleteAccount() {
  const user = auth.currentUser
  if (!user) return
  // Google asks for a fresh sign-in before an account can be removed.
  if (!testUser()) await reauthenticateWithPopup(user, google())
  clearTimeout(timer)
  await deleteDoc(doc(db, 'users', user.uid))
  await deleteUser(user)
  apply(empty)
}

export const idToken = async () => auth.currentUser?.getIdToken()

export interface Row extends ReturnType<typeof summary> { uid: string; name: string; email: string; joined?: Date; lastActive?: Date }
const PAGE = 200

/** For the owner only. The database rules refuse this for everyone else. */
export async function listPlayers(after?: unknown): Promise<{ rows: Row[]; more?: unknown }> {
  const found = await getDocs(query(collection(db, 'users'), orderBy('lastActive', 'desc'), ...(after ? [startAfter(after as QueryDocumentSnapshot)] : []), limit(PAGE)))
  const rows = found.docs.map((d) => {
    const x = d.data()
    return { ...x.summary, uid: d.id, name: x.name, email: x.email, joined: (x.joined as Timestamp)?.toDate(), lastActive: (x.lastActive as Timestamp)?.toDate() } as Row
  })
  return { rows, more: found.size === PAGE ? found.docs.at(-1) : undefined }
}
