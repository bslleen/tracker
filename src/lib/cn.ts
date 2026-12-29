import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// text-hero and text-title are this app's own font sizes (tokens.css). Without
// this, tailwind-merge takes them for text colours and drops them as soon as a
// real colour like text-text follows.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { 'font-size': [{ text: ['hero', 'title'] }] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
