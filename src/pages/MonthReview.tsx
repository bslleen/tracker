import { LoadGate } from '@/components/LoadGate'
import { useAuth } from '@/data/useAuth'
import { useGoals } from '@/data/useGoals'
import { applyMonthReviewDecisions, restoreDeletedGoal } from '@/data/monthReviewWrites'
import { earliestMonth, useOverdueGoals } from '@/data/useOverdueGoals'
import { MonthReviewContent } from '@/features/month/MonthReviewContent'
import { currentMonth, previousMonth } from '@/lib/chunks'

export default function MonthReview() {
  const { user } = useAuth()
  const currentMonthValue = currentMonth()
  const overdueGoals = useOverdueGoals(currentMonthValue)
  const reviewMonth = earliestMonth(overdueGoals.data ?? []) ?? previousMonth(currentMonthValue)

  const goals = useGoals(reviewMonth)

  if (!user) {
    return <div className="min-h-[50vh]" />
  }

  return (
    // Stays mounted while loading: applying choices re-reads both queries, and
    // the "done" state it shows afterwards lives inside it.
    <LoadGate queries={[overdueGoals, goals]} showWhileLoading>
      <MonthReviewContent
        reviewMonth={reviewMonth}
        goals={goals.data ?? []}
        isLoading={[overdueGoals, goals].some((query) => query.isLoading && query.data === undefined)}
        onApply={(choices) => applyMonthReviewDecisions({ uid: user.uid, month: reviewMonth, choices })}
        onRestore={(snapshot) => restoreDeletedGoal(user.uid, snapshot)}
      />
    </LoadGate>
  )
}
