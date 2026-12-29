import { CommandPalette } from '@/components/CommandPalette'
import { DemoBanner } from '@/components/DemoBanner'
import { FocusMode } from '@/features/focus/FocusMode'
import { FocusStartSheet } from '@/features/focus/FocusStartSheet'
import { AnimatedRoutes } from './AnimatedRoutes'
import { Navigation } from './navigation/Navigation'

/**
 * Three regions inside #app-root, nothing else: Navigation, the scrolling
 * <main>, and that's it. All floating UI portals out via #overlay-root /
 * #toast-root (CLAUDE.md LAYERING RULES #3). FocusMode/FocusStartSheet/
 * CommandPalette are mounted once here (not inside individual pages) since
 * they're triggered from several unrelated trees and must render above
 * everything including Navigation, regardless of which page is active.
 *
 * Under md, <main> starts below a 44px row that belongs to CommandPalette's
 * round search button, so the button never covers page content.
 */
export function AppShell() {
  return (
    <>
      <Navigation />
      <main
        className="mx-auto min-h-dvh max-w-[1200px] px-[var(--gutter)] pt-[calc(env(safe-area-inset-top)+var(--gutter)+3.75rem)] pb-[calc(var(--nav-bottom-height)+env(safe-area-inset-bottom)+var(--gutter))] md:pt-[var(--gutter)] md:pb-[var(--gutter)] md:pl-[calc(var(--nav-rail-width)+var(--gutter))] lg:pl-[calc(var(--nav-sidebar-width)+var(--gutter))]"
      >
        <DemoBanner />
        <AnimatedRoutes />
      </main>
      <CommandPalette />
      <FocusStartSheet />
      <FocusMode />
    </>
  )
}
