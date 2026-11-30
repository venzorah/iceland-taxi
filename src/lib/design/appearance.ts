import { appearanceFromJson, type AppearanceConfig } from '@/lib/admin/content'
export type ThemeMode = 'light' | 'dark'
export function appearanceSurface(path: string) {
  if (/^\/(admin(?:\/|-|$)|m(?:\/|$))/.test(path)) return 'Admin dashboard'
  if (/^\/driver(?:\/|-|$)/.test(path)) return 'Driver portal'
  if (/^\/account(?:\/|$)/.test(path)) return 'Customer app'
  return 'Public website'
}
export function resolveTheme(config: AppearanceConfig, surface: string, preference?: ThemeMode): ThemeMode {
  if (!config.dark) return 'light'
  if (!config.light) return 'dark'
  return preference || config.surfaces[surface] || 'light'
}
function mix(a: string, b: string, amount: number) {
  return '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-amount)+parseInt(b.slice(i,i+2),16)*amount).toString(16).padStart(2,'0')).join('')
}
export function appearanceTokens(value: AppearanceConfig): Record<string,string> {
  const c = appearanceFromJson(value)
  const brightness = [1,3,5].map(i=>parseInt(c.yellow.slice(i,i+2),16)).reduce((sum,n,i)=>sum+n*[0.299,0.587,0.114][i],0)
  return {'--navy':c.navy,'--navy-2':mix(c.navy,'#ffffff',0.08),'--brand-navy':c.navy,'--brand-surface':mix(c.navy,'#ffffff',0.06),'--brand-card':mix(c.navy,'#ffffff',0.10),'--brand-border':mix(c.navy,'#ffffff',0.19),'--brand-mint':c.mint,'--brand-cyan':c.cyan,'--primary':c.yellow,'--primary-hover':mix(c.yellow,'#ffffff',0.2),'--on-primary':brightness>150?'#061b3a':'#ffffff','--mint':c.mint,'--cyan':c.cyan,'--focus':c.cyan,'--brand-heading':c.navy,'--brand-link':mix(c.cyan,'#000000',0.35)}
}
