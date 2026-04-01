import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { getNetWorth, getSummary, getAlerts, checkAlerts, getPortfolio } from '../api/finance'
import { fmt, fmtPct, clrPnl } from '../utils/format'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorState from '../components/ErrorState'
import HoldingRow from '../components/HoldingRow'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-white/5 rounded-lg ${className}`} />
}

export default function Dashboard() {
  const qc = useQueryClient()
  const [slow, setSlow] = useState(false)
  const [checkingAlerts, setCheckingAlerts] = useState(false)
  const [alertResult, setAlertResult] = useState(null)

  const nwQ = useQuery({ queryKey: ['networth'], queryFn: getNetWorth })
  const sumQ = useQuery({ queryKey: ['summary'], queryFn: getSummary })
  const alertsQ = useQuery({ queryKey: ['alerts'], queryFn: getAlerts })
  const portQ = useQuery({ queryKey: ['portfolio'], queryFn: getPortfolio })

  const loading = nwQ.isLoading || sumQ.isLoading || portQ.isLoading

  useEffect(() => {
    const t = setTimeout(() => { if (loading) setSlow(true) }, 5000)
    if (!loading) { setSlow(false); clearTimeout(t) }
    return () => clearTimeout(t)
  }, [loading])

  function refresh() {
    qc.invalidateQueries()
  }

  async function handleCheckAlerts() {
    setCheckingAlerts(true)
    try {
      const res = await checkAlerts()
      setAlertResult(res)
      qc.invalidateQueries({ queryKey: ['alerts'] })
    } catch (e) {
      setAlertResult({ error: e.message })
    } finally {
      setCheckingAlerts(false)
    }
  }

  const nw = nwQ.data
  const sum = sumQ.data
  const port = portQ.data
  const alerts = alertsQ.data
  const activeAlerts = Array.isArray(alerts) ? alerts.filter(a => !a.triggered) : []
  const topHoldings = Array.isArray(port?.holdings) ? port.holdings.slice(0, 3) : []

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{greeting()}, Atharva</h1>
          <p className="text-white/40 text-sm mt-0.5">Here's your financial overview</p>
        </div>
        <button onClick={refresh}
          className="flex items-center gap-2 px-3 py-2 glass-card text-white/60 hover:text-white/90 text-sm transition-colors rounded-xl">
          <span>↻</span> Refresh
        </button>
      </div>

      {slow && (
        <div className="glass-card-amber px-4 py-3 flex items-center gap-2 text-sm">
          <span>⏳</span>
          <span className="text-[#EF9F27]">Waking up server — Render cold start can take up to 30s…</span>
        </div>
      )}

      {nwQ.isError && <ErrorState message={nwQ.error?.message} onRetry={refresh} />}

      {/* Net Worth */}
      <div className="glass-card-green p-5">
        <p className="text-xs text-[#5DCAA5]/70 uppercase tracking-widest mb-2">Net Worth</p>
        {loading
          ? <Skeleton className="h-10 w-48 mb-4" />
          : <p className="text-4xl font-bold text-white mb-4">{fmt(nw?.net_worth)}</p>
        }
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Total Assets', val: nw?.total_assets, neg: false },
            { label: 'Total Debt', val: nw?.credit_card_debt, neg: true },
            { label: 'Cash Flow', val: sum?.monthly_cashflow, pos: true },
          ].map(({ label, val, neg, pos }) => (
            <div key={label} className="bg-black/20 rounded-xl p-3">
              <p className="text-xs text-white/40 mb-1">{label}</p>
              {loading
                ? <Skeleton className="h-5 w-20" />
                : <p className={`font-semibold ${neg ? 'text-[#F09595]' : pos && val > 0 ? 'text-[#5DCAA5]' : 'text-white'}`}>
                    {fmt(val)}
                  </p>
              }
            </div>
          ))}
        </div>
      </div>

      {/* Portfolio + Savings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card-blue p-5">
          <p className="text-xs text-blue-300/70 uppercase tracking-widest mb-3">Portfolio</p>
          {loading
            ? <div className="space-y-2"><Skeleton className="h-7 w-36" /><Skeleton className="h-4 w-24" /></div>
            : <>
                <p className="text-2xl font-bold text-white">{fmt(port?.current_value)}</p>
                <p className={`text-sm mt-1 ${port?.total_gain_loss >= 0 ? 'text-[#5DCAA5]' : 'text-[#F09595]'}`}>
                  {port?.total_gain_loss >= 0 ? '+' : ''}{fmt(port?.total_gain_loss)}&nbsp;
                  ({port?.total_gain_loss_pct?.toFixed(2)}%)
                </p>
              </>
          }
        </div>

        <div className="glass-card-purple p-5">
          <p className="text-xs text-purple-300/70 uppercase tracking-widest mb-3">Savings &amp; Cash</p>
          {loading
            ? <div className="space-y-2"><Skeleton className="h-7 w-36" /><Skeleton className="h-4 w-24" /></div>
            : <>
                <p className="text-2xl font-bold text-white">
                  {fmt((nw?.checking_total ?? 0) + (nw?.savings_total ?? 0))}
                </p>
                <p className="text-sm text-white/50 mt-1">
                  Checking: {fmt(nw?.checking_total)} | Savings: {fmt(nw?.savings_total)}
                </p>
              </>
          }
        </div>
      </div>

      {/* Active Alerts Banner */}
      {activeAlerts.length > 0 && (
        <div className="glass-card-amber px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xl">🔔</span>
            <div>
              <p className="text-[#EF9F27] font-semibold text-sm">
                {activeAlerts.length} alert{activeAlerts.length > 1 ? 's' : ''} active
              </p>
              <p className="text-white/50 text-xs">Check your alerts for details</p>
            </div>
          </div>
          <button onClick={handleCheckAlerts} disabled={checkingAlerts}
            className="px-3 py-1.5 bg-[#EF9F27]/20 hover:bg-[#EF9F27]/30 text-[#EF9F27] text-sm rounded-lg transition-colors disabled:opacity-50">
            {checkingAlerts ? 'Checking…' : 'Check Alerts'}
          </button>
        </div>
      )}

      {alertResult && (
        <div className="glass-card p-4 text-sm text-white/70">
          <pre className="whitespace-pre-wrap">{JSON.stringify(alertResult, null, 2)}</pre>
        </div>
      )}

      {/* Top Holdings */}
      <div className="glass-card p-5">
        <p className="text-xs text-white/40 uppercase tracking-widest mb-3">Top Holdings</p>
        {portQ.isLoading
          ? <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : topHoldings.length === 0
            ? <p className="text-white/40 text-sm py-4 text-center">No holdings yet — upload your Robinhood CSV in Portfolio</p>
            : topHoldings.map((h, i) => <HoldingRow key={h.ticker ?? i} holding={h} compact />)
        }
      </div>
    </div>
  )
}