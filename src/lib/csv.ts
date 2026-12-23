import type { Expense, Income } from '../db/types'
import { parseAmount } from './money'

export function toCsv(rows: Record<string, string | number>[]): string {
  if (rows.length === 0) return ''
  const headers = Object.keys(rows[0])
  const escape = (value: string | number) => {
    const text = String(value ?? '')
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
    return text
  }
  return [headers.join(','), ...rows.map((row) => headers.map((header) => escape(row[header] ?? '')).join(','))].join(
    '\n',
  )
}

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let current = ''
  let row: string[] = []
  let quoted = false

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        current += '"'
        i += 1
      } else if (char === '"') {
        quoted = false
      } else {
        current += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(current)
      current = ''
    } else if (char === '\n') {
      row.push(current)
      rows.push(row)
      row = []
      current = ''
    } else if (char !== '\r') {
      current += char
    }
  }
  if (current || row.length) {
    row.push(current)
    rows.push(row)
  }

  if (rows.length === 0) return []
  const headers = rows[0].map((header) => header.trim())
  return rows.slice(1).filter((item) => item.some((cell) => cell.trim())).map((item) => {
    const record: Record<string, string> = {}
    headers.forEach((header, index) => {
      record[header] = item[index]?.trim() ?? ''
    })
    return record
  })
}

export function expensesToCsv(expenses: Expense[]): string {
  return toCsv(
    expenses.map((expense) => ({
      date: expense.date,
      amount: expense.amount,
      category: expense.category,
      paymentMethod: expense.paymentMethod,
      merchant: expense.merchant,
      notes: expense.notes,
      tags: expense.tags.join('|'),
    })),
  )
}

export function incomesToCsv(incomes: Income[]): string {
  return toCsv(
    incomes.map((income) => ({
      date: income.date,
      amount: income.amount,
      category: income.category,
      source: income.source,
      notes: income.notes,
      tags: income.tags.join('|'),
    })),
  )
}

export function downloadText(filename: string, content: string, type = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function parseExpenseCsv(text: string): Omit<Expense, 'id' | 'createdAt'>[] {
  return parseCsv(text).flatMap((row) => {
    const amount = parseAmount(row.amount ?? '')
    if (!row.date || amount == null) return []
    const method = (row.paymentMethod || 'upi').toLowerCase()
    const paymentMethod = method === 'cash' || method === 'debit' || method === 'credit' ? method : 'upi'
    return [
      {
        date: row.date,
        amount,
        category: row.category || 'Other',
        paymentMethod,
        merchant: row.merchant || '',
        notes: row.notes || '',
        tags: row.tags ? row.tags.split('|').filter(Boolean) : [],
      },
    ]
  })
}
