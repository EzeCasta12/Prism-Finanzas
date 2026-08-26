import { useEffect, useState } from 'react'
import type { SolydSummary } from '../../../shared/types'

interface CategoryOption {
  id: string
  name: string
  type: 'INCOME' | 'EXPENSE'
}

const arsFormatter = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })
const usdFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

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

const SERVICE_TYPES = [
  { value: 'SEGUIDORES', label: 'Seguidores' },
  { value: 'LIKES', label: 'Likes' },
  { value: 'VISTAS', label: 'Vistas' }
] as const

const PLATFORMS = [
  { value: 'INSTAGRAM', label: 'Instagram' },
  { value: 'TIKTOK', label: 'TikTok' },
  { value: 'FACEBOOK', label: 'Facebook' }
] as const

function Solyd(): React.JSX.Element {
  const [summary, setSummary] = useState<SolydSummary | null>(null)
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [activeForm, setActiveForm] = useState<'load' | 'sale' | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [loadAmountArs, setLoadAmountArs] = useState('')
  const [loadAmountUsd, setLoadAmountUsd] = useState('')
  const [loadDate, setLoadDate] = useState(todayAsInputValue())

  const [saleServiceType, setSaleServiceType] = useState<'SEGUIDORES' | 'LIKES' | 'VISTAS'>(
    'SEGUIDORES'
  )
  const [salePlatform, setSalePlatform] = useState<'INSTAGRAM' | 'TIKTOK' | 'FACEBOOK'>('INSTAGRAM')
  const [saleQuantity, setSaleQuantity] = useState('')
  const [saleCostUsd, setSaleCostUsd] = useState('')
  const [saleProfitArs, setSaleProfitArs] = useState('')
  const [saleDate, setSaleDate] = useState(todayAsInputValue())

  async function loadAll(): Promise<void> {
    const [solydSummary, cats] = await Promise.all([
      window.api.getSolydSummary(),
      window.api.getCategories()
    ])
    setSummary(solydSummary)
    setCategories(cats)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch inicial de datos
    loadAll()
  }, [])

  const expenseCategoryId = categories.find(
    (c) => c.type === 'EXPENSE' && c.name === 'Carga de saldo Solyd'
  )?.id
  const incomeCategoryId = categories.find(
    (c) => c.type === 'INCOME' && c.name === 'Ventas Solyd'
  )?.id

  async function handleSubmitLoad(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setError(null)
    if (!expenseCategoryId) return

    const amountArs = parseAmount(loadAmountArs)
    const amountUsd = parseAmount(loadAmountUsd)
    if (!amountArs || !amountUsd) {
      setError('Completá los dos montos antes de guardar.')
      return
    }

    setIsSaving(true)
    try {
      await window.api.createBalanceLoad({
        amountArs,
        amountUsd,
        date: loadDate,
        categoryId: expenseCategoryId
      })
      setLoadAmountArs('')
      setLoadAmountUsd('')
      setActiveForm(null)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la carga de saldo.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSubmitSale(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setError(null)
    if (!incomeCategoryId) return

    const quantity = Number(saleQuantity)
    const costUsd = parseAmount(saleCostUsd)
    const profitArs = parseAmount(saleProfitArs)
    if (!quantity || !costUsd || !profitArs) {
      setError('Completá cantidad, costo y ganancia antes de guardar.')
      return
    }

    setIsSaving(true)
    try {
      await window.api.createSale({
        serviceType: saleServiceType,
        platform: salePlatform,
        quantity,
        costUsd,
        profitArs,
        date: saleDate,
        categoryId: incomeCategoryId
      })
      setSaleQuantity('')
      setSaleCostUsd('')
      setSaleProfitArs('')
      setActiveForm(null)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la venta.')
    } finally {
      setIsSaving(false)
    }
  }

  if (!summary) {
    return <p className="text-[var(--color-text-muted)]">Cargando...</p>
  }

  const currentUsd = summary.currentUsdMicro / 1_000_000

  const history = [
    ...summary.balanceLoads.map((b) => ({
      kind: 'load' as const,
      id: b.id,
      date: b.date,
      amountArs: b.amountArs,
      amountUsd: b.amountUsdMicro / 1_000_000
    })),
    ...summary.sales.map((s) => ({
      kind: 'sale' as const,
      id: s.id,
      date: s.date,
      quantity: s.quantity,
      serviceType: s.serviceType,
      platform: s.platform,
      costUsd: s.costUsdMicro / 1_000_000,
      profitArs: s.profitArs
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const missingCategoriesWarning =
    (!expenseCategoryId || !incomeCategoryId) &&
    'Faltan las categorías "Carga de saldo Solyd" (gasto) o "Ventas Solyd" (ingreso). Revisá el seed.'

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold text-[var(--color-text)]">Solyd</h2>

      <div className="mb-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <p className="text-sm text-[var(--color-text-muted)]">Saldo actual en Solyd</p>
        <p className="text-3xl font-bold text-[var(--color-accent)]">
          {usdFormatter.format(currentUsd)}
        </p>
      </div>

      {missingCategoriesWarning && (
        <p className="mb-4 rounded-lg border border-[var(--color-expense)] bg-[var(--color-surface)] p-3 text-sm text-[var(--color-expense)]">
          {missingCategoriesWarning}
        </p>
      )}

      <div className="mb-6 flex gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveForm(activeForm === 'load' ? null : 'load')
            setError(null)
          }}
          className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
            activeForm === 'load'
              ? 'bg-[var(--color-expense)] text-white'
              : 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)]'
          }`}
        >
          Cargar saldo
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveForm(activeForm === 'sale' ? null : 'sale')
            setError(null)
          }}
          className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
            activeForm === 'sale'
              ? 'bg-[var(--color-accent)] text-black'
              : 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)]'
          }`}
        >
          Cargar venta
        </button>
      </div>

      {activeForm === 'load' && (
        <form
          onSubmit={handleSubmitLoad}
          className="mb-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
        >
          <h3 className="mb-4 text-sm font-semibold text-[var(--color-text)]">
            Cargar saldo (transferís pesos, te acreditan USD)
          </h3>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                Pesos transferidos
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={loadAmountArs}
                onChange={(e) => {
                  const value = e.target.value
                  if (/^[0-9]*[.,]?[0-9]*$/.test(value)) setLoadAmountArs(value)
                }}
                required
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                USD acreditados
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={loadAmountUsd}
                onChange={(e) => {
                  const value = e.target.value
                  if (/^[0-9]*[.,]?[0-9]*$/.test(value)) setLoadAmountUsd(value)
                }}
                required
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Fecha</label>
            <input
              type="date"
              value={loadDate}
              onChange={(e) => setLoadDate(e.target.value)}
              required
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
            disabled={isSaving || !expenseCategoryId}
            className="w-full rounded-lg bg-[var(--color-expense)] py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? 'Guardando...' : 'Guardar carga'}
          </button>
        </form>
      )}

      {activeForm === 'sale' && (
        <form
          onSubmit={handleSubmitSale}
          className="mb-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
        >
          <h3 className="mb-4 text-sm font-semibold text-[var(--color-text)]">
            Cargar venta (le vendés un servicio a un cliente)
          </h3>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Servicio</label>
              <select
                value={saleServiceType}
                onChange={(e) =>
                  setSaleServiceType(e.target.value as 'SEGUIDORES' | 'LIKES' | 'VISTAS')
                }
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              >
                {SERVICE_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                Plataforma
              </label>
              <select
                value={salePlatform}
                onChange={(e) =>
                  setSalePlatform(e.target.value as 'INSTAGRAM' | 'TIKTOK' | 'FACEBOOK')
                }
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              >
                {PLATFORMS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-4">
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Cantidad</label>
            <input
              type="text"
              inputMode="numeric"
              value={saleQuantity}
              onChange={(e) => {
                const value = e.target.value
                if (/^[0-9]*$/.test(value)) setSaleQuantity(value)
              }}
              required
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
          </div>

          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                Costo en USD (Solyd)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={saleCostUsd}
                onChange={(e) => {
                  const value = e.target.value
                  if (/^[0-9]*[.,]?[0-9]*$/.test(value)) setSaleCostUsd(value)
                }}
                required
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                Ganancia en pesos
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={saleProfitArs}
                onChange={(e) => {
                  const value = e.target.value
                  if (/^[0-9]*[.,]?[0-9]*$/.test(value)) setSaleProfitArs(value)
                }}
                required
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Fecha</label>
            <input
              type="date"
              value={saleDate}
              onChange={(e) => setSaleDate(e.target.value)}
              required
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
            disabled={isSaving || !incomeCategoryId}
            className="w-full rounded-lg bg-[var(--color-accent)] py-2 text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? 'Guardando...' : 'Guardar venta'}
          </button>
        </form>
      )}

      <h3 className="mb-3 text-lg font-semibold text-[var(--color-text)]">Historial</h3>
      {history.length === 0 ? (
        <p className="text-[var(--color-text-muted)]">Todavía no hay cargas ni ventas.</p>
      ) : (
        <ul className="space-y-2">
          {history.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3"
            >
              {item.kind === 'load' ? (
                <>
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text)]">Carga de saldo</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {dateFormatter.format(new Date(item.date))} ·{' '}
                      {arsFormatter.format(item.amountArs)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[var(--color-accent)]">
                    +{usdFormatter.format(item.amountUsd)}
                  </p>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text)]">
                      {item.quantity} {item.serviceType.toLowerCase()} · {item.platform}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {dateFormatter.format(new Date(item.date))} · Ganancia:{' '}
                      {arsFormatter.format(item.profitArs)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[var(--color-expense)]">
                    -{usdFormatter.format(item.costUsd)}
                  </p>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default Solyd
