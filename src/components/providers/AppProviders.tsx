'use client'

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'

import { useSiteSession } from './SessionProvider'
import { SiteContentProvider } from '@/components/providers/SiteContent'
import { SessionProvider } from './SessionProvider'

import { FormFeedback } from '@/components/feedback/FormFeedback'
import { MessageAlerts } from '@/components/alerts/MessageAlerts'
import { InstallPrompt } from '@/components/site/InstallPrompt'
import { WelcomeSplash } from '@/components/site/WelcomeSplash'
import { ANNOUNCEMENTS_SEED, type AnnouncementState } from '@/lib/design/announcements'
import type { Currency } from '@/lib/design/data'
import type { Lang } from '@/lib/design/i18n'

import { DEFAULT_APPEARANCE, appearanceFromJson } from '@/lib/admin/content'
import { appearanceSurface, appearanceTokens, resolveTheme } from '@/lib/design/appearance'
import { ThemeModesContext } from './ThemeModes'

type Theme = 'light' | 'dark'

type AppPrefs = {
  theme: Theme
  language: Lang
  currency: Currency
  customerCategory: 'international' | 'resident'
  announcements: AnnouncementState
  setTheme: (t: Theme) => void
  setLanguage: (l: Lang) => void
  setCurrency: (c: Currency) => void
  setCustomerCategory: (c: 'international' | 'resident') => void
  setAnnouncements: (a: AnnouncementState) => Promise<void>
  go: (path: string) => void
}

const AppContext = createContext<AppPrefs | null>(null)

export function AppProviders({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [appearance, setAppearance] = useState(DEFAULT_APPEARANCE)
  const [choices, setChoices] = useState<Record<string, Theme>>({})
  const surface = appearanceSurface(pathname || '/')
  const theme = resolveTheme(appearance, surface, choices[surface])
  const [language, setLanguage] = useState<Lang>('en')
  const [currency, setCurrency] = useState<Currency>('EUR')
  const [customerCategory, setCustomerCategory] = useState<'international' | 'resident'>('international')
  const [announcements, setAnnouncementsState] = useState<AnnouncementState>(ANNOUNCEMENTS_SEED)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.lang = language
  }, [theme, language])

  const setTheme = useCallback((t: Theme) => {
    if (!appearance[t]) return
    setChoices(previous => {
      const next = { ...previous, [surface]: t }
      try { localStorage.setItem('itb-theme-preferences', JSON.stringify(next)) } catch { /* Private browsing may disable storage. */ }
      return next
    })
  }, [appearance, surface])
  useEffect(() => {
    for (const [key, value] of Object.entries(appearanceTokens(appearance))) document.documentElement.style.setProperty(key, value)
  }, [appearance])
  useEffect(() => {
    const read = () => {
      try {
        const raw = JSON.parse(localStorage.getItem('itb-theme-preferences') || '{}')
        setChoices(Object.fromEntries(Object.entries(raw || {}).filter(([,v])=>v === 'light' || v === 'dark')) as Record<string,Theme>)
      } catch { /* Ignore invalid stored UI preferences. */ }
    }
    read()
    window.addEventListener('storage', read)
    return () => window.removeEventListener('storage', read)
  }, [])
  const go = useCallback((path: string) => router.push(path), [router])
  const setAnnouncements = useCallback(async (next: AnnouncementState) => {
    const response = await fetch('/api/announcements', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(next) })
    const data = await response.json().catch(() => null)
    if (!response.ok || !data?.ok) throw new Error(data?.message || 'Could not save announcements. Please try again.')
    setAnnouncementsState(data.announcements || next)
  }, [])

  useEffect(() => {
    let cancelled = false
    let initialized = false
    const refreshAppearance = () => {
      if (document.visibilityState === 'hidden') return
      void fetch('/api/appearance', {cache:'no-store'}).then(res=>res.ok?res.json():null).then(data=>{
        if (cancelled || !data?.appearance) return
        const next = appearanceFromJson(data.appearance)
        setAppearance(next)
        if (!initialized) { initialized = true; setLanguage(next.defaultLang) }
      }).catch(()=>undefined)
    }
    refreshAppearance()
    const timer = window.setInterval(refreshAppearance, 30_000)
    window.addEventListener('itb-appearance-updated', refreshAppearance)
    window.addEventListener('focus', refreshAppearance)
    document.addEventListener('visibilitychange', refreshAppearance)
    fetch('/api/announcements')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.announcements) setAnnouncementsState(data.announcements)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener('itb-appearance-updated', refreshAppearance)
      window.removeEventListener('focus', refreshAppearance)
      document.removeEventListener('visibilitychange', refreshAppearance)
    }
  }, [])

  const value = useMemo(
    () => ({
      theme,
      language,
      currency,
      customerCategory,
      announcements,
      setTheme,
      setLanguage,
      setCurrency,
      setCustomerCategory,
      setAnnouncements,
      go,
    }),
    [theme, language, currency, customerCategory, announcements, setTheme, setAnnouncements, go],
  )

  return (
    <ThemeModesContext.Provider value={{light:appearance.light,dark:appearance.dark}}>
    <AppContext.Provider value={value}>
      <SessionProvider>
      <SiteContentProvider>
      <FormFeedback />
      <CustomerPreferencesSync />
      <WelcomeSplash />
      <InstallPrompt />
      <MessageAlerts />
      {children}
      </SiteContentProvider>
      </SessionProvider>
    </AppContext.Provider>
    </ThemeModesContext.Provider>
  )
}

export function useAppPrefs() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useAppPrefs must be used within AppProviders')
  return ctx
}

function CustomerPreferencesSync() {
  const { user } = useSiteSession()
  const { setCurrency, setLanguage, setCustomerCategory } = useAppPrefs()
  useEffect(() => {
    if (user?.role !== 'CUSTOMER') return
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await fetch('/api/account/profile', { signal: controller.signal, cache: 'no-store' })
        const data = await response.json()
        if (!response.ok || !data.profile || controller.signal.aborted) return
        setCurrency(data.profile.preferredCurrency === 'ISK' ? 'ISK' : 'EUR')
        setLanguage(data.profile.preferredLang === 'is' ? 'is' : 'en')
        setCustomerCategory(data.profile.category === 'RESIDENT' ? 'resident' : 'international')
      } catch { /* The profile screen reports errors and allows retrying. */ }
    }
    void load()
    window.addEventListener('itb-profile-updated', load)
    return () => { controller.abort(); window.removeEventListener('itb-profile-updated', load) }
  }, [user?.id, user?.role, setCurrency, setLanguage, setCustomerCategory])
  return null
}
