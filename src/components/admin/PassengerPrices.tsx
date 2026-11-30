'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminButton, adminInput, adminRequest, useAdminConfirm } from '@/components/admin/AdminUI'
import { passengerPrice, passengerRouteGroup, planPassengerPrice, type PassengerRoute } from '@/lib/admin/passenger-prices'
import { customerPlaceLabel } from '@/lib/booking/listings'

export function PassengerPrices({service}:{service:{id:string;titleEn:string;active:boolean}}) {
 const [rows,setRows]=useState<PassengerRoute[]>([]),[templateId,setTemplateId]=useState(''),[label,setLabel]=useState('1–4 persons'),[price,setPrice]=useState('')
 const [drafts,setDrafts]=useState<Record<string,string>>({}),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const lock=useRef(false),confirm=useAdminConfirm()
 const load=useCallback(async()=>{
  const data=await adminRequest<{routes:PassengerRoute[]}>('/api/admin/routes')
  const routes=data.routes.filter(route=>route.serviceId===service.id&&route.active)
  setRows(routes);setTemplateId(current=>routes.some(row=>row.id===current)?current:routes[0]?.id||'')
  setDrafts(Object.fromEntries(routes.map(row=>[row.id,String(row.fromIsk)])))
 },[service.id])
 useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:'Could not load passenger prices.'))},[load])
 const groups=[...new Map(rows.map(row=>[passengerRouteGroup(row),row])).values()]
 const template=rows.find(row=>row.id===templateId)
 const options=rows.filter(row=>template&&passengerRouteGroup(row)===passengerRouteGroup(template)&&/\d+\s*[–—-]\s*\d+\s*persons/i.test(row.toLabel))
 const run=async(action:()=>Promise<void>)=>{
  if(lock.current)return
  lock.current=true;setBusy(true);setError('')
  try{await action()}catch(e){setError(e instanceof Error?e.message:'Could not save the passenger price.')}finally{lock.current=false;setBusy(false)}
 }
 const save=()=>run(async()=>{
  const plan=planPassengerPrice(rows,templateId,label,price)
  await adminRequest(plan.id?`/api/admin/routes/${plan.id}`:'/api/admin/routes',{method:plan.id?'PATCH':'POST',headers:{'content-type':'application/json'},body:JSON.stringify(plan.data)})
  setPrice('');await load()
 })
 const remove=async(route:PassengerRoute)=>{
  if(!await confirm({title:'Remove passenger price?',description:`Remove ${route.toLabel} from ${route.fromLabel}? Existing bookings keep their saved amounts.`,confirmLabel:'Remove price',danger:true}))return
  await run(async()=>{await adminRequest(`/api/admin/routes/${route.id}`,{method:'DELETE'});await load()})
 }
 return <fieldset disabled={busy} className="min-w-0 space-y-3 rounded-xl border border-line p-3" onKeyDown={event=>{if(event.key==='Enter')event.preventDefault()}}>
  <legend className="px-1 text-sm font-semibold">Passenger prices</legend>
  <p className="text-xs text-muted">Choose the exact journey first. One-way and return journeys keep separate passenger prices.</p>
  {error&&<p role="alert" className="text-sm text-error">{error}</p>}
  <label className="block text-xs font-semibold">Journey<select aria-label="Passenger price journey" value={template?passengerRouteGroup(template):''} onChange={event=>setTemplateId(groups.find(row=>passengerRouteGroup(row)===event.target.value)?.id||'')} className={adminInput}><option value="" disabled>Choose a journey</option>{groups.map(row=><option key={passengerRouteGroup(row)} value={passengerRouteGroup(row)}>{row.fromLabel} → {customerPlaceLabel(row)} · {row.returnTrip?'Return offered':'One way'}{row.minutes?` · ${row.minutes} min`:''}</option>)}</select></label>
  <ul className="space-y-3">{options.map(route=><li key={route.id} className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1 text-xs font-semibold">{route.toLabel.match(/\d+\s*[–—-]\s*\d+\s*persons/i)?.[0]}<input aria-label={`Price for ${route.toLabel}`} type="number" min={1} max={2147483647} step={1} value={drafts[route.id]??''} onChange={event=>setDrafts(current=>({...current,[route.id]:event.target.value}))} className={adminInput}/></label><AdminButton type="button" onClick={()=>run(async()=>{const amount=passengerPrice(drafts[route.id]??'');await adminRequest(`/api/admin/routes/${route.id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({fromIsk:amount})});await load()})} className="rounded-lg border border-line px-3 py-2 text-sm">Save price</AdminButton><AdminButton type="button" onClick={()=>remove(route)} className="px-2 py-2 text-sm font-semibold text-error">Remove</AdminButton></li>)}</ul>
  {!rows.length&&<p className="text-sm text-muted">Create the first journey in Routes, then add its passenger prices here.</p>}
  <div className="grid gap-2 sm:grid-cols-[1fr_10rem_auto]"><input aria-label="Passenger option" value={label} onChange={event=>setLabel(event.target.value)} placeholder="1–4 persons" className={adminInput}/><input aria-label="Passenger option price" type="number" min={1} max={2147483647} step={1} value={price} onChange={event=>setPrice(event.target.value)} placeholder="ISK price" className={adminInput}/><AdminButton type="button" disabled={!template||busy} onClick={save} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary">Save passenger price</AdminButton></div>
 </fieldset>
}
