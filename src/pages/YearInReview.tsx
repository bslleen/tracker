import { useMemo } from 'react'
import { LoadGate } from '@/components/LoadGate'
import { useYearGoals } from '@/data/useYearGoals'
import { useYearSpending } from '@/data/useYearSpending'
import { useYearSummary } from '@/data/useYearSummary'
import { buildReviewSlides } from '@/features/review/insights'
import { ReviewLauncher } from '@/features/review/ReviewLauncher'
import { currentMonth } from '@/lib/chunks'

export default function YearInReview() {
  const year = currentMonth().slice(0, 4)
  const goals = useYearGoals(year)
  const months = useYearSummary(year)
  const spending = useYearSpending(year)

  const slides = useMemo(
    () => buildReviewSlides({ year, goals: goals.data ?? [], months: months.data ?? [], spending: spending.data ?? [] }),
    [year, goals.data, months.data, spending.data],
  )

  return (
    <LoadGate queries={[goals, months, spending]}>
      <ReviewLauncher year={year} slides={slides} />
    </LoadGate>
  )
}
