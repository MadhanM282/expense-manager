export interface CurrencyOption {
  code: string
  locale: string
  label: string
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'INR', locale: 'en-IN', label: 'Indian Rupee (₹)' },
  { code: 'USD', locale: 'en-US', label: 'US Dollar ($)' },
  { code: 'EUR', locale: 'en-IE', label: 'Euro (€)' },
  { code: 'GBP', locale: 'en-GB', label: 'British Pound (£)' },
  { code: 'AED', locale: 'en-AE', label: 'UAE Dirham (د.إ)' },
  { code: 'SGD', locale: 'en-SG', label: 'Singapore Dollar (S$)' },
  { code: 'AUD', locale: 'en-AU', label: 'Australian Dollar (A$)' },
  { code: 'CAD', locale: 'en-CA', label: 'Canadian Dollar (C$)' },
  { code: 'JPY', locale: 'ja-JP', label: 'Japanese Yen (¥)' },
]

export function localeForCurrency(currency: string): string {
  return CURRENCIES.find((item) => item.code === currency)?.locale ?? 'en-IN'
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function formatMoney(
  amount: number,
  currency = 'INR',
  options?: { compact?: boolean; signed?: boolean },
): string {
  const locale = localeForCurrency(currency)
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
    minimumFractionDigits: currency === 'JPY' ? 0 : 0,
    notation: options?.compact ? 'compact' : 'standard',
  })
  const formatted = formatter.format(Math.abs(amount))
  if (options?.signed) {
    if (amount > 0) return `+${formatted}`
    if (amount < 0) return `−${formatted}`
  }
  return amount < 0 ? `−${formatted}` : formatted
}

export function formatNumber(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat(localeForCurrency(currency), {
    maximumFractionDigits: 2,
  }).format(amount)
}

export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[^\d.-]/g, '')
  if (!cleaned || cleaned === '-' || cleaned === '.') return null
  const value = Number(cleaned)
  if (!Number.isFinite(value)) return null
  return roundMoney(value)
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, value))
}
