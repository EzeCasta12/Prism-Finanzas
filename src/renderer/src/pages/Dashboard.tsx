import { useEffect, useMemo, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import type { DashboardSummary, TransactionListItem } from '../../../shared/types'
import { getCategoryColor } from '../lib/categoryColors'
import ExpenseHeatmap from '../components/ExpenseHeatmap'

const arsFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0
})

const dateFormatter = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit' })

function lastNDays(n: number): string[] {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}

const SOLYD_SALES_CATEGORY = 'Ventas Solyd'
const SOLYD_LOAD_CATEGORY = 'Carga de saldo Solyd'
const META_ADS_CATEGORY = 'Publicidad Meta'

interface PrismaSocialResult {
  ventas: number
  cargaSolyd: number
  meta: number
  resultado: number
}

function computePrismaSocialResult(transactions: TransactionListItem[]): PrismaSocialResult {
  let ventas = 0
  let cargaSolyd = 0
  let meta = 0

  for (const t of transactions) {
    if (t.categoryName === SOLYD_SALES_CATEGORY) ventas += t.amountArs
    else if (t.categoryName === SOLYD_LOAD_CATEGORY) cargaSolyd += t.amountArs
    else if (t.categoryName === META_ADS_CATEGORY) meta += t.amountArs
  }

  return { ventas, cargaSolyd, meta, resultado: ventas - cargaSolyd - meta }
}

function Dashboard(): React.JSX.Element {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [transactions, setTransactions] = useState<TransactionListItem[]>([])

  useEffect(() => {
    Promise.all([window.api.getDashboardSummary(), window.api.getTransactions()]).then(([s, t]) => {
      setSummary(s)
      setTransactions(t)
    })
  }, [])

  const dailyData = useMemo(() => {
    const days = lastNDays(14)
    const map = new Map(days.map((d) => [d, { day: d, ingresos: 0, gastos: 0 }]))
    for (const t of transactions) {
      const day = t.date.slice(0, 10)
      const entry = map.get(day)
      if (!entry) continue
      if (t.type === 'INCOME') entry.ingresos += t.amountArs
      else entry.gastos += t.amountArs
    }
    return Array.from(map.values()).map((e) => ({
      ...e,
      label: dateFormatter.format(new Date(e.day))
    }))
  }, [transactions])

  const prismaSocialAllTime = useMemo(() => computePrismaSocialResult(transactions), [transactions])

  const prismaSocialThisMonth = useMemo(() => {
    const now = new Date()
    const thisMonthTx = transactions.filter((t) => {
      const d = new Date(t.date)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    return computePrismaSocialResult(thisMonthTx)
  }, [transactions])

  if (!summary) {
    return <p className="text-[var(--color-text-muted)]">Cargando...</p>
  }

  const totalCategoryExpense = summary.expensesByCategory.reduce((acc, c) => acc + c.amountArs, 0)

  return (
    <div>
      <h2 className="mb-6 text-2xl font-semibold text-[var(--color-text)]">Dashboard</h2>

      {/* Stat cards */}
      <div className="mb-6 grid grid-cols-3 gap-4">
        <StatCard
          label="Dinero disponible"
          value={arsFormatter.format(summary.balanceArs)}
          dot="var(--color-text-muted)"
        />
        <StatCard
          label="Ingresos"
          value={arsFormatter.format(summary.totalIncomeArs)}
          dot="var(--color-income)"
        />
        <StatCard
          label="Gastos"
          value={arsFormatter.format(summary.totalExpenseArs)}
          dot="var(--color-expense)"
        />
      </div>

      {/* Resultado Prisma Social */}
      <div className="mb-6 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <h3 className="mb-4 text-sm font-medium text-[var(--color-text)]">
          📈 Resultado Prisma Social
        </h3>
        <div className="grid grid-cols-2 gap-6">
          <PrismaSocialBlock label="Este mes" result={prismaSocialThisMonth} />
          <PrismaSocialBlock label="Histórico total" result={prismaSocialAllTime} />
        </div>
      </div>

      {/* Heatmap - pieza central */}
      <div className="mb-6 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <h3 className="mb-1 text-sm font-medium text-[var(--color-text)]">Actividad de gastos</h3>
        <p className="mb-4 text-xs text-[var(--color-text-muted)]">Últimas 26 semanas</p>
        <ExpenseHeatmap transactions={transactions} />
      </div>

      <div className="mb-6 grid grid-cols-5 gap-4">
        {/* Bar chart */}
        <div className="col-span-3 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text)]">
            Ingresos vs. gastos (últimos 14 días)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="var(--color-text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="var(--color-text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#17171a',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 8,
                  fontSize: 12
                }}
                formatter={(value) => arsFormatter.format(Number(value))}
              />
              <Bar
                dataKey="ingresos"
                fill="var(--color-income)"
                radius={[3, 3, 0, 0]}
                name="Ingresos"
              />
              <Bar
                dataKey="gastos"
                fill="var(--color-expense)"
                radius={[3, 3, 0, 0]}
                name="Gastos"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Categorias - lista con puntos, no torta */}
        <div className="col-span-2 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text)]">
            Gastos por categoría
          </h3>
          {summary.expensesByCategory.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">Sin gastos todavía.</p>
          ) : (
            <ul className="space-y-3">
              {summary.expensesByCategory.map((c) => {
                const pct =
                  totalCategoryExpense > 0 ? (c.amountArs / totalCategoryExpense) * 100 : 0
                const color = getCategoryColor(c.categoryName)
                return (
                  <li key={c.categoryName}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-[var(--color-text)]">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {c.categoryName}
                      </span>
                      <span className="text-[var(--color-text-muted)]">
                        {arsFormatter.format(c.amountArs)}
                      </span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-full bg-[var(--color-surface-alt)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Ultimos movimientos */}
      <h3 className="mb-3 text-sm font-medium text-[var(--color-text)]">Últimos movimientos</h3>
      {summary.recentTransactions.length === 0 ? (
        <p className="text-[var(--color-text-muted)]">Todavía no hay movimientos.</p>
      ) : (
        <ul className="overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)]">
          {summary.recentTransactions.map((t, i) => (
            <li
              key={t.id}
              className={`flex items-center justify-between px-5 py-3.5 ${
                i !== summary.recentTransactions.length - 1
                  ? 'border-b border-[var(--color-border)]'
                  : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: getCategoryColor(t.categoryName) }}
                />
                <div>
                  <p className="text-sm font-medium text-[var(--color-text)]">{t.categoryName}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {t.description || dateFormatter.format(new Date(t.date))}
                  </p>
                </div>
              </div>
              <p
                className="text-sm font-semibold"
                style={{
                  color: t.type === 'INCOME' ? 'var(--color-income)' : 'var(--color-expense)'
                }}
              >
                {t.type === 'INCOME' ? '+' : '-'}
                {arsFormatter.format(t.amountArs)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PrismaSocialBlock({
  label,
  result
}: {
  label: string
  result: PrismaSocialResult
}): React.JSX.Element {
  const isPositive = result.resultado >= 0
  return (
    <div>
      <p className="mb-3 text-xs font-medium text-[var(--color-text-muted)]">{label}</p>
      <ul className="mb-3 space-y-1.5 text-xs">
        <li className="flex justify-between">
          <span className="text-[var(--color-text-muted)]">Ventas Solyd</span>
          <span className="text-[var(--color-income)]">+{arsFormatter.format(result.ventas)}</span>
        </li>
        <li className="flex justify-between">
          <span className="text-[var(--color-text-muted)]">Carga de saldo Solyd</span>
          <span className="text-[var(--color-expense)]">
            -{arsFormatter.format(result.cargaSolyd)}
          </span>
        </li>
        <li className="flex justify-between">
          <span className="text-[var(--color-text-muted)]">Publicidad Meta</span>
          <span className="text-[var(--color-expense)]">-{arsFormatter.format(result.meta)}</span>
        </li>
      </ul>
      <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-2">
        <span className="text-sm font-medium text-[var(--color-text)]">Resultado</span>
        <span
          className="text-lg font-bold"
          style={{ color: isPositive ? 'var(--color-income)' : 'var(--color-expense)' }}
        >
          {isPositive ? '+' : ''}
          {arsFormatter.format(result.resultado)}
        </span>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  dot
}: {
  label: string
  value: string
  dot: string
}): React.JSX.Element {
  return (
    <div className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <div className="mb-2 flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dot }} />
        <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
      </div>
      <p className="text-xl font-semibold text-[var(--color-text)]">{value}</p>
    </div>
  )
}

export default Dashboard
