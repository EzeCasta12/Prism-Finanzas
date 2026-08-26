import { useCallback, useEffect, useState } from 'react'
import { PiggyBank, Plus, Trash2, X } from 'lucide-react'
import type { BudgetListItem } from '../../../shared/types'
import { getCategoryColor } from '../lib/categoryColors'

interface CategoryOption {
  id: string
  name: string
  type: 'INCOME' | 'EXPENSE'
}

const arsFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0
})

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
]

function parseAmount(value: string): number {
  return Number(value.replace(',', '.'))
}

function Presupuestos(): React.JSX.Element {
  const [budgets, setBudgets] = useState<BudgetListItem[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [showForm, setShowForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [categoryId, setCategoryId] = useState('')
  const [amountArs, setAmountArs] = useState('')

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  const load = useCallback(async (): Promise<void> => {
    const [b, c] = await Promise.all([window.api.getBudgets(), window.api.getCategories()])
    setBudgets(b)
    setCategories(c)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch inicial de datos
    load()
  }, [load])

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE')
  const availableCategories = expenseCategories.filter(
    (c) => !budgets.some((b) => b.categoryId === c.id)
  )

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setError(null)
    const amount = parseAmount(amountArs)
    if (!categoryId || !amount || amount <= 0) {
      setError('Elegí una categoría y un monto válido.')
      return
    }

    setIsSaving(true)
    try {
      await window.api.createBudget({ categoryId, amountArs: amount, month, year })
      setCategoryId('')
      setAmountArs('')
      setShowForm(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el presupuesto.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(id: string): Promise<void> {
    const confirmed = window.confirm('¿Eliminar este presupuesto?')
    if (!confirmed) return
    setError(null)
    try {
      await window.api.deleteBudget(id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el presupuesto.')
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--color-text)]">Presupuestos</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            {MONTH_NAMES[month - 1]} {year}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v)
            setError(null)
          }}
          className="flex items-center gap-2 rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-black transition-opacity hover:opacity-90"
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancelar' : 'Nuevo presupuesto'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
        >
          {availableCategories.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              Ya tenés un presupuesto para todas las categorías de gasto este mes.
            </p>
          ) : (
            <>
              <div className="mb-4 grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                    Categoría
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
                  >
                    <option value="">Seleccionar...</option>
                    {availableCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                    Monto mensual
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amountArs}
                    onChange={(e) => {
                      const value = e.target.value
                      if (/^[0-9]*[.,]?[0-9]*$/.test(value)) setAmountArs(value)
                    }}
                    placeholder="0.00"
                    required
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
                  />
                </div>
              </div>
              {error && (
                <p className="mb-4 rounded-lg border border-[var(--color-expense)] bg-[var(--color-expense-soft)] px-3 py-2 text-sm text-[var(--color-expense)]">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full rounded-lg bg-[var(--color-accent)] py-2 text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {isSaving ? 'Guardando...' : 'Guardar presupuesto'}
              </button>
            </>
          )}
        </form>
      )}

      {budgets.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
          <PiggyBank size={28} className="mx-auto mb-2 text-[var(--color-text-muted)]" />
          <p className="text-[var(--color-text-muted)]">
            Todavía no definiste presupuestos para este mes.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {budgets.map((b) => {
            const color = getCategoryColor(b.categoryName)
            const over = b.percentUsed >= 100
            const near = b.percentUsed >= 80 && !over
            const barColor = over
              ? 'var(--color-expense)'
              : near
                ? '#f59e0b'
                : 'var(--color-accent)'

            return (
              <div
                key={b.id}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                    <p className="text-sm font-medium text-[var(--color-text)]">{b.categoryName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id)}
                    aria-label="Eliminar presupuesto"
                    className="rounded-md p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-expense-soft)] hover:text-[var(--color-expense)]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="mb-2 flex items-baseline justify-between">
                  <p className="text-lg font-semibold text-[var(--color-text)]">
                    {arsFormatter.format(b.spentArs)}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    de {arsFormatter.format(b.amountArs)}
                  </p>
                </div>

                <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-alt)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(b.percentUsed, 100)}%`,
                      backgroundColor: barColor
                    }}
                  />
                </div>

                <p
                  className="text-xs"
                  style={{ color: over ? 'var(--color-expense)' : 'var(--color-text-muted)' }}
                >
                  {over
                    ? `Te pasaste por ${arsFormatter.format(Math.abs(b.remainingArs))}`
                    : `Quedan ${arsFormatter.format(b.remainingArs)}`}
                </p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Presupuestos
