import assert from 'node:assert/strict'
import test from 'node:test'
import { appearanceFromJson, DEFAULT_APPEARANCE } from '@/lib/admin/content'
import { appearanceSurface, appearanceTokens, resolveTheme } from './appearance'

test('surface defaults apply independently and valid personal preferences win', () => {
  assert.equal(appearanceSurface('/admin/appearance'),'Admin dashboard')
  assert.equal(appearanceSurface('/admin-login'),'Admin dashboard')
  assert.equal(appearanceSurface('/driver-login'),'Driver portal')
  assert.equal(appearanceSurface('/account/trips'),'Customer app')
  assert.equal(appearanceSurface('/services'),'Public website')
  assert.equal(resolveTheme(DEFAULT_APPEARANCE,'Driver portal'),'dark')
  assert.equal(resolveTheme(DEFAULT_APPEARANCE,'Driver portal','light'),'light')
})
test('disabled modes override preferences and inconsistent stored defaults safely', () => {
  const light = appearanceFromJson({...DEFAULT_APPEARANCE,dark:false})
  assert.equal(light.surfaces['Driver portal'],'light')
  assert.equal(resolveTheme(light,'Driver portal','dark'),'light')
  const dark = appearanceFromJson({...DEFAULT_APPEARANCE,light:false})
  assert.equal(dark.surfaces['Public website'],'dark')
  assert.equal(resolveTheme(dark,'Public website','light'),'dark')
  assert.equal(appearanceFromJson({light:false,dark:false}).light,true)
})
test('brand tokens apply saved colours and reject unsafe CSS values', () => {
  const tokens = appearanceTokens({...DEFAULT_APPEARANCE,navy:'#123456',yellow:'#000000',cyan:'#abcdef'})
  assert.equal(tokens['--brand-navy'],'#123456')
  assert.equal(tokens['--primary'],'#000000')
  assert.equal(tokens['--on-primary'],'#ffffff')
  assert.equal(tokens['--brand-cyan'],'#abcdef')
  const safe = appearanceFromJson({navy:'url(https://private.invalid)',yellow:'red;display:none',surfaces:{'Public website':'invalid'}})
  assert.equal(safe.navy,DEFAULT_APPEARANCE.navy)
  assert.equal(safe.yellow,DEFAULT_APPEARANCE.yellow)
  assert.equal(safe.surfaces['Public website'],'light')
})
