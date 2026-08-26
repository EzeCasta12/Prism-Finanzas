import { useCallback, useEffect, useState } from 'react'
import { Target, Plus, Trash2, X, Coins } from 'lucide-react'
import type { SavingsGoalListItem } from '../../../shared/types'

const arsFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0
})

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
})

function parseAmount(value: string): number {
  return Number(value.replace(',', '.'))
}

function Ahorros(): React.JSX.Element {
  const [goals, setGoals] = useState<SavingsGoalListItem[]>([])
  const [showForm, setShowForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [addingFundsId, setAddingFundsId] = useState<string | null>(null)
  const [fundsAmount, setFundsAmount] = useState('')
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [targetAmountArs, setTargetAmountArs] = useState('')
  const [targetDate, setTargetDate] = useState('')

  const load = useCallback(async (): Promise<void> => {
    const g = await window.api.getSavingsGoals()
    setGoals(g)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch inicial de datos
    load()
  }, [load])

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setError(null)
    const amount = parseAmount(targetAmountArs)
    if (!name.trim() || !amount || amount <= 0) {
      setError('Completá el nombre y un monto objetivo válido.')
      return
    }

    setIsSaving(true)
    try {
      await window.api.createSavingsGoal({
        name: name.trim(),
        targetAmountArs: amount,
        targetDate: targetDate || undefined
      })
      setName('')
      setTargetAmountArs('')
      setTargetDate('')
      setShowForm(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el objetivo.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleAddFunds(id: string): Promise<void> {
    setError(null)
    const amount = parseAmount(fundsAmount)
    if (!amount || amount <= 0) {
      setError('Ingresá un monto válido para aportar.')
      return
    }

    try {
      await window.api.addSavingsFunds({ id, amountArs: amount })
      setFundsAmount('')
      setAddingFundsId(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el aporte.')
    }
  }

  async function handleDelete(id: string): Promise<void> {
    const confirmed = window.confirm('¿Eliminar este objetivo de ahorro?')
    if (!confirmed) return
    setError(null)
    try {
      await window.api.deleteSavingsGoal(id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el objetivo.')
    }
  }

  const totalSaved = goals.reduce((acc, g) => acc + g.currentAmountArs, 0)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--color-text)]">Ahorros</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Total ahorrado: {arsFormatter.format(totalSaved)}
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
          {showForm ? 'Cancelar' : 'Nuevo objetivo'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
        >
          <div className="mb-4">
            <label className="mb-1 block text-xs text-[var(--color-text-muted)]">Nombre</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Comprar moto"
              required
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                Monto objetivo
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={targetAmountArs}
                onChange={(e) => {
                  const value = e.target.value
                  if (/^[0-9]*[.,]?[0-9]*$/.test(value)) setTargetAmountArs(value)
                }}
                placeholder="0.00"
                required
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--color-text-muted)]">
                Fecha objetivo (opcional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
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
            {isSaving ? 'Guardando...' : 'Crear objetivo'}
          </button>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
          <Target size={28} className="mx-auto mb-2 text-[var(--color-text-muted)]" />
          <p className="text-[var(--color-text-muted)]">
            Todavía no creaste ningún objetivo de ahorro.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {goals.map((g) => {
            const complete = g.progressPercent >= 100

            return (
              <div
                key={g.id}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                      <Target size={15} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--color-text)]">{g.name}</p>
                      {g.targetDate && (
                        <p className="text-xs text-[var(--color-text-muted)]">
                          Meta: {dateFormatter.format(new Date(g.targetDate))}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(g.id)}
                    aria-label="Eliminar objetivo"
                    className="rounded-md p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-expense-soft)] hover:text-[var(--color-expense)]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="mb-2 flex items-baseline justify-between">
                  <p className="text-lg font-semibold text-[var(--color-text)]">
                    {arsFormatter.format(g.currentAmountArs)}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    de {arsFormatter.format(g.targetAmountArs)}
                  </p>
                </div>

                <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-alt)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-accent)] transition-all"
                    style={{ width: `${g.progressPercent}%` }}
                  />
                </div>

                <p className="mb-3 text-xs text-[var(--color-text-muted)]">
                  {complete
                    ? '¡Objetivo completado!'
                    : `${g.progressPercent.toFixed(0)}% completado`}
                </p>

                {error && addingFundsId === g.id && (
                  <p className="mb-2 rounded-lg border border-[var(--color-expense)] bg-[var(--color-expense-soft)] px-3 py-2 text-xs text-[var(--color-expense)]">
                    {error}
                  </p>
                )}

                {addingFundsId === g.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      autoFocus
                      value={fundsAmount}
                      onChange={(e) => {
                        const value = e.target.value
                        if (/^[0-9]*[.,]?[0-9]*$/.test(value)) setFundsAmount(value)
                      }}
                      placeholder="Monto a aportar"
                      className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-1.5 text-sm text-[var(--color-text)]"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddFunds(g.id)}
                      className="rounded-lg bg-[var(--color-accent)] px-3 py-1.5 text-sm font-semibold text-black hover:opacity-90"
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingFundsId(null)
                        setFundsAmount('')
                        setError(null)
                      }}
                      className="rounded-lg bg-[var(--color-surface-alt)] px-3 py-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingFundsId(g.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-surface-alt)] py-2 text-sm font-medium text-[var(--color-text)] hover:opacity-80"
                  >
                    <Coins size={14} /> Aportar
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Ahorros
