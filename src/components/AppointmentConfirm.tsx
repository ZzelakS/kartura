import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'

export default function AppointmentConfirm(){
 const token=new URLSearchParams(window.location.search).get('token')||''
 const confirm=useMutation(api.appointmentEmails.confirmByToken),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
 const respond=async(response:'confirmed'|'declined')=>{setBusy(true);try{await confirm({token,response});setMessage(response==='confirmed'?'Thank you — your appointment is confirmed.':'We have been told you cannot make this appointment.')}catch(error){setMessage(error instanceof Error?error.message:'This confirmation link could not be used.')}finally{setBusy(false)}}
 return <main className="mx-auto flex min-h-screen max-w-xl items-center px-6 py-16"><section className="route-in w-full p-2"><p className="wordmark text-[0.8rem]">KARTURAH</p><h1 className="display mt-8 text-[clamp(2.4rem,5vw,3.4rem)]">Confirm your appointment</h1><p className="mt-5 leading-7 text-mocha">Please let us know whether you can attend your paid appointment. Need a different time? Choose “I can’t make it” and contact us. Please do not make another booking.</p>{message?<p className="mt-6 border border-ink/20 p-5" role="status">{message}</p>:<div className="mt-8 flex flex-wrap gap-4"><button disabled={busy||!token} onClick={()=>void respond('confirmed')} className="btn btn-solid">Yes, I’ll be there</button><button disabled={busy||!token} onClick={()=>void respond('declined')} className="btn">I can’t make it</button></div>}</section></main>
}
