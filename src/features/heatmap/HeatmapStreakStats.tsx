import { plural } from '@/lib/plural'
import { AnimatedNumber } from '@/components/ui'
import { StreakIcon } from '@/components/icons'

export interface HeatmapStreakStatsProps {
  currentStreak: number
  longestStreak: number
  activeDays: number
}

export function HeatmapStreakStats({ currentStreak, longestStreak, activeDays }: HeatmapStreakStatsProps) {
  return (
    <div className="flex flex-col gap-3">
      {/*
        The icon is drawn with empty space around it. The viewBox crops to the
        flame itself, so its left edge is the text's left edge, and its size
        follows the numeral's fluid font size.
      */}
      <div className="flex items-center gap-3 text-hero leading-none">
        <StreakIcon viewBox="6.125 2.125 13.75 17.75" width="0.31em" height="0.4em" className="shrink-0 text-streak" />
        <AnimatedNumber
          value={currentStreak}
          format={(value) => `${Math.round(value)}`}
          duration={0.7}
          className="text-hero leading-none text-text"
        />
      </div>
      <p className="text-[length:var(--text-small)] text-text-2">Current streak</p>

      <div className="flex flex-wrap gap-x-6 gap-y-1 text-[length:var(--text-small)] text-text-2">
        <span>
          <span className="num text-text">{longestStreak}</span> longest streak
        </span>
        <span>
          <span className="num text-text">{activeDays}</span> active {plural(activeDays, 'day')}
        </span>
      </div>
    </div>
  )
}
