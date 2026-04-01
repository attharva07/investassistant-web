import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { checkHealth } from '../api/finance'

const NAV_ITEMS = [
  { to: '/',         label: 'Dashboard', icon: '⊞' },
  { to: '/portfolio',label: 'Portfolio',  icon: '📈' },
  { to: '/money',    label: 'Money',      icon: '💳' },
  { to: '/budget',   label: 'Budget',     icon: '🎯' },
  { to: '/report',   label: 'Report',     icon: '📊' },
  { to: '/settings', label: 'Settings',   icon: '⚙️' },
]

export default function Layout({ children }) {
  const [waking, setWaking] = useState(false)
  const [wakeMsg, setWakeMsg] = useState('')

  async function handleWake() {
    setWaking(true)
    setWakeMsg('Pinging server…')
    try {
      const start = Date.now()
      await checkHealth()
      const ms = Date.now() - start
      setWakeMsg(`Server awake! (${ms}ms)`)
    } catch {
      setWakeMsg('Server unreachable')
    } finally {
      setWaking(false)
      setTimeout(() => setWakeMsg(''), 3000)
    }
  }

  return (
    <div className="flex min-h-screen bg-black">
      {/* ── Sidebar (desktop) ── */}
      <aside className="hidden md:flex flex-col w-56 shrink-0 border-r border-white/6 p-4 sticky top-0 h-screen">
        {/* Logo */}
        <div className="mb-8 px-2">
          <span className="text-[#5DCAA5] font-bold text-lg tracking-tight">InvestAssistant</span>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-1 flex-1">
          {NAV_ITEMS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'glass-card text-[#5DCAA5] bg-[#5DCAA5]/10'
                    : 'text-white/50 hover:text-white/80 hover:bg-white/5'
                }`
              }
            >
              <span className="text-base w-5 text-center">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="flex items-center justify-between px-5 py-3 border-b border-white/6 sticky top-0 bg-black/80 backdrop-blur-md z-30">
          <span className="md:hidden text-[#5DCAA5] font-bold text-base">InvestAssistant</span>
          <span className="hidden md:block" />
          <div className="flex items-center gap-3">
            {wakeMsg && (
              <span className="text-xs text-white/50">{wakeMsg}</span>
            )}
            <button
              onClick={handleWake}
              disabled={waking}
              className="flex items-center gap-1.5 px-3 py-1.5 glass-card text-xs text-white/60 hover:text-white/90 hover:border-white/20 transition-colors disabled:opacity-50"
            >
              <span>{waking ? '⏳' : '⚡'}</span>
              Wake up server
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6">
          {children}
        </main>
      </div>

      {/* ── Bottom nav (mobile) ── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-black/90 backdrop-blur-md border-t border-white/6 z-40 flex">
        {NAV_ITEMS.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs transition-colors ${
                isActive ? 'text-[#5DCAA5]' : 'text-white/40 hover:text-white/70'
              }`
            }
          >
            <span className="text-lg leading-none">{icon}</span>
            <span className="leading-tight">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
