import type { CountryId } from './types.ts'

const VND_PER_FUND = 25000
const NOK_PER_FUND = 11

export function formatFunds(
  amount: number,
  countryId: CountryId,
  opts?: { signed?: boolean },
): string {
  const rounded = Math.round(amount)
  const abs = Math.abs(rounded)
  const sign = rounded < 0 ? '−' : opts?.signed && rounded > 0 ? '+' : ''
  const vnd = `${(abs * VND_PER_FUND).toLocaleString('vi-VN')} ₫`

  if (countryId === 'VN') return `${sign}${vnd}`
  if (countryId === 'NO') return `${sign}${(abs * NOK_PER_FUND).toLocaleString('vi-VN')} NOK (~${vnd})`
  return `${sign}$${abs.toLocaleString('en-US')} (~${vnd})`
}
