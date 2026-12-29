import { getFirebaseDb } from '@/lib/firebase'
import { recordWrites } from '@/lib/firestoreDevCounter'
import { invalidate } from './cache'
import { DEMO_UID, demoLogSleep } from './demo/store'
import type { SleepEntry } from './types'

/**
 * Written as a nested object: `merge: true` merges maps at every depth, so the
 * other nights and the study days are kept. Dotted names would be saved as
 * literal field names here — see monthDoc.ts.
 */
export async function logSleep(uid: string, month: string, day: string, entry: SleepEntry): Promise<void> {
  if (uid === DEMO_UID) {
    demoLogSleep(month, day, entry)
  } else {
    const [db, { doc, setDoc }] = await Promise.all([getFirebaseDb(), import('firebase/firestore')])
    const monthRef = doc(db, 'users', uid, 'months', month)
    await setDoc(monthRef, { sleep: { [day]: entry } }, { merge: true })
    recordWrites(1)
  }
  invalidate(`month:${uid}:${month}`)
  invalidate(`year:${uid}:${month.slice(0, 4)}`)
}
