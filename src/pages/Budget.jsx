import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  getBudgets, createBudget,
  getGoals, createGoal,
  getAlerts, createAlert, checkAlerts,
} from '../api/finance'
import { fmt, fmtDate, fmtPct } from '../utils/format'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorState from '../components/ErrorState'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'

const ALERT_TYPES = ['price', 'due_date', 'budget']
const DIRECTIONS  = ['above', 'below']

function BudgetCard({ budget }) {
  const spent = budget.spent ?? 0
  const limit = budget.limit ?? budget.amount ?? 1
  const pct   = Math.min((spent / limit) * 100, 100)
  const color = pct >= 100 ? '#F09595' : pct >= 80 ? '#EF9F27' : '#5DCAA5'

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="font-semibold text-white">{budget.category ?? budget.name}</p>
        <p className="text-sm text-white/60">{fmt(spent)} <span className="text-white/30">/ {fmt(limit)}</span></p>
      </div>
      <div className="progress-bar mb-1">
        <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <p className="text-xs" style={{ color }}>{pct.toFixed(0)}% used</p>
    </div>
  )
}

function GoalCard({ goal }) {
  const current = goal.current_amount ?? goal.current ?? 0
  const target  = goal.target_amount  ?? goal.target  ?? 1
  const pct     = Math.min((current / target) * 100, 100)

  return (
    <div className="glass-card p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-semibold text-white">{goal.name}</p>
          {goal.target_date && (
            <p className="text-xs text-white/40">{fmtDate(goal.target_date)}</p>
          )}
        </div>
        <p className="text-sm text-white/60">{fmt(current)}<span className="text-white/30"> / {fmt(target)}</span></p>
      </div>
      <div className="progress-bar mb-1">
        <div className="progress-bar-fill" style={{ width: `${pct}%`, background: '#5DCAA5' }} />
      </div>
      <p className="text-xs text-[#5DCAA5]">{pct.toFixed(0)}% complete</p>
    </div>
  )
}

function AlertCard({ alert }) {
  const triggered = alert.triggered
  return (
    <div className="glass-card p-4 flex items-center justify-between gap-4">
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-white/60">{alert.type}</span>
          {triggered
            ? <span className="text-xs px-2 py-0.5 rounded-full bg-[#5DCAA5]/20 text-[#5DCAA5]">Triggered</span>
            : <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-white/40">Watching</span>
          }
        </div>
        <p className="text-white/70 text-sm">
          {alert.ticker && <span className="text-white font-semibold mr-1">{alert.ticker}</span>}
          {alert.condition ?? `${alert.direction ?? ''} ${fmt(alert.threshold)}`}
        </p>
      </div>
    </div>
  )
}

export default function Budget() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('budget')
  const [addBudgetOpen, setAddBudgetOpen] = useState(false)
  const [addGoalOpen, setAddGoalOpen] = useState(false)
  const [addAlertOpen, setAddAlertOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [checkingAlerts, setCheckingAlerts] = useState(false)
  const [checkResult, setCheckResult] = useState(null)

  const [budgetForm, setBudgetForm] = useState({ category: '', amount: '' })
  const [goalForm, setGoalForm] = useState({ name: '', target_amount: '', current_amount: '', target_date: '' })
  const [alertForm, setAlertForm] = useState({ type: 'price', ticker: '', direction: 'above', threshold: '' })

  const budgetsQ = useQuery({ queryKey: ['budgets'], queryFn: getBudgets })
  const goalsQ   = useQuery({ queryKey: ['goals'],   queryFn: getGoals })
  const alertsQ  = useQuery({ queryKey: ['alerts'],  queryFn: getAlerts })

  const budgets = budgetsQ.data ?? []
  const goals   = goalsQ.data ?? []
  const alerts  = alertsQ.data ?? []

  const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-[#5DCAA5]/50 placeholder:text-white/30'
  const labelCls = 'text-xs text-white/50 mb-1 block'

  async function handleAddBudget(e) {
    e.preventDefault(); setLoading(true); setErr('')
    try {
      await createBudget(budgetForm)
      setAddBudgetOpen(false); setBudgetForm({ category: '', amount: '' })
      qc.invalidateQueries({ queryKey: ['budgets'] })
    } catch (ex) { setErr(ex?.response?.data?.detail || ex.message) }
    finally { setLoading(false) }
  }

  async function handleAddGoal(e) {
    e.preventDefault(); setLoading(true); setErr('')
    try {
      await createGoal(goalForm)
      setAddGoalOpen(false); setGoalForm({ name: '', target_amount: '', current_amount: '', target_date: '' })
      qc.invalidateQueries({ queryKey: ['goals'] })
    } catch (ex) { setErr(ex?.response?.data?.detail || ex.message) }
    finally { setLoading(false) }
  }

  async function handleAddAlert(e) {
    e.preventDefault(); setLoading(true); setErr('')
    try {
      await createAlert(alertForm)
      setAddAlertOpen(false); setAlertForm({ type: 'price', ticker: '', direction: 'above', threshold: '' })
      qc.invalidateQueries({ queryKey: ['alerts'] })
    } catch (ex) { setErr(ex?.response?.data?.detail || ex.message) }
    finally { setLoading(false) }
  }

  async function handleCheckAlerts() {
    setCheckingAlerts(true); setCheckResult(null)
    try {
      const res = await checkAlerts()
      setCheckResult(res)
      qc.invalidateQueries({ queryKey: ['alerts'] })
    } catch (ex) { setCheckResult({ error: ex.message }) }
    finally { setCheckingAlerts(false) }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-white">Budget</h1>

      {/* Tab bar */}
      <div className="flex gap-1 glass-card p-1 w-fit">
        {['budget', 'goals', 'alerts'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-[#5DCAA5]/20 text-[#5DCAA5]' : 'text-white/40 hover:text-white/70'}`}
          >{t}</button>
        ))}
      </div>

      {/* ── Budget Tab ── */}
      {tab === 'budget' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { setAddBudgetOpen(true); setErr('') }}
              className="px-4 py-2 bg-[#5DCAA5]/15 hover:bg-[#5DCAA5]/25 text-[#5DCAA5] rounded-xl text-sm transition-colors border border-[#5DCAA5]/30">
              + Add Budget
            </button>
          </div>
          {budgetsQ.isError && <ErrorState message={budgetsQ.error?.message} onRetry={() => qc.invalidateQueries({ queryKey: ['budgets'] })} />}
          {budgetsQ.isLoading
            ? <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-24 rounded-2xl" />)}</div>
            : budgets.length === 0
              ? <EmptyState icon="🎯" title="No budgets" subtitle="Set spending limits for your categories" />
              : <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{budgets.map((b, i) => <BudgetCard key={b.id ?? b._id ?? i} budget={b} />)}</div>
          }
        </div>
      )}

      {/* ── Goals Tab ── */}
      {tab === 'goals' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { setAddGoalOpen(true); setErr('') }}
              className="px-4 py-2 bg-[#5DCAA5]/15 hover:bg-[#5DCAA5]/25 text-[#5DCAA5] rounded-xl text-sm transition-colors border border-[#5DCAA5]/30">
              + Add Goal
            </button>
          </div>
          {goalsQ.isError && <ErrorState message={goalsQ.error?.message} onRetry={() => qc.invalidateQueries({ queryKey: ['goals'] })} />}
          {goalsQ.isLoading
            ? <div className="space-y-3">{[1,2].map(i => <div key={i} className="skeleton h-24 rounded-2xl" />)}</div>
            : goals.length === 0
              ? <EmptyState icon="🏆" title="No goals" subtitle="Set savings goals to track your progress" />
              : <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{goals.map((g, i) => <GoalCard key={g.id ?? g._id ?? i} goal={g} />)}</div>
          }
        </div>
      )}

      {/* ── Alerts Tab ── */}
      {tab === 'alerts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <button onClick={handleCheckAlerts} disabled={checkingAlerts}
              className="px-4 py-2 glass-card text-white/60 hover:text-white/90 text-sm transition-colors disabled:opacity-50 flex items-center gap-2">
              {checkingAlerts ? <><LoadingSpinner size="sm" />Checking…</> : '🔔 Check All Alerts'}
            </button>
            <button onClick={() => { setAddAlertOpen(true); setErr('') }}
              className="px-4 py-2 bg-[#5DCAA5]/15 hover:bg-[#5DCAA5]/25 text-[#5DCAA5] rounded-xl text-sm transition-colors border border-[#5DCAA5]/30">
              + Add Alert
            </button>
          </div>
          {checkResult && (
            <div className="glass-card p-4 text-sm text-white/60">
              <pre className="whitespace-pre-wrap">{JSON.stringify(checkResult, null, 2)}</pre>
            </div>
          )}
          {alertsQ.isError && <ErrorState message={alertsQ.error?.message} onRetry={() => qc.invalidateQueries({ queryKey: ['alerts'] })} />}
          {alertsQ.isLoading
            ? <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-16 rounded-2xl" />)}</div>
            : alerts.length === 0
              ? <EmptyState icon="🔕" title="No alerts" subtitle="Set price or budget alerts" />
              : <div className="space-y-3">{alerts.map((a, i) => <AlertCard key={a.id ?? a._id ?? i} alert={a} />)}</div>
          }
        </div>
      )}

      {/* ── Add Budget Modal ── */}
      <Modal open={addBudgetOpen} onClose={() => setAddBudgetOpen(false)} title="Add Budget">
        <form onSubmit={handleAddBudget} className="space-y-4">
          <div><label className={labelCls}>Category</label>
            <input value={budgetForm.category} onChange={e => setBudgetForm(f => ({ ...f, category: e.target.value }))} className={inputCls} placeholder="e.g. Food" required />
          </div>
          <div><label className={labelCls}>Monthly Limit ($)</label>
            <input value={budgetForm.amount} onChange={e => setBudgetForm(f => ({ ...f, amount: e.target.value }))} className={inputCls} type="number" step="any" min="0" placeholder="500" required />
          </div>
          {err && <p className="text-[#F09595] text-sm">{err}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 flex justify-center items-center gap-2">
            {loading ? <><LoadingSpinner size="sm" />Adding…</> : 'Add Budget'}
          </button>
        </form>
      </Modal>

      {/* ── Add Goal Modal ── */}
      <Modal open={addGoalOpen} onClose={() => setAddGoalOpen(false)} title="Add Goal">
        <form onSubmit={handleAddGoal} className="space-y-4">
          <div><label className={labelCls}>Goal Name</label>
            <input value={goalForm.name} onChange={e => setGoalForm(f => ({ ...f, name: e.target.value }))} className={inputCls} placeholder="Emergency Fund" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Target ($)</label>
              <input value={goalForm.target_amount} onChange={e => setGoalForm(f => ({ ...f, target_amount: e.target.value }))} className={inputCls} type="number" step="any" min="0" placeholder="10000" required />
            </div>
            <div><label className={labelCls}>Current ($)</label>
              <input value={goalForm.current_amount} onChange={e => setGoalForm(f => ({ ...f, current_amount: e.target.value }))} className={inputCls} type="number" step="any" min="0" placeholder="0" />
            </div>
          </div>
          <div><label className={labelCls}>Target Date</label>
            <input value={goalForm.target_date} onChange={e => setGoalForm(f => ({ ...f, target_date: e.target.value }))} className={inputCls} type="date" />
          </div>
          {err && <p className="text-[#F09595] text-sm">{err}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 flex justify-center items-center gap-2">
            {loading ? <><LoadingSpinner size="sm" />Adding…</> : 'Add Goal'}
          </button>
        </form>
      </Modal>

      {/* ── Add Alert Modal ── */}
      <Modal open={addAlertOpen} onClose={() => setAddAlertOpen(false)} title="Add Alert">
        <form onSubmit={handleAddAlert} className="space-y-4">
          <div><label className={labelCls}>Alert Type</label>
            <select value={alertForm.type} onChange={e => setAlertForm(f => ({ ...f, type: e.target.value }))} className={inputCls + ' appearance-none'}>
              {ALERT_TYPES.map(t => <option key={t} value={t} className="bg-gray-900">{t}</option>)}
            </select>
          </div>
          {alertForm.type === 'price' && (
            <div><label className={labelCls}>Ticker</label>
              <input value={alertForm.ticker} onChange={e => setAlertForm(f => ({ ...f, ticker: e.target.value.toUpperCase() }))} className={inputCls} placeholder="AAPL" />
            </div>
          )}
          <div><label className={labelCls}>Direction</label>
            <div className="flex gap-2">
              {DIRECTIONS.map(d => (
                <button key={d} type="button" onClick={() => setAlertForm(f => ({ ...f, direction: d }))}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors capitalize ${alertForm.direction === d ? 'bg-[#5DCAA5]/20 text-[#5DCAA5] border border-[#5DCAA5]/30' : 'bg-white/5 text-white/40 border border-transparent'}`}>
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div><label className={labelCls}>Threshold</label>
            <input value={alertForm.threshold} onChange={e => setAlertForm(f => ({ ...f, threshold: e.target.value }))} className={inputCls} type="number" step="any" placeholder="150.00" required />
          </div>
          {err && <p className="text-[#F09595] text-sm">{err}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 flex justify-center items-center gap-2">
            {loading ? <><LoadingSpinner size="sm" />Adding…</> : 'Add Alert'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
