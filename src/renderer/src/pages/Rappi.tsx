import { useCallback, useEffect, useState } from 'react'
import { Bike, Clock, DollarSign, Package, Pencil, Route, Trash2, Wallet, X } from 'lucide-react'
import type { RappiSummary, RappiShiftListItem } from '../../../shared/types'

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
  date: string
  earningsArs: string
  orders: string
  hoursWorked: string
  distanceKm: string
  cashCollectedArs: string
}

function emptyForm(): FormState {
  return {
    date: todayAsInputValue(),
    earningsArs: '',
    orders: '',
    hoursWorked: '',
    distanceKm: '',
    cashCollectedArs: ''
  }
}

function Rappi(): React.JSX.Element {
  const [summary, setSummary] = useState<RappiSummary | null>(null)
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm())
  const [error, setError] = useState<string | null>(null)

  const [showCobrarForm, setShowCobrarForm] = useState(false)
  const [cobrarCategoryId, setCobrarCategoryId] = useState('')
  const [isCobrando, setIsCobrando] = useState(false)

  const load = useCallback(async (): Promise<void> => {
    const [data, cats] = await Promise.all([
      window.api.getRappiShifts(),
      window.api.getCategories()
    ])
    setSummary(data)
    setCategories(cats)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch inicial de datos, patrón válido
    load()
  }, [load])

  const incomeCategories = categories.filter((c) => c.type === 'INCOME')

  function startEdit(s: RappiShiftListItem): void {
    setEditingId(s.id)
    setForm({
      date: s.date.slice(0, 10),
      earningsArs: String(s.earningsArs),
      orders: String(s.orders),
      hoursWorked: String(s.hoursWorked),
      distanceKm: String(s.distanceKm),
      cashCollectedArs: s.cashCollectedArs != null ? String(s.cashCollectedArs) : ''
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit(): void {
    setEditingId(null)
    setForm(emptyForm())
  }

  async function handleDelete(id: string): Promise<void> {
    const confirmed = window.confirm('¿Eliminar este turno? No se puede deshacer.')
    if (!confirmed) return
    setError(null)
    try {
      await window.api.deleteRappiShift(id)
      if (editingId === id) cancelEdit()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el turno.')
    }
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setError(null)

    const earningsArs = parseAmount(form.earningsArs)
    const orders = Number(form.orders)
    const hoursWorked = parseAmount(form.hoursWorked)
    const distanceKm = parseAmount(form.distanceKm || '0')

    if (!earningsArs || earningsArs <= 0 || !hoursWorked || hoursWorked <= 0) {
      setError('Completá al menos la ganancia y las horas trabajadas.')
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        date: form.date,
        earningsArs,
        orders: orders || 0,
        hoursWorked,
        distanceKm: distanceKm || 0,
        cashCollectedArs: form.cashCollectedArs ? parseAmount(form.cashCollectedArs) : undefined
      }

      if (editingId) {
        await window.api.updateRappiShift({ ...payload, id: editingId })
      } else {
        await window.api.createRappiShift(payload)
      }

      cancelEdit()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el turno.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleCobrar(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setError(null)
    if (!summary || summary.walletBalanceArs <= 0 || !cobrarCategoryId) return

    setIsCobrando(true)
    try {
      await window.api.createRappiWithdrawal({
        amountArs: summary.walletBalanceArs,
        date: todayAsInputValue(),
        categoryId: cobrarCategoryId
      })
      setShowCobrarForm(false)
      setCobrarCategoryId('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el cobro.')
    } finally {
      setIsCobrando(false)
    }
  }

  if (!summary) {
    return <p className="text-[var(--color-text-muted)]">Cargando...</p>
  }

  const walletIsPositive = summary.walletBalanceArs > 0

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold text-[var(--color-text)]">Rappi</h2>

      <div className="mb-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
              <Wallet size={14} /> Billetera Rappi
            </p>
            <p
              className={`text-3xl font-bold ${
                walletIsPositive ? 'text-[var(--color-accent)]' : 'text-[var(--color-expense)]'
              }`}
            >
              {currencyFormatter.format(summary.walletBalanceArs)}
            </p>
          </div>
          <button
            type="button"
            disabled={!walletIsPositive}
            onClick={() => {
              setShowCobrarForm((v) => !v)
              setError(null)
            }}
            className="rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Cobrar
          </button>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          Se calcula como ganancias − efectivo cobrado − cobros ya recibidos. Puede quedar en
          negativo si cobraste más efectivo del que ganaste; se repone con más pedidos.
        </p>

        {showCobrarForm && (
          <form
            onSubmit={handleCobrar}
            className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-4"
          >
            <p className="mb-3 text-sm text-[var(--color-text)]">
              Vas a registrar un ingreso de{' '}
              <span className="font-semibold text-[var(--color-accent)]">
                {currencyFormatter.format(summary.walletBalanceArs)}
              </span>{' '}
              en tu cuenta general.
            </p>
            <div className="mb-3">
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                Categoría del ingreso
              </label>
              <select
                value={cobrarCategoryId}
                onChange={(e) => setCobrarCategoryId(e.target.value)}
                required
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              >
                <option value="">Seleccionar...</option>
                {incomeCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {error && (
              <p className="mb-3 rounded-lg border border-[var(--color-expense)] bg-[var(--color-expense-soft)] px-3 py-2 text-sm text-[var(--color-expense)]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={isCobrando || !cobrarCategoryId}
              className="w-full rounded-lg bg-[var(--color-accent)] py-2 text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {isCobrando ? 'Confirmando...' : 'Confirmar cobro'}
            </button>
          </form>
        )}
      </div>

      <div className="mb-8 grid grid-cols-4 gap-4">
        <SummaryCard
          icon={DollarSign}
          label="Ganancia total"
          value={currencyFormatter.format(summary.totalEarningsArs)}
        />
        <SummaryCard icon={Package} label="Pedidos" value={String(summary.totalOrders)} />
        <SummaryCard
          icon={Clock}
          label="Horas trabajadas"
          value={`${summary.totalHours.toFixed(1)} hs`}
        />
        <SummaryCard
          icon={Route}
          label="Km recorridos"
          value={`${summary.totalDistanceKm.toFixed(1)} km`}
        />
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4">
        <SummaryCard
          icon={Bike}
          label="Promedio por hora"
          value={currencyFormatter.format(summary.avgEarningsPerHour)}
        />
        <SummaryCard
          icon={Bike}
          label="Promedio por pedido"
          value={currencyFormatter.format(summary.avgEarningsPerOrder)}
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
      >
        {editingId && (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-[var(--color-surface-alt)] px-3 py-2 text-xs text-[var(--color-text-muted)]">
            Editando turno
            <button
              type="button"
              onClick={cancelEdit}
              className="flex items-center gap-1 text-[var(--color-text)] hover:opacity-80"
            >
              <X size={14} /> Cancelar
            </button>
          </div>
        )}

        <div className="mb-4 grid grid-cols-2 gap-4">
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
          <div>
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
              Ganancia (incluye propinas)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={form.earningsArs}
              onChange={(e) => {
                const value = e.target.value
                if (/^[0-9]*[.,]?[0-9]*$/.test(value)) {
                  setForm((f) => ({ ...f, earningsArs: value }))
                }
              }}
              placeholder="0.00"
              required
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
          </div>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-4">
          <div>
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
              Horas trabajadas
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={form.hoursWorked}
              onChange={(e) => {
                const value = e.target.value
                if (/^[0-9]*[.,]?[0-9]*$/.test(value)) {
                  setForm((f) => ({ ...f, hoursWorked: value }))
                }
              }}
              placeholder="6.5"
              required
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
              Pedidos entregados
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={form.orders}
              onChange={(e) => {
                const value = e.target.value
                if (/^[0-9]*$/.test(value)) {
                  setForm((f) => ({ ...f, orders: value }))
                }
              }}
              placeholder="12"
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
              Km recorridos
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={form.distanceKm}
              onChange={(e) => {
                const value = e.target.value
                if (/^[0-9]*[.,]?[0-9]*$/.test(value)) {
                  setForm((f) => ({ ...f, distanceKm: value }))
                }
              }}
              placeholder="45.3"
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
            Efectivo cobrado (opcional)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={form.cashCollectedArs}
            onChange={(e) => {
              const value = e.target.value
              if (/^[0-9]*[.,]?[0-9]*$/.test(value)) {
                setForm((f) => ({ ...f, cashCollectedArs: value }))
              }
            }}
            placeholder="0.00"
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
          {isSaving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Guardar turno'}
        </button>
      </form>

      <h3 className="mb-3 text-lg font-semibold text-[var(--color-text)]">Historial de turnos</h3>
      {summary.shifts.length === 0 ? (
        <p className="text-[var(--color-text-muted)]">Todavía no cargaste ningún turno.</p>
      ) : (
        <ul className="space-y-2">
          {summary.shifts.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-[var(--color-text)]">
                  {dateFormatter.format(new Date(s.date))}
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {s.orders} pedidos · {s.hoursWorked} hs · {s.distanceKm} km
                  {s.cashCollectedArs != null
                    ? ` · efectivo ${currencyFormatter.format(s.cashCollectedArs)}`
                    : ''}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <p className="text-sm font-semibold text-[var(--color-accent)]">
                  {currencyFormatter.format(s.earningsArs)}
                </p>
                <button
                  type="button"
                  onClick={() => startEdit(s)}
                  aria-label="Editar turno"
                  className="rounded-md p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text)]"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  aria-label="Eliminar turno"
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

function SummaryCard({
  icon: Icon,
  label,
  value
}: {
  icon: typeof Bike
  label: string
  value: string
}): React.JSX.Element {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
        <Icon size={16} />
      </div>
      <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
      <p className="mt-1 text-xl font-semibold text-[var(--color-text)]">{value}</p>
    </div>
  )
}

export default Rappi
