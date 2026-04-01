import { useState } from 'react'
import { getReport } from '../api/finance'
import { fmt, fmtPct, clrPnl } from '../utils/format'
import LoadingSpinner from '../components/LoadingSpinner'

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
]

const currentYear  = new Date().getFullYear()
const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - i)

export default function Report() {
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year,  setYear]  = useState(currentYear)
  const [data,  setData]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  async function fetchReport() {
    setLoading(true); setErr(''); setData(null)
    try {
      const res = await getReport(month, year)
      setData(res)
    } catch (e) {
      setErr(e?.response?.data?.detail || e.message)
    } finally {
      setLoading(false)
    }
  }

  const selectCls = 'bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-[#5DCAA5]/50 appearance-none'

  // Spending categories from report
  const categories = data?.spending_by_category ?? data?.categories ?? {}
  const totalSpending = data?.total_spending ?? data?.total_expenses ?? Object.values(categories).reduce((a, b) => a + b, 0) ?? 0
  const maxCat = Object.values(categories).reduce((a, b) => Math.max(a, b), 0) || 1

  const goals = data?.goals ?? data?.savings_goals ?? []

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-white">Monthly Report</h1>

      {/* Picker */}
      <div className="glass-card p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-xs text-white/40 mb-1 block">Month</label>
            <select value={month} onChange={e => setMonth(Number(e.target.value))} className={selectCls}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1} className="bg-gray-900">{m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-white/40 mb-1 block">Year</label>
            <select value={year} onChange={e => setYear(Number(e.target.value))} className={selectCls}>
              {YEARS.map(y => <option key={y} value={y} className="bg-gray-900">{y}</option>)}
            </select>
          </div>
          <button
            onClick={fetchReport}
            disabled={loading}
            className="px-6 py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors border border-[#5DCAA5]/30 disabled:opacity-40 flex items-center gap-2"
          >
            {loading ? <><LoadingSpinner size="sm" />Fetching…</> : 'Fetch Report'}
          </button>
        </div>
        {err && <p className="text-[#F09595] text-sm mt-3">{err}</p>}
      </div>

      {data && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="glass-card-green p-4">
              <p className="text-xs text-[#5DCAA5]/60 mb-1">Income</p>
              <p className="text-lg font-bold text-white">{fmt(data.total_income ?? data.income)}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-white/40 mb-1">Spending</p>
              <p className="text-lg font-bold text-[#F09595]">{fmt(totalSpending)}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-white/40 mb-1">Net Worth Δ</p>
              <p className={`text-lg font-bold ${clrPnl(data.net_worth_change)}`}>{fmt(data.net_worth_change)}</p>
            </div>
            <div className="glass-card-blue p-4">
              <p className="text-xs text-blue-300/60 mb-1">Portfolio P&amp;L</p>
              <p className={`text-lg font-bold ${clrPnl(data.portfolio_pnl)}`}>{fmt(data.portfolio_pnl)}</p>
            </div>
          </div>

          {/* Spending by Category */}
          {Object.keys(categories).length > 0 && (
            <div className="glass-card p-5">
              <p className="text-xs text-white/40 uppercase tracking-widest mb-4">Spending by Category</p>
              <div className="space-y-3">
                {Object.entries(categories)
                  .sort(([,a],[,b]) => b - a)
                  .map(([cat, amt]) => {
                    const pct = (amt / maxCat) * 100
                    return (
                      <div key={cat}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-white/70 capitalize">{cat}</span>
                          <span className="text-sm text-white">{fmt(amt)}</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-bar-fill" style={{ width: `${pct}%`, background: '#5DCAA5' }} />
                        </div>
                      </div>
                    )
                  })}
              </div>
            </div>
          )}

          {/* Savings Goals */}
          {goals.length > 0 && (
            <div className="glass-card-purple p-5">
              <p className="text-xs text-purple-300/60 uppercase tracking-widest mb-4">Savings Goals Progress</p>
              <div className="space-y-4">
                {goals.map((g, i) => {
                  const current = g.current_amount ?? g.current ?? 0
                  const target  = g.target_amount  ?? g.target  ?? 1
                  const pct     = Math.min((current / target) * 100, 100)
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium text-white">{g.name}</span>
                        <span className="text-sm text-white/60">{fmt(current)} / {fmt(target)}</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-bar-fill" style={{ width: `${pct}%`, background: '#a855f7' }} />
                      </div>
                      <p className="text-xs text-purple-400 mt-0.5">{pct.toFixed(0)}%</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Raw data fallback if no specific fields */}
          {Object.keys(categories).length === 0 && goals.length === 0 && (
            <div className="glass-card p-5">
              <p className="text-xs text-white/40 uppercase tracking-widest mb-3">Report Data</p>
              <pre className="text-white/60 text-xs whitespace-pre-wrap">{JSON.stringify(data, null, 2)}</pre>
            </div>
          )}
        </>
      )}

      {!data && !loading && (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-3">📊</p>
          <p className="text-white/50">Select a month and year, then click Fetch Report</p>
        </div>
      )}
    </div>
  )
}
