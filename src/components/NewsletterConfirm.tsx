import { useState } from 'react'
import { Link,useSearchParams } from 'react-router-dom'
import { newsletterRequest } from '@/lib/newsletter'
export default function NewsletterConfirm(){
 const [params]=useSearchParams(),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[message,setMessage]=useState('')
 const token=params.get('token') || ''
 return <main className="flex min-h-[100svh] items-center justify-center px-6 py-16"><div className="route-in w-full max-w-xl p-2"><Link to="/" className="wordmark text-[0.8rem]">KARTURAH</Link><h1 className="display mt-8 text-[clamp(2.4rem,5vw,3.4rem)]">{done ? 'You’re on the list.':'A lovely thing to look forward to.'}</h1><p className="mt-5 leading-7 text-mocha">{done ? 'Thank you for joining us. We’ll be in touch with news from Karturah.':'Confirm that you’d like to receive news from Karturah.'}</p>{!done && <button className="btn btn-solid mt-8 w-full" disabled={busy || !token} onClick={async()=>{setBusy(true);try{setMessage(await newsletterRequest('confirm',{token}));setDone(true);window.history.replaceState({},'',window.location.pathname)}catch(error){setMessage(error instanceof Error ? error.message:'Please try again.')}finally{setBusy(false)}}}>{busy ? 'Confirming…':'Confirm my subscription'}</button>}{(!token || message) && <p role="status" className="mt-5 text-sm leading-7">{message || 'Your confirmation link is incomplete. Please request another from the contact page.'}</p>}<Link to="/contact" className="link mt-8 inline-block text-sm">Back to Karturah</Link></div></main>
}
