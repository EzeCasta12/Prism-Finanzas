import { useMemo } from 'react'
import type { TransactionListItem } from '../../../shared/types'

interface ExpenseHeatmapProps {
  transactions: TransactionListItem[]
}

const DAY_MS = 24 * 60 * 60 * 1000
const WEEKS = 26

function startOfDay(d: Date): Date {
  const copy = new Date(d)
  copy.setHours(0, 0, 0, 0)
  return copy
}

const arsFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0
})

const dayFormatter = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short' })

function intensity(amount: number, max: number): string {
  if (amount === 0 || max === 0) return 'rgba(255,255,255,0.05)'
  const ratio = amount / max
  if (ratio < 0.25) return 'rgba(79,143,247,0.25)'
  if (ratio < 0.5) return 'rgba(79,143,247,0.45)'
  if (ratio < 0.75) return 'rgba(79,143,247,0.7)'
  return '#4f8ff7'
}

function ExpenseHeatmap({ transactions }: ExpenseHeatmapProps): React.JSX.Element {
  const { weeks, maxAmount, monthLabels } = useMemo(() => {
    const today = startOfDay(new Date())
    const totalDays = WEEKS * 7
    const start = new Date(today.getTime() - (totalDays - 1) * DAY_MS)
    const startDow = (start.getDay() + 6) % 7
    start.setTime(start.getTime() - startDow * DAY_MS)

    const dayTotals = new Map<string, number>()
    for (const t of transactions) {
      if (t.type !== 'EXPENSE') continue
      const key = t.date.slice(0, 10)
      dayTotals.set(key, (dayTotals.get(key) || 0) + t.amountArs)
    }

    const cells: { date: Date; key: string; amount: number }[] = []
    let max = 0
    for (let i = 0; i < WEEKS * 7; i++) {
      const date = new Date(start.getTime() + i * DAY_MS)
      const key = date.toISOString().slice(0, 10)
      const amount = dayTotals.get(key) || 0
      if (amount > max) max = amount
      cells.push({ date, key, amount })
    }

    const weeks: (typeof cells)[] = []
    for (let w = 0; w < WEEKS; w++) {
      weeks.push(cells.slice(w * 7, w * 7 + 7))
    }

    const monthLabels: { week: number; label: string }[] = []
    let lastMonth = -1
    weeks.forEach((week, w) => {
      const month = week[0].date.getMonth()
      if (month !== lastMonth) {
        monthLabels.push({
          week: w,
          label: week[0].date.toLocaleDateString('es-AR', { month: 'short' })
        })
        lastMonth = month
      }
    })

    return { weeks, maxAmount: max, monthLabels }
  }, [transactions])

  return (
    <div className="overflow-x-auto">
      <div className="relative mb-2 h-3" style={{ width: WEEKS * 14 }}>
        {monthLabels.map((m) => (
          <span
            key={`${m.week}-${m.label}`}
            className="absolute text-[10px] capitalize text-[var(--color-text-muted)]"
            style={{ left: m.week * 14 }}
          >
            {m.label}
          </span>
        ))}
      </div>
      <div className="flex gap-[3px]">
        {weeks.map((week, w) => (
          <div key={w} className="flex flex-col gap-[3px]">
            {week.map((cell) => (
              <div
                key={cell.key}
                title={`${dayFormatter.format(cell.date)} · ${arsFormatter.format(cell.amount)}`}
                className="h-[11px] w-[11px] rounded-[2px]"
                style={{ backgroundColor: intensity(cell.amount, maxAmount) }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
        <span>Menos</span>
        {[0, 0.25, 0.5, 0.75, 1].map((r) => (
          <div
            key={r}
            className="h-[10px] w-[10px] rounded-[2px]"
            style={{
              backgroundColor: intensity(r * maxAmount || (r === 0 ? 0 : 1), maxAmount || 1)
            }}
          />
        ))}
        <span>Más</span>
      </div>
    </div>
  )
}

export default ExpenseHeatmap
