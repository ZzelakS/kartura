import { useId, useState, type FormEvent } from 'react'
import { newsletterRequest } from '@/lib/newsletter'
import { Reveal } from './Reveal'

export function Newsletter() {
  const id = useId()
  const [email, setEmail] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    setBusy(true); setMessage(''); setFailed(false)
    try {
      setMessage(await newsletterRequest('subscribe', { email, consent: agreed, website: String(data.get('website') || '') }))
      setEmail(''); setAgreed(false)
    } catch (problem) {
      setFailed(true); setMessage(problem instanceof Error ? problem.message : 'Please try again.')
    } finally { setBusy(false) }
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="mx-auto max-w-[1500px] px-6 py-28 md:px-10 md:py-36">
      <div className="grid gap-12 md:grid-cols-12 md:gap-10">
        <Reveal className="md:col-span-6">
          <h2 id={`${id}-heading`} className="display text-[clamp(2.4rem,4.6vw,4.4rem)]">Be the first to know.</h2>
          <p className="lede mt-6 max-w-md">New scents, restocks and news from Karturah, a few times a year.</p>
        </Reveal>
        <Reveal delay={0.12} className="md:col-span-5 md:col-start-8">
          <form onSubmit={submit} className="space-y-6">
            <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
              <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
            </div>
            <label className="label" htmlFor={`${id}-email`}>Email address
              <input id={`${id}-email`} className="field mt-1" type="email" required autoComplete="email" maxLength={254} disabled={busy} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            </label>
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-mocha">
              <input className="mt-1 accent-ink" type="checkbox" required disabled={busy} checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
              <span>I would like to receive emails from Karturah, and I can unsubscribe at any time.</span>
            </label>
            <button type="submit" disabled={busy} className="btn btn-solid">{busy ? 'Joining…' : 'Join the list'}</button>
            <p role={failed ? 'alert' : 'status'} className={`min-h-6 text-sm ${failed ? 'text-red' : 'text-mocha'}`}>{message}</p>
          </form>
        </Reveal>
      </div>
    </section>
  )
}
