import { useCallback, useEffect, useState } from 'react'
import { Pencil, Trash2, X } from 'lucide-react'
import type { TransactionListItem } from '../../../shared/types'

interface CategoryOption {
  id: string
  name: string
  type: 'INCOME' | 'EXPENSE'
}

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS'
})

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
})

function todayAsInputValue(): string {
  return new Date().toISOString().slice(0, 10)
}

function parseAmount(value: string): number {
  return Number(value.replace(',', '.'))
}

interface FormState {
  type: 'INCOME' | 'EXPENSE'
  amountArs: string
  date: string
  description: string
  categoryId: string
  paymentMethodId: string
  incomeSourceId: string
}

function emptyForm(): FormState {
  return {
    type: 'EXPENSE',
    amountArs: '',
    date: todayAsInputValue(),
    description: '',
    categoryId: '',
    paymentMethodId: '',
    incomeSourceId: ''
  }
}

function Movimientos(): React.JSX.Element {
  const [transactions, setTransactions] = useState<TransactionListItem[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [paymentMethods, setPaymentMethods] = useState<{ id: string; name: string }[]>([])
  const [incomeSources, setIncomeSources] = useState<{ id: string; name: string }[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm())

  const loadAll = useCallback(async (): Promise<void> => {
    const [txs, cats, methods, sources] = await Promise.all([
      window.api.getTransactions(),
      window.api.getCategories(),
      window.api.getPaymentMethods(),
      window.api.getIncomeSources()
    ])
    setTransactions(txs)
    setCategories(cats)
    setPaymentMethods(methods)
    setIncomeSources(sources)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch inicial de datos, patrón válido
    loadAll()
  }, [loadAll])

  const categoriesForType = categories.filter((c) => c.type === form.type)

  function startEdit(t: TransactionListItem): void {
    setEditingId(t.id)
    setForm({
      type: t.type,
      amountArs: String(t.amountArs),
      date: t.date.slice(0, 10),
      description: t.description ?? '',
      categoryId: t.categoryId,
      paymentMethodId: t.paymentMethodId ?? '',
      incomeSourceId: t.incomeSourceId ?? ''
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit(): void {
    setEditingId(null)
    setForm(emptyForm())
  }

  async function handleDelete(id: string): Promise<void> {
    const confirmed = window.confirm('¿Eliminar este movimiento? No se puede deshacer.')
    if (!confirmed) return
    setError(null)
    try {
      await window.api.deleteTransaction(id)
      if (editingId === id) cancelEdit()
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el movimiento.')
    }
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setError(null)

    const parsedAmount = parseAmount(form.amountArs)
    if (!parsedAmount || parsedAmount <= 0 || !form.categoryId) {
      setError('Revisá el monto y la categoría antes de guardar.')
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        type: form.type,
        amountArs: parsedAmount,
        date: form.date,
        description: form.description || undefined,
        categoryId: form.categoryId,
        paymentMethodId: form.paymentMethodId || undefined,
        incomeSourceId: form.type === 'INCOME' ? form.incomeSourceId || undefined : undefined
      }

      if (editingId) {
        await window.api.updateTransaction({ ...payload, id: editingId })
      } else {
        await window.api.createTransaction(payload)
      }

      cancelEdit()
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el movimiento.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold text-[var(--color-text)]">Movimientos</h2>

      <form
        onSubmit={handleSubmit}
        className="mb-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
      >
        {editingId && (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-[var(--color-surface-alt)] px-3 py-2 text-xs text-[var(--color-text-muted)]">
            Editando movimiento
            <button
              type="button"
              onClick={cancelEdit}
              className="flex items-center gap-1 text-[var(--color-text)] hover:opacity-80"
            >
              <X size={14} /> Cancelar
            </button>
          </div>
        )}

        <div className="mb-4 flex gap-2">
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, type: 'EXPENSE', categoryId: '' }))}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
              form.type === 'EXPENSE'
                ? 'bg-[var(--color-expense)] text-white'
                : 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)]'
            }`}
          >
            Gasto
          </button>
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, type: 'INCOME', categoryId: '' }))}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
              form.type === 'INCOME'
                ? 'bg-[var(--color-accent)] text-black'
                : 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)]'
            }`}
          >
            Ingreso
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Monto</label>
            <input
              type="text"
              inputMode="decimal"
              value={form.amountArs}
              onChange={(e) => {
                const value = e.target.value
                if (/^[0-9]*[.,]?[0-9]*$/.test(value)) {
                  setForm((f) => ({ ...f, amountArs: value }))
                }
              }}
              placeholder="0.00"
              required
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Fecha</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              required
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Categoría</label>
          <select
            value={form.categoryId}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            required
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
          >
            <option value="">Seleccionar...</option>
            {categoriesForType.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
              Medio de pago
            </label>
            <select
              value={form.paymentMethodId}
              onChange={(e) => setForm((f) => ({ ...f, paymentMethodId: e.target.value }))}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            >
              <option value="">Sin especificar</option>
              {paymentMethods.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          {form.type === 'INCOME' && (
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                Fuente de ingreso
              </label>
              <select
                value={form.incomeSourceId}
                onChange={(e) => setForm((f) => ({ ...f, incomeSourceId: e.target.value }))}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              >
                <option value="">Sin especificar</option>
                {incomeSources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
            Descripción (opcional)
          </label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Ej: Supermercado Coto"
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
          />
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
          {isSaving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Guardar movimiento'}
        </button>
      </form>

      <h3 className="mb-3 text-lg font-semibold text-[var(--color-text)]">Historial</h3>
      {isLoading ? (
        <p className="text-[var(--color-text-muted)]">Cargando...</p>
      ) : transactions.length === 0 ? (
        <p className="text-[var(--color-text-muted)]">Todavía no hay movimientos cargados.</p>
      ) : (
        <ul className="space-y-2">
          {transactions.map((t) => (
            <li
              key={t.id}
              className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-[var(--color-text)]">{t.categoryName}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {dateFormatter.format(new Date(t.date))}
                  {t.description ? ` · ${t.description}` : ''}
                  {t.paymentMethodName ? ` · ${t.paymentMethodName}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <p
                  className={`text-sm font-semibold ${
                    t.type === 'INCOME'
                      ? 'text-[var(--color-accent)]'
                      : 'text-[var(--color-expense)]'
                  }`}
                >
                  {t.type === 'INCOME' ? '+' : '-'}
                  {currencyFormatter.format(t.amountArs)}
                </p>

                <button
                  type="button"
                  onClick={() => startEdit(t)}
                  aria-label="Editar movimiento"
                  className="rounded-md p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text)]"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  aria-label="Eliminar movimiento"
                  className="rounded-md p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-expense-soft)] hover:text-[var(--color-expense)]"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default Movimientos
