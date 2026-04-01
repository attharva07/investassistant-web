import { fmt, fmtPct, clrPnl } from '../utils/format'

export default function HoldingRow({ holding, compact = false }) {
  const { ticker, shares, avg_cost, current_price, pnl, pnl_pct } = holding
  const pnlColor = clrPnl(pnl)

  if (compact) {
    return (
      <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
        <div>
          <span className="font-semibold text-white text-sm">{ticker}</span>
          <span className="text-white/40 text-xs ml-2">{shares} shares</span>
        </div>
        <div className="text-right">
          <p className="text-sm text-white">{fmt(current_price)}</p>
          <p className={`text-xs ${pnlColor}`}>{fmt(pnl)} ({fmtPct(pnl_pct)})</p>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-5 gap-2 py-3 border-b border-white/5 last:border-0 text-sm items-center">
      <div>
        <p className="font-semibold text-white">{ticker}</p>
        <p className="text-white/40 text-xs">{shares} shares</p>
      </div>
      <div className="text-right">
        <p className="text-white/60 text-xs">Avg Cost</p>
        <p className="text-white">{fmt(avg_cost)}</p>
      </div>
      <div className="text-right">
        <p className="text-white/60 text-xs">Price</p>
        <p className="text-white">{fmt(current_price)}</p>
      </div>
      <div className="text-right">
        <p className="text-white/60 text-xs">P&amp;L</p>
        <p className={pnlColor}>{fmt(pnl)}</p>
      </div>
      <div className="text-right">
        <p className="text-white/60 text-xs">Return</p>
        <p className={pnlColor}>{fmtPct(pnl_pct)}</p>
      </div>
    </div>
  )
}
