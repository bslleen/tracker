// @vitest-environment jsdom
import '../src/test/setup'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import type { Firestore } from 'firebase/firestore'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui'
import { clearCache } from '@/data/cache'
import { logSession, undoSession } from '@/data/sessionWrites'
import { logSleep } from '@/data/sleepWrites'
import { currentMonth } from '@/lib/chunks'
import Dashboard from '@/pages/Dashboard'
import GoalDetail from '@/pages/GoalDetail'
import Heatmap from '@/pages/Heatmap'
import Sleep from '@/pages/Sleep'
import YearInReview from '@/pages/YearInReview'

/**
 * The signed-in path, end to end: the app's own write functions, its own
 * read hooks and its own pages, against the real Firestore emulator with
 * firestore.rules loaded. Demo mode has a separate in-memory store, so no
 * demo test can catch a wrong document shape. Only auth and the database
 * connection are swapped for test ones.
 */

const UID = 'real-user'
const GOAL_ID = 'goalA'
const month = currentMonth()
const day = String(new Date().getDate()).padStart(2, '0')

const connection = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('@/lib/firebase', () => ({ getFirebaseDb: async () => connection.db }))
vi.mock('@/data/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'real-user', displayName: null, isAnonymous: true }, isLoading: false }),
}))

let testEnv: RulesTestEnvironment

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-chunks-account-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  })
  connection.db = testEnv.authenticatedContext(UID).firestore() as unknown as Firestore
})

beforeEach(async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc(`users/${UID}/goals/${GOAL_ID}`).set({
      name: 'French',
      month,
      totalMinutes: 600,
      chunkMinutes: 15,
      completedChunks: 0,
      carryMinutes: 0,
      status: 'active',
      hue: 0,
    })
  })
})

afterEach(async () => {
  cleanup()
  clearCache()
  await testEnv.clearFirestore()
})

afterAll(async () => {
  await testEnv.cleanup()
})

/** The shape every version before this fix saved: field names that literally contain dots. */
async function seedOldShapeMonth(data: Record<string, unknown>) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc(`users/${UID}/months/${month}`).set(data)
  })
}

async function readMonthDoc() {
  let data: Record<string, unknown> | undefined
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    data = (await ctx.firestore().doc(`users/${UID}/months/${month}`).get()).data()
  })
  return data
}

function show(page: ReactNode, path = '/', route = '/') {
  return render(
    <TooltipProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={route} element={page} />
        </Routes>
      </MemoryRouter>
    </TooltipProvider>,
  )
}

async function expectStudyPagesToWork(minutesToday: number) {
  show(<GoalDetail />, `/goals/${GOAL_ID}`, '/goals/:id')
  expect(await screen.findByRole('heading', { name: 'French' })).toBeInTheDocument()
  cleanup()

  show(<Dashboard />)
  expect(await screen.findByText('1-day streak')).toBeInTheDocument()
  cleanup()

  const { container } = show(<Heatmap />)
  await waitFor(() =>
    expect(container.querySelector(`button[aria-label*="${minutesToday} min"]`)).toBeInTheDocument(),
  )
  cleanup()

  show(<YearInReview />)
  expect(await screen.findByText(/^Your \d{4} in review$/)).toBeInTheDocument()
}

describe('a signed-in account', () => {
  it('still opens every page after logging time', async () => {
    await logSession({ uid: UID, goalId: GOAL_ID, month, day, minutes: 25 })
    await expectStudyPagesToWork(25)
  })

  it('adds up sessions on the same day, and undo takes one back off', async () => {
    await logSession({ uid: UID, goalId: GOAL_ID, month, day, minutes: 25 })
    const second = await logSession({ uid: UID, goalId: GOAL_ID, month, day, minutes: 30 })
    await expectStudyPagesToWork(55)
    cleanup()
    await undoSession(UID, second.sessionId)
    await expectStudyPagesToWork(25)
  })

  it('shows sleep after logging it, and keeps the study time of the same day', async () => {
    await logSession({ uid: UID, goalId: GOAL_ID, month, day, minutes: 25 })
    await logSleep(UID, month, day, { hours: 7.5, quality: 4 })
    show(<Sleep />)
    expect(await screen.findByText('7.5h')).toBeInTheDocument()
    cleanup()
    await expectStudyPagesToWork(25)
  })
})

describe('an account that already crashed (month saved in the old shape)', () => {
  const oldShape = {
    [`days.${day}.total`]: 40,
    [`days.${day}.byGoal.${GOAL_ID}`]: 40,
    [`sleep.${day}`]: { hours: 6.5, quality: 2 },
  }

  it('opens again with its saved minutes and sleep, without rewriting anything', async () => {
    await seedOldShapeMonth(oldShape)
    await expectStudyPagesToWork(40)
    cleanup()
    show(<Sleep />)
    expect(await screen.findByText('6.5h')).toBeInTheDocument()
    expect(await readMonthDoc()).toEqual(oldShape)
  })

  it('counts new sessions on top of the old ones and leaves the old fields in place', async () => {
    await seedOldShapeMonth(oldShape)
    await logSession({ uid: UID, goalId: GOAL_ID, month, day, minutes: 25 })
    await expectStudyPagesToWork(65)
    expect(await readMonthDoc()).toMatchObject(oldShape)
  })
})
