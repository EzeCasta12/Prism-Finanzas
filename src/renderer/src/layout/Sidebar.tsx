import { LayoutDashboard, ArrowLeftRight, Wallet, PiggyBank, Target, Bike } from 'lucide-react'

type Page = 'dashboard' | 'movimientos' | 'solyd' | 'rappi' | 'presupuestos' | 'ahorros'

interface SidebarProps {
  activePage: Page
  onNavigate: (page: Page) => void
}

const NAV_ITEMS: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'movimientos', label: 'Movimientos', icon: ArrowLeftRight },
  { id: 'solyd', label: 'Solyd', icon: Wallet },
  { id: 'rappi', label: 'Rappi', icon: Bike },
  { id: 'presupuestos', label: 'Presupuestos', icon: PiggyBank },
  { id: 'ahorros', label: 'Ahorros', icon: Target }
]

function Sidebar({ activePage, onNavigate }: SidebarProps): React.JSX.Element {
  return (
    <nav className="flex w-60 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="mb-8 flex items-center gap-2 px-2 pt-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
          <Wallet size={18} />
        </div>
        <h1 className="text-base font-semibold text-[var(--color-text)]">Prisma Finanzas</h1>
      </div>

      <ul className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activePage === item.id
          return (
            <li key={item.id}>
              <button
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text)]'
                }`}
              >
                <Icon size={17} strokeWidth={2} />
                {item.label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default Sidebar
export type { Page }
