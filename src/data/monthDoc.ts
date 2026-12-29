import type { Month, MonthDayEntry, SleepEntry } from './types'

/**
 * Reading users/{uid}/months/{yyyy-mm} documents, whichever way they were saved.
 *
 * The first versions of logSession/logSleep passed dotted names such as
 * "days.03.total" to `set(..., { merge: true })`. Only `update()` reads dots
 * as nesting, so `set()` saved fields whose names literally contain dots and
 * no `days` map at all, and every page that read `month.days` crashed.
 *
 * Writes are nested now. Old fields are never moved or deleted: they're read
 * here and added to the nested ones, so no account needs a migration and
 * nothing that was logged is lost.
 */
const OLD_DAY_TOTAL = /^days\.(\d{2})\.total$/
const OLD_DAY_GOAL = /^days\.(\d{2})\.byGoal\.(.+)$/
const OLD_SLEEP = /^sleep\.(\d{2})$/

export function readMonthDoc(id: string, data: Record<string, unknown>): Month {
  const days: Record<string, MonthDayEntry> = {}
  const sleep: Record<string, SleepEntry> = {}

  function dayEntry(day: string): MonthDayEntry {
    return (days[day] ??= { total: 0, byGoal: {} })
  }
  function addGoalMinutes(day: string, goalId: string, minutes: number) {
    const { byGoal } = dayEntry(day)
    byGoal[goalId] = (byGoal[goalId] ?? 0) + minutes
  }

  for (const [field, value] of Object.entries(data)) {
    const dayTotal = OLD_DAY_TOTAL.exec(field)
    const dayGoal = OLD_DAY_GOAL.exec(field)
    const oldSleep = OLD_SLEEP.exec(field)
    if (dayTotal) dayEntry(dayTotal[1]!).total += value as number
    else if (dayGoal) addGoalMinutes(dayGoal[1]!, dayGoal[2]!, value as number)
    else if (oldSleep) sleep[oldSleep[1]!] = value as SleepEntry
  }

  // Minutes add up across both shapes. Undoing an old session writes a
  // negative nested value, which cancels out here.
  for (const [day, entry] of Object.entries((data.days ?? {}) as Record<string, Partial<MonthDayEntry>>)) {
    dayEntry(day).total += entry.total ?? 0
    for (const [goalId, minutes] of Object.entries(entry.byGoal ?? {})) addGoalMinutes(day, goalId, minutes)
  }
  // Sleep is one value per night, so the nested (newer) one wins.
  Object.assign(sleep, data.sleep ?? {})

  return { id, days, sleep }
}
