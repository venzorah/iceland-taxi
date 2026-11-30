'use client'

import React from 'react'
import { ArrowRight, Briefcase, Car, Clock, Plane, Route } from 'lucide-react'

import { PublishedServices } from '@/components/booking/PublishedServices'
import { PublicPageShell } from '@/components/site/PublicPageShell'
import { useSiteBlock, useSiteImages } from '@/components/providers/SiteContent'
import type { Currency } from '@/lib/design/data'
import type { Lang } from '@/lib/design/i18n'
import type { AnnouncementState } from '@/lib/design/announcements'

type Props = {
  theme?: 'light' | 'dark'
  language?: Lang
  currency?: Currency
  onThemeChange?: (t: 'light' | 'dark') => void
  onLanguageChange?: (l: Lang) => void
  onCurrencyChange?: (c: Currency) => void
  onHome?: () => void
  onBook?: () => void
  onSignIn?: () => void
  onStaff?: () => void
  onStaffMobile?: () => void
  onDriver?: () => void
  onAccount?: () => void
  onHelp?: () => void
  onAirport?: () => void
  onTours?: () => void
  onPrivateDriver?: () => void
  onEnquire?: () => void
  announcements?: AnnouncementState
}

export default function Services(props: Props) {
  const p = { theme: 'light' as const, language: 'en' as Lang, currency: 'EUR' as Currency, ...props }
  const images = useSiteImages()
  const text = useSiteBlock
  const services = [
    { id: 'airport', icon: Plane, title: text('services.airport.title'), img: images.airport, body: text('services.airport.body'), cta: 'Airport landing', go: 'onAirport' as const },
    { id: 'taxi', icon: Car, title: text('services.taxi.title'), img: images.reykjavik, body: text('services.taxi.body'), cta: 'Book a taxi', go: 'onBook' as const },
    { id: 'tours', icon: Route, title: text('services.tours.title'), img: images.goldenCircle, body: text('services.tours.body'), cta: 'Tours landing', go: 'onTours' as const },
    { id: 'driver', icon: Clock, title: text('services.driver.title'), img: images.privateDriver, body: text('services.driver.body'), cta: 'Driver landing', go: 'onPrivateDriver' as const },
    { id: 'corporate', icon: Briefcase, title: text('services.corporate.title'), img: images.fleet, body: text('services.corporate.body'), cta: 'Request a custom trip', go: 'onEnquire' as const },
  ]
  const th = p.theme as 'light' | 'dark'
  const handlers = {
    onAirport: p.onAirport,
    onTours: p.onTours,
    onPrivateDriver: p.onPrivateDriver,
    onBook: p.onBook,
    onEnquire: p.onEnquire || p.onBook,
  }

  return (
    <PublicPageShell
      theme={th}
      language={p.language as Lang}
      currency={p.currency as Currency}
      mobileTitle="Services"
      onThemeChange={p.onThemeChange}
      onLanguageChange={p.onLanguageChange}
      onCurrencyChange={p.onCurrencyChange}
      onHome={p.onHome}
      onBook={p.onBook}
      onSignIn={p.onSignIn}
      onStaff={p.onStaff}
      onStaffMobile={p.onStaffMobile}
      onDriver={p.onDriver}
      onAccount={p.onAccount}
      onHelp={p.onHelp}
      announcements={p.announcements}
    >
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <h1 className="font-display text-3xl font-extrabold text-heading sm:text-4xl">Services</h1>
        <p className="mt-3 max-w-2xl text-base text-muted">Explore our published services and choose a journey to book.</p>

        <div className="mt-8"><PublishedServices currency={p.currency as Currency}/></div>
        <h2 className="mt-12 font-display text-2xl font-bold text-heading">Explore our service categories</h2>
        <div className="mt-6 grid gap-4 sm:gap-6">
            {services.map((s) => {
            const Icon = s.icon
            return (
              <article key={s.id} className="grid overflow-hidden rounded-2xl border border-line bg-card sm:grid-cols-[280px_1fr]">
                <img src={s.img} alt="" className="h-44 w-full object-cover sm:h-full" />
                <div className="flex flex-col justify-center p-5 sm:p-8">
                  <p className="flex items-center gap-2 text-sm font-semibold text-mint-text">
                    <Icon size={16} /> {s.title}
                  </p>
                  <p className="mt-3 text-base leading-relaxed text-muted">{s.body}</p>
                  <button
                    onClick={() => handlers[s.go]?.()}
                    className="mt-5 inline-flex w-fit items-center gap-2 text-sm font-bold text-link hover:underline"
                  >
                    {s.cta} <ArrowRight size={16} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </PublicPageShell>
  )
}
