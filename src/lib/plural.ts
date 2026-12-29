/** plural(1, 'day') -> "day", plural(2, 'day') -> "days". Pass the number as it's shown on screen, so "1" never reads "1 days". */
export function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`
}
