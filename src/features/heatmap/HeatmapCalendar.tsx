import { useLayoutEffect, useMemo, useRef } from 'react'
import { useContainerWidth } from '@/hooks/useContainerWidth'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { HeatmapCell } from './HeatmapCell'
import { columnsOfMonth, computeIntensityLevel, dayIndexInYear, fitCellSize, maxMinutesInGrid, type HeatmapGrid } from './heatmapGrid'

const MAX_CELL_SIZE = 13
/** Cells shrink down to this to fit a whole year; any narrower and the grid scrolls instead. */
const MIN_CELL_SIZE = 11
const CELL_GAP = 3
/** The month names sit above the first row of cells; the weekday names start below them too. */
const MONTH_LABELS_HEIGHT = 24
/** The weekday label column, and the gap (gap-3) between it and the grid. */
const WEEKDAY_LABELS_WIDTH = 28
const WEEKDAY_LABELS_GAP = 12
const WEEKDAY_LABEL_MIN_CONTAINER_WIDTH = 420
const WEEKDAY_LABELS: { row: number; label: string }[] = [
  { row: 0, label: 'Mon' },
  { row: 2, label: 'Wed' },
  { row: 4, label: 'Fri' },
]
// Total entrance-wave budget (CLAUDE.md: "700ms total") minus one cell's own
// pop-in duration, so the LAST cell both starts and finishes within it.
const ENTRANCE_BUDGET_MS = 700 - 220
// A generous fixed denominator (not the currently-displayed grid's own
// column count) — see dayIndexInYear's own docs for why this must stay
// slice-independent.
const MAX_DAY_INDEX = 392

export interface HeatmapCalendarProps {
  grid: HeatmapGrid
  year: string
  /** "yyyy-mm-dd" */
  today: string
  hueShift: number
  selectedDate: string | null
  onSelectDate: (date: string) => void
  goalNameFor: (goalId: string) => string
  prefersReducedMotion: boolean
  /** A plain-text summary for screen readers — the grid itself is a collection of real, individually-focusable buttons, not a flat image, so it can't carry role="img" (that forbids interactive descendants). */
  summary: string
}

export function HeatmapCalendar({
  grid,
  year,
  today,
  hueShift,
  selectedDate,
  onSelectDate,
  goalNameFor,
  prefersReducedMotion,
  summary,
}: HeatmapCalendarProps) {
  const isCoarsePointer = useMediaQuery('(pointer: coarse)')
  const { ref: outerRef, width: containerWidth } = useContainerWidth<HTMLDivElement>()
  const showWeekdayLabels = containerWidth === 0 || containerWidth >= WEEKDAY_LABEL_MIN_CONTAINER_WIDTH

  const maxMinutes = useMemo(() => maxMinutesInGrid(grid), [grid])

  const weeks = useMemo(() => {
    const byColumn = new Map<number, typeof grid.cells>()
    for (const cell of grid.cells) {
      const column = byColumn.get(cell.col) ?? []
      column.push(cell)
      byColumn.set(cell.col, column)
    }
    return Array.from(byColumn.entries())
      .sort(([a], [b]) => a - b)
      .map(([, cells]) => cells.sort((a, b) => a.row - b.row))
  }, [grid])

  const gridWidth = containerWidth - (showWeekdayLabels ? WEEKDAY_LABELS_WIDTH + WEEKDAY_LABELS_GAP : 0)
  const cellSize = fitCellSize(gridWidth, grid.columns, CELL_GAP, MIN_CELL_SIZE, MAX_CELL_SIZE)
  const weekColumnWidth = cellSize + CELL_GAP

  // Where the grid does have to scroll, open it with the current month at the
  // right-hand edge and the weeks before it in view. Runs again only when the
  // range or the width changes, so it never undoes the user's own scrolling.
  const scrollerRef = useRef<HTMLDivElement>(null)
  const currentMonthCol = columnsOfMonth(grid, today.slice(0, 7))?.last ?? null
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller || containerWidth === 0 || currentMonthCol === null) return
    const monthEnd = (currentMonthCol + 1) * weekColumnWidth - CELL_GAP
    const firstVisibleCol = Math.max(0, Math.ceil((monthEnd - gridWidth) / weekColumnWidth))
    scroller.scrollLeft = firstVisibleCol * weekColumnWidth
  }, [containerWidth, gridWidth, currentMonthCol, weekColumnWidth, grid.columns])

  return (
    <div ref={outerRef} className="@container flex gap-3">
      {showWeekdayLabels && (
        <div className="relative shrink-0" style={{ width: WEEKDAY_LABELS_WIDTH }}>
          {WEEKDAY_LABELS.map(({ row, label }) => (
            <span
              key={label}
              className="absolute left-0 text-[length:var(--text-small)] text-text-2"
              style={{ top: MONTH_LABELS_HEIGHT + row * weekColumnWidth, lineHeight: `${cellSize}px` }}
            >
              {label}
            </span>
          ))}
        </div>
      )}

      <div
        ref={scrollerRef}
        className="flex-1 overflow-x-auto overscroll-x-contain pb-1"
        style={{ scrollSnapType: 'x mandatory' }}
        role="group"
        aria-label={`Study heatmap for ${year}`}
      >
        <p className="sr-only">{summary}</p>
        <div className="relative" style={{ height: MONTH_LABELS_HEIGHT, width: grid.columns * weekColumnWidth - CELL_GAP }}>
          {grid.monthLabels.map(({ col, label }) => (
            <span
              key={`${label}-${col}`}
              className="absolute top-0 text-[length:var(--text-small)] text-text-2"
              style={{ left: col * weekColumnWidth }}
            >
              {label}
            </span>
          ))}
        </div>

        <div className="flex" style={{ gap: CELL_GAP }}>
          {weeks.map((week) => (
            // Keyed by the week's own first date, not its (post-slice,
            // renumbered) col index — col changes whenever the Year/6
            // months/Month toggle re-slices the grid, and keying on it would
            // make React remount every week column (and the cells inside
            // it) on every toggle, restarting their entrance animation with
            // whatever delay they'd compute next — long for the most recent
            // weeks — and leaving them invisible until it elapsed. Caught via
            // an actual screenshot, not by inspection.
            <div
              key={week[0]!.date}
              className="flex flex-col"
              style={{ gap: CELL_GAP, scrollSnapAlign: 'start' }}
            >
              {week.map((cell) => {
                const level = computeIntensityLevel(cell.minutes, maxMinutes)
                const dayIndex = dayIndexInYear(cell.date, year)
                const wave = (dayIndex + 10) / MAX_DAY_INDEX // +10 so leading padding days (negative index) don't go below 0
                const animationDelayMs = Math.max(0, Math.round(wave * ENTRANCE_BUDGET_MS))

                return (
                  <HeatmapCell
                    key={cell.date}
                    cell={cell}
                    level={level}
                    hueShift={hueShift}
                    cellSize={cellSize}
                    isSelected={cell.date === selectedDate}
                    isCoarsePointer={isCoarsePointer}
                    prefersReducedMotion={prefersReducedMotion}
                    animationDelayMs={animationDelayMs}
                    goalNameFor={goalNameFor}
                    onSelect={onSelectDate}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
