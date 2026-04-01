import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useState, useRef } from 'react'
import { getPortfolio, uploadCSV, logTrade, analyzeStock } from '../api/finance'
import { fmt, fmtPct, clrPnl, fmtNum } from '../utils/format'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorState from '../components/ErrorState'
import EmptyState from '../components/EmptyState'
import HoldingRow from '../components/HoldingRow'
import Modal from '../components/Modal'

function ScoreBar({ score }) {
  const pct = Math.min(Math.max(Number(score) || 0, 0), 100)
  const color = pct >= 65 ? '#5DCAA5' : pct >= 40 ? '#EF9F27' : '#F09595'
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 progress-bar">
        <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="font-bold text-lg" style={{ color }}>{pct}/100</span>
    </div>
  )
}

function OutlookBadge({ outlook }) {
  const map = {
    bullish: 'bg-[#5DCAA5]/20 text-[#5DCAA5]',
    bearish: 'bg-[#F09595]/20 text-[#F09595]',
    neutral: 'bg-white/10 text-white/60',
  }
  const cls = map[(outlook || '').toLowerCase()] || 'bg-white/10 text-white/60'
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${cls}`}>
      {outlook || 'N/A'}
    </span>
  )
}

export default function Portfolio() {
  const qc = useQueryClient()
  const [csvOpen, setCsvOpen] = useState(false)
  const [tradeOpen, setTradeOpen] = useState(false)
  const [csvFile, setCsvFile] = useState(null)
  const [reconcile, setReconcile] = useState(false)
  const [csvResult, setCsvResult] = useState(null)
  const [csvErr, setCsvErr] = useState('')
  const [csvLoading, setCsvLoading] = useState(false)
  const [analyzeTicker, setAnalyzeTicker] = useState('')
  const [analyzeResult, setAnalyzeResult] = useState(null)
  const [analyzeLoading, setAnalyzeLoading] = useState(false)
  const [analyzeErr, setAnalyzeErr] = useState('')
  const fileRef = useRef()

  const [trade, setTrade] = useState({ ticker: '', side: 'buy', shares: '', price: '', date: '' })
  const [tradeErr, setTradeErr] = useState('')
  const [tradeLoading, setTradeLoading] = useState(false)

  const portQ = useQuery({ queryKey: ['portfolio'], queryFn: getPortfolio })

  const port = portQ.data
  const holdings = port?.holdings ?? []
  const totalInvested = port?.total_invested ?? port?.total_cost
  const currentValue  = port?.current_value ?? port?.total_value
  const totalPnl      = port?.total_pnl ?? port?.unrealized_pnl
  const totalPnlPct   = port?.total_pnl_pct ?? port?.return_pct

  async function handleCSVUpload() {
    if (!csvFile) return
    setCsvLoading(true); setCsvErr(''); setCsvResult(null)
    try {
      const res = await uploadCSV(csvFile, reconcile)
      setCsvResult(res)
      qc.invalidateQueries({ queryKey: ['portfolio'] })
    } catch (e) {
      setCsvErr(e?.response?.data?.detail || e.message)
    } finally {
      setCsvLoading(false)
    }
  }

  async function handleLogTrade(e) {
    e.preventDefault()
    setTradeLoading(true); setTradeErr('')
    try {
      await logTrade(trade)
      setTradeOpen(false)
      setTrade({ ticker: '', side: 'buy', shares: '', price: '', date: '' })
      qc.invalidateQueries({ queryKey: ['portfolio'] })
    } catch (e) {
      setTradeErr(e?.response?.data?.detail || e.message)
    } finally {
      setTradeLoading(false)
    }
  }

  async function handleAnalyze() {
    if (!analyzeTicker) return
    setAnalyzeLoading(true); setAnalyzeErr(''); setAnalyzeResult(null)
    try {
      const res = await analyzeStock(analyzeTicker.toUpperCase())
      setAnalyzeResult(res)
    } catch (e) {
      setAnalyzeErr(e?.response?.data?.detail || e.message)
    } finally {
      setAnalyzeLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-white">Portfolio</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setTradeOpen(true)}
            className="px-4 py-2 glass-card text-sm text-white/70 hover:text-white hover:border-white/20 transition-colors"
          >
            + Log Trade
          </button>
          <button
            onClick={() => setCsvOpen(true)}
            className="px-4 py-2 bg-[#5DCAA5]/15 hover:bg-[#5DCAA5]/25 text-[#5DCAA5] rounded-xl text-sm transition-colors border border-[#5DCAA5]/30"
          >
            ↑ Import CSV
          </button>
        </div>
      </div>

      {portQ.isError && <ErrorState message={portQ.error?.message} onRetry={() => qc.invalidateQueries({ queryKey: ['portfolio'] })} />}

      {/* Summary bar */}
      {portQ.isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1,2,3,4].map(i => <div key={i} className="glass-card p-4"><div className="skeleton h-5 w-20 mb-2" /><div className="skeleton h-7 w-28" /></div>)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="glass-card p-4">
            <p className="text-xs text-white/40 mb-1">Invested</p>
            <p className="text-lg font-bold text-white">{fmt(totalInvested)}</p>
          </div>
          <div className="glass-card p-4">
            <p className="text-xs text-white/40 mb-1">Current Value</p>
            <p className="text-lg font-bold text-white">{fmt(currentValue)}</p>
          </div>
          <div className="glass-card p-4">
            <p className="text-xs text-white/40 mb-1">Total P&amp;L</p>
            <p className={`text-lg font-bold ${clrPnl(totalPnl)}`}>{fmt(totalPnl)}</p>
          </div>
          <div className="glass-card p-4">
            <p className="text-xs text-white/40 mb-1">Return</p>
            <p className={`text-lg font-bold ${clrPnl(totalPnlPct)}`}>{fmtPct(totalPnlPct)}</p>
          </div>
        </div>
      )}

      {/* Holdings Table */}
      <div className="glass-card p-5">
        <p className="text-xs text-white/40 uppercase tracking-widest mb-4">Holdings</p>
        {portQ.isLoading ? (
          <div className="space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="skeleton h-12 w-full" />)}</div>
        ) : holdings.length === 0 ? (
          <EmptyState icon="📉" title="No holdings" subtitle="Import a CSV or log a trade to get started" />
        ) : (
          <div>
            {/* Header */}
            <div className="grid grid-cols-5 gap-2 text-xs text-white/30 uppercase tracking-wider pb-2 border-b border-white/5">
              <span>Ticker</span><span className="text-right">Avg Cost</span>
              <span className="text-right">Price</span><span className="text-right">P&amp;L</span>
              <span className="text-right">Return</span>
            </div>
            {holdings.map((h, i) => <HoldingRow key={h.ticker ?? i} holding={h} />)}
          </div>
        )}
      </div>

      {/* Analyze Stock */}
      <div className="glass-card p-5">
        <p className="text-xs text-white/40 uppercase tracking-widest mb-4">Analyze Stock</p>
        <div className="flex gap-2 mb-4">
          <input
            value={analyzeTicker}
            onChange={e => setAnalyzeTicker(e.target.value.toUpperCase())}
            placeholder="Ticker (e.g. AAPL)"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder:text-white/30 text-sm outline-none focus:border-[#5DCAA5]/50"
            onKeyDown={e => e.key === 'Enter' && handleAnalyze()}
          />
          <button
            onClick={handleAnalyze}
            disabled={analyzeLoading || !analyzeTicker}
            className="px-5 py-2.5 bg-[#5DCAA5]/15 hover:bg-[#5DCAA5]/25 text-[#5DCAA5] rounded-xl text-sm transition-colors border border-[#5DCAA5]/30 disabled:opacity-40"
          >
            {analyzeLoading ? <LoadingSpinner size="sm" /> : 'Analyze'}
          </button>
        </div>

        {analyzeErr && <p className="text-[#F09595] text-sm mb-3">{analyzeErr}</p>}

        {analyzeResult && (
          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-xl font-bold text-white">{analyzeResult.ticker}</p>
                <p className="text-white/50 text-sm">{analyzeResult.company_name}</p>
              </div>
              <OutlookBadge outlook={analyzeResult.outlook} />
            </div>

            <div>
              <p className="text-xs text-white/40 mb-2">Score</p>
              <ScoreBar score={analyzeResult.score} />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { l: 'RSI',        v: fmtNum(analyzeResult.rsi) },
                { l: 'MA50',       v: fmt(analyzeResult.ma50) },
                { l: 'MA200',      v: fmt(analyzeResult.ma200) },
                { l: 'Vol Change', v: analyzeResult.volume_change != null ? `${(analyzeResult.volume_change * 100).toFixed(1)}%` : '—' },
              ].map(({ l, v }) => (
                <div key={l} className="bg-white/5 rounded-xl p-3">
                  <p className="text-xs text-white/40 mb-0.5">{l}</p>
                  <p className="font-semibold text-white text-sm">{v}</p>
                </div>
              ))}
            </div>

            {analyzeResult.reasoning && (
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-white/40 uppercase tracking-wider mb-2">Analysis</p>
                <p className="text-white/70 text-sm leading-relaxed">{analyzeResult.reasoning}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Import CSV Modal ── */}
      <Modal open={csvOpen} onClose={() => { setCsvOpen(false); setCsvResult(null); setCsvErr('') }} title="Import CSV">
        <div className="space-y-4">
          <div
            className="border-2 border-dashed border-white/15 rounded-xl p-8 text-center cursor-pointer hover:border-white/30 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={e => setCsvFile(e.target.files[0])} />
            {csvFile ? (
              <p className="text-[#5DCAA5]">📄 {csvFile.name}</p>
            ) : (
              <>
                <p className="text-white/50 mb-1">Click to select CSV</p>
                <p className="text-white/30 text-sm">Trades CSV file</p>
              </>
            )}
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setReconcile(r => !r)}
              className={`w-10 h-5.5 rounded-full transition-colors relative cursor-pointer ${reconcile ? 'bg-[#5DCAA5]' : 'bg-white/10'}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${reconcile ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-white/70">Reconcile existing trades</span>
          </label>

          {csvErr && <p className="text-[#F09595] text-sm">{csvErr}</p>}
          {csvResult && (
            <div className="bg-[#5DCAA5]/10 border border-[#5DCAA5]/20 rounded-xl p-4 text-sm text-[#5DCAA5]">
              <p className="font-semibold mb-1">Import complete</p>
              <pre className="text-xs text-white/60 whitespace-pre-wrap">{JSON.stringify(csvResult, null, 2)}</pre>
            </div>
          )}

          <button
            onClick={handleCSVUpload}
            disabled={!csvFile || csvLoading}
            className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {csvLoading ? <><LoadingSpinner size="sm" /> Uploading…</> : 'Upload'}
          </button>
        </div>
      </Modal>

      {/* ── Log Trade Modal ── */}
      <Modal open={tradeOpen} onClose={() => { setTradeOpen(false); setTradeErr('') }} title="Log Trade">
        <form onSubmit={handleLogTrade} className="space-y-4">
          <div>
            <label className="text-xs text-white/50 mb-1 block">Ticker</label>
            <input
              value={trade.ticker}
              onChange={e => setTrade(t => ({ ...t, ticker: e.target.value.toUpperCase() }))}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-[#5DCAA5]/50"
              placeholder="AAPL"
              required
            />
          </div>

          <div className="flex gap-2">
            {['buy', 'sell'].map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setTrade(t => ({ ...t, side: s }))}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  trade.side === s
                    ? s === 'buy' ? 'bg-[#5DCAA5]/20 text-[#5DCAA5] border border-[#5DCAA5]/30' : 'bg-[#F09595]/20 text-[#F09595] border border-[#F09595]/30'
                    : 'bg-white/5 text-white/40 border border-transparent'
                }`}
              >
                {s.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-white/50 mb-1 block">Shares</label>
              <input
                value={trade.shares}
                onChange={e => setTrade(t => ({ ...t, shares: e.target.value }))}
                type="number" step="any" min="0"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-[#5DCAA5]/50"
                placeholder="10"
                required
              />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Price</label>
              <input
                value={trade.price}
                onChange={e => setTrade(t => ({ ...t, price: e.target.value }))}
                type="number" step="any" min="0"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-[#5DCAA5]/50"
                placeholder="150.00"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-white/50 mb-1 block">Date</label>
            <input
              value={trade.date}
              onChange={e => setTrade(t => ({ ...t, date: e.target.value }))}
              type="date"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-[#5DCAA5]/50"
            />
          </div>

          {tradeErr && <p className="text-[#F09595] text-sm">{tradeErr}</p>}

          <button
            type="submit"
            disabled={tradeLoading}
            className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {tradeLoading ? <><LoadingSpinner size="sm" /> Logging…</> : 'Log Trade'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
