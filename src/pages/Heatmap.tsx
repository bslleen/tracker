import { LoadGate } from '@/components/LoadGate'
import { useGoals } from '@/data/useGoals'
import { useYearSummary } from '@/data/useYearSummary'
import { HeatmapContent } from '@/features/heatmap/HeatmapContent'
import { useToday } from '@/hooks/useToday'
import { currentMonth } from '@/lib/chunks'

export default function Heatmap() {
  const today = useToday()
  const year = currentMonth().slice(0, 4)
  const monthDocs = useYearSummary(year)
  const goals = useGoals(currentMonth())

  return (
    <LoadGate queries={[monthDocs, goals]}>
      <HeatmapContent year={year} monthDocs={monthDocs.data ?? []} goals={goals.data ?? []} today={today} />
    </LoadGate>
  )
}
