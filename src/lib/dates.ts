export const APP_TIMEZONE = 'Asia/Kolkata'

export interface CalendarDate {
  year: number
  month: number
  day: number
}

export function todayISO(now = new Date(), timeZone = APP_TIMEZONE): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function parseISODate(iso: string): CalendarDate {
  const [year, month, day] = iso.split('-').map(Number)
  return { year, month, day }
}

export function toISODate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function clampDay(year: number, month: number, day: number): number {
  return Math.min(day, daysInMonth(year, month))
}

export function compareISO(a: string, b: string): number {
  return a.localeCompare(b)
}

export function addDays(iso: string, days: number): string {
  const { year, month, day } = parseISODate(iso)
  const utc = Date.UTC(year, month - 1, day + days)
  const date = new Date(utc)
  return toISODate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
}

export function addMonths(iso: string, months: number): string {
  const { year, month, day } = parseISODate(iso)
  const total = year * 12 + (month - 1) + months
  const nextYear = Math.floor(total / 12)
  const nextMonth = (total % 12) + 1
  return toISODate(nextYear, nextMonth, clampDay(nextYear, nextMonth, day))
}

export function diffDays(from: string, to: string): number {
  const a = parseISODate(from)
  const b = parseISODate(to)
  const ms = Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)
  return Math.round(ms / 86_400_000)
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

export function startOfMonth(iso: string): string {
  const { year, month } = parseISODate(iso)
  return toISODate(year, month, 1)
}

export function endOfMonth(iso: string): string {
  const { year, month } = parseISODate(iso)
  return toISODate(year, month, daysInMonth(year, month))
}

export function shiftMonth(month: string, delta: number): string {
  return monthKey(addMonths(`${month}-01`, delta))
}

export function formatDisplayDate(iso: string): string {
  const { year, month, day } = parseISODate(iso)
  const date = new Date(Date.UTC(year, month - 1, day))
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function formatMonthLabel(month: string): string {
  const [year, mon] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, mon - 1, 1))
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function weekdayIndex(iso: string): number {
  const { year, month, day } = parseISODate(iso)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function greetingForHour(now = new Date(), timeZone = APP_TIMEZONE): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(now),
  )
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function isInMonth(iso: string, month: string): boolean {
  return iso.startsWith(month)
}
