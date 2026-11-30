import { z } from 'zod'

import { appearanceFromJson, barFromJson, DEFAULT_APPEARANCE, type AppearanceConfig } from '@/lib/admin/content'
import { apiHandler, jsonError, jsonOk, prisma } from '@/lib/api'
import { rejectDriverOnly } from '@/lib/auth/admin-access'

async function handleGET() {
  const blocked = await rejectDriverOnly('theme')
  if (blocked) return blocked
  if (!process.env.DATABASE_URL) {
    return jsonOk({ ok: true, source: 'default', appearance: DEFAULT_APPEARANCE, announcementBar: null })
  }
  const theme = await prisma.themeSettings.findUnique({ where: { id: 'singleton' } })
  return jsonOk({
    ok: true,
    source: theme ? 'database' : 'default',
    appearance: appearanceFromJson(theme?.appearance),
    announcementBar: barFromJson(theme?.announcementBar),
    darkModeEnabled: theme?.darkModeEnabled ?? true,
  })
}

const patchSchema = z.object({
  appearance: z
    .object({
      navy: z.string().regex(/^#[0-9a-f]{6}$/i),
      yellow: z.string().regex(/^#[0-9a-f]{6}$/i),
      mint: z.string().regex(/^#[0-9a-f]{6}$/i),
      cyan: z.string().regex(/^#[0-9a-f]{6}$/i),
      light: z.boolean(),
      dark: z.boolean(),
      surfaces: z.record(z.string(), z.enum(['light', 'dark'])),
      defaultLang: z.enum(['en', 'is']),
    })
    .partial()
    .optional(),
  announcementBar: z
    .object({
      managed: z.boolean(),
      enabled: z.boolean(),
      speed: z.enum(['slow', 'normal', 'fast']),
      style: z.enum(['navy', 'yellow', 'mint']),
      pauseOnHover: z.boolean(),
    })
    .optional(),
})

async function handlePATCH(req: Request) {
  const blocked = await rejectDriverOnly('theme')
  if (blocked) return blocked
  if (!process.env.DATABASE_URL) return jsonError(503, 'DATABASE_REQUIRED', 'DATABASE_URL required')
  const parsed = patchSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError(400, 'VALIDATION_ERROR', 'Invalid theme.')
  const current = await prisma.themeSettings.findUnique({ where: { id: 'singleton' } })
  const appearance: AppearanceConfig = {
    ...appearanceFromJson(current?.appearance),
    ...parsed.data.appearance,
    surfaces: {
      ...appearanceFromJson(current?.appearance).surfaces,
      ...(parsed.data.appearance?.surfaces || {}),
    },
  }
  if (!appearance.light && !appearance.dark) return jsonError(400, 'VALIDATION_ERROR', 'At least one theme must stay on.')
  const normalized = appearanceFromJson(appearance)
  const theme = await prisma.themeSettings.upsert({
    where: { id: 'singleton' },
    create: {
      id: 'singleton',
      appearance: normalized,
      announcementBar: parsed.data.announcementBar,
      darkModeEnabled: appearance.dark,
      defaultMode: normalized.surfaces['Public website'] === 'dark' ? 'DARK' : 'LIGHT',
    },
    update: {
      appearance: normalized,
      ...(parsed.data.announcementBar ? { announcementBar: parsed.data.announcementBar } : {}),
      darkModeEnabled: appearance.dark,
      defaultMode: normalized.surfaces['Public website'] === 'dark' ? 'DARK' : 'LIGHT',
    },
  })
  return jsonOk({ ok: true, appearance: appearanceFromJson(theme.appearance), announcementBar: barFromJson(theme.announcementBar) })
}

export const GET = apiHandler(handleGET)
export const PATCH = apiHandler(handlePATCH)
