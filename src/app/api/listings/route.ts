import { apiHandler, jsonOk, ServiceUnavailableError } from '@/lib/api'
import { loadPublishedCatalogue, getExchangeRates } from '@/lib/booking/service'
async function handleGET() {
  if (!process.env.DATABASE_URL) throw new ServiceUnavailableError()
  const [catalogue, rates] = await Promise.all([loadPublishedCatalogue(), getExchangeRates()])
  return jsonOk({ ok: true, services:catalogue.services,listings: catalogue.listings.map(listing => ({ ...listing, iskPerEur: rates.iskPerEur })) })
}

export const GET = apiHandler(handleGET)
