'use client'
import React from 'react'
import type { CatalogueState } from '@/lib/booking/catalogue-store'
import { usePublishedListings } from './usePublishedListings'
import { PublishedListingsNotice } from './PublishedListingsNotice'
import { formatPrice, type Currency } from '@/lib/design/data'
import { listingsForCustomers, listingLabel, passengerChoices } from '@/lib/booking/listings'

/** Show authored services independently of whether a usable fare has been published. */
type Props = {kinds?:string[];currency?:Currency;missingOnly?:boolean}
export function PublishedServices(props:Props) {
 return <PublishedServicesView {...props} {...usePublishedListings()}/>
}
export function PublishedServicesView({kinds,currency='EUR',missingOnly=false,services,listings,error,retry}:Props & CatalogueState & {retry:()=>void}) {
 const rows=(services||[]).filter(service=>service.active&&(!kinds||kinds.includes(service.kind))&&(!missingOnly||!listings?.some(listing=>listing.serviceId===service.id)))
 if(missingOnly&&!rows.length)return null
 return <section className="space-y-5" aria-label="Published services">
  {!missingOnly&&<><PublishedListingsNotice error={error} onRetry={retry}/>{services==null&&!error&&<p role="status" className="text-sm text-muted">Loading services…</p>}{services!=null&&!rows.length&&!error&&<div className="rounded-2xl border border-dashed border-line p-8 text-center"><h2 className="font-bold">No services published yet</h2><p className="mt-2 text-sm text-muted">Please contact us to discuss your trip.</p></div>}</>}
  <div className="grid gap-5 md:grid-cols-2">{rows.map(service=>{
   const options=listingsForCustomers((listings||[]).filter(item=>item.serviceId===service.id))
   return <article key={service.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-card">
    {service.imageUrl&&<img src={service.imageUrl} alt={service.titleEn} loading="lazy" className="aspect-[16/9] w-full object-cover"/>}
    <div className="flex flex-1 flex-col p-5"><h2 className="font-display text-xl font-bold text-heading">{service.titleEn}</h2>{service.blurbEn&&<p className="mt-3 text-sm leading-relaxed text-muted">{service.blurbEn}</p>}<p className="mt-3 text-sm text-muted">{[service.hoursLabel,service.paxLabel].filter(Boolean).join(' · ')}</p>
     {options.length?<ul className="mt-4 divide-y divide-line">{options.map(option=><li key={`${option.kind}:${option.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="text-sm font-semibold">{listingLabel(option)}</p>{(passengerChoices(listings||[],option).length?passengerChoices(listings||[],option):[option]).map(choice=><p key={choice.id} className="mt-1 text-sm text-muted">{'label' in choice?`${choice.label} · `:''}{formatPrice(choice.fromIsk,currency,option.iskPerEur)}</p>)}</div><a href={`/book?listing=${encodeURIComponent(option.id)}&kind=${option.kind}`} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-on-primary">Book Now</a></li>)}</ul>:
     <div className="mt-auto pt-5"><p className="mb-3 text-sm text-muted">Contact us to confirm your journey and price.</p><a href={`/book?enquiry=1&destination=${encodeURIComponent(service.titleEn)}`} className="inline-flex rounded-full bg-primary px-4 py-2 text-sm font-bold text-on-primary">Request a quote</a></div>}
    </div>
   </article>
  })}</div>
 </section>
}
