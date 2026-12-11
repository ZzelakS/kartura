import { useEffect } from 'react'

interface NoticeProps { message: string | null; onDismiss: () => void }

/** One line of feedback, bottom centre. Says what happened, then leaves. */
export function Notice({ message, onDismiss }: NoticeProps) {
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(onDismiss, 4200)
    return () => window.clearTimeout(timer)
  }, [message, onDismiss])

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-8 z-[80] flex justify-center px-6 transition-all duration-700 ease-silk ${message ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
    >
      {message ? <p className="max-w-md bg-ink px-6 py-3.5 text-center text-sm text-paper shadow-[0_20px_50px_-20px_rgba(23,18,15,0.7)]">{message}</p> : null}
    </div>
  )
}
