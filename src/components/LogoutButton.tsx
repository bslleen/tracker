import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { LogoutIcon } from '@/components/icons'
import { ResponsiveModal } from '@/components/ResponsiveModal'
import { Button } from '@/components/ui'
import { signOutUser, useAuth } from '@/data/useAuth'
import { exitDemoMode, useDemoMode } from '@/data/useDemoMode'
import { clearFocusSession } from '@/features/focus/focusStore'

/** A guest account can't be signed in to again, so guests are asked first; everyone else is logged out right away. */
export function LogoutButton({ className }: { className?: string }) {
  const { user } = useAuth()
  const isDemo = useDemoMode()
  const navigate = useNavigate()
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  async function logOut() {
    setIsLoggingOut(true)
    try {
      if (isDemo) exitDemoMode()
      else await signOutUser()
      // A running focus timer belongs to a goal the next person can't see.
      clearFocusSession()
      setIsConfirmOpen(false)
      navigate('/')
    } catch (err) {
      console.error('Log out failed:', err)
      toast.error('Could not log you out. Try again.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className={className}
        disabled={isLoggingOut}
        onClick={() => (user?.isAnonymous ? setIsConfirmOpen(true) : void logOut())}
      >
        <LogoutIcon width={18} height={18} />
        {isDemo ? 'Exit demo' : 'Log out'}
      </Button>

      <ResponsiveModal
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title="Log out of this guest session?"
        description="You won't be able to get back to its goals and history. To keep them, link a Google account in Settings first."
      >
        <div className="flex flex-col gap-2">
          <Button variant="danger" disabled={isLoggingOut} onClick={() => void logOut()}>
            Log out and lose my data
          </Button>
          <Button variant="ghost" onClick={() => setIsConfirmOpen(false)}>
            Stay logged in
          </Button>
        </div>
      </ResponsiveModal>
    </>
  )
}
