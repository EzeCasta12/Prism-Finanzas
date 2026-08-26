import { useState } from 'react'
import Sidebar from './layout/Sidebar'
import type { Page } from './layout/Sidebar'
import Dashboard from './pages/Dashboard'
import Movimientos from './pages/Movimientos'
import Solyd from './pages/Solyd'
import Rappi from './pages/Rappi'
import Presupuestos from './pages/Presupuestos'
import Ahorros from './pages/Ahorros'

const PAGES: Record<Page, React.ComponentType> = {
  dashboard: Dashboard,
  movimientos: Movimientos,
  solyd: Solyd,
  rappi: Rappi,
  presupuestos: Presupuestos,
  ahorros: Ahorros
}

function App(): React.JSX.Element {
  const [activePage, setActivePage] = useState<Page>('dashboard')
  const ActivePageComponent = PAGES[activePage]

  return (
    <div className="flex h-screen bg-[var(--color-background)] text-[var(--color-text)]">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="flex-1 overflow-y-auto p-6">
        <ActivePageComponent />
      </main>
    </div>
  )
}

export default App