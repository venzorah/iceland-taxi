'use client'
import { createContext, useContext, type ReactNode } from 'react'
export const ThemeModesContext = createContext({ light: true, dark: true })
export function ThemeToggle({children}:{children:ReactNode}) {
  const modes = useContext(ThemeModesContext)
  return modes.light && modes.dark ? <>{children}</> : null
}
