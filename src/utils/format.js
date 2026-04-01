export function fmt(val, currency = 'USD') {
  if (val == null || isNaN(val)) return '—'
  return Number(val).toLocaleString('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function fmtNum(val) {
  if (val == null || isNaN(val)) return '—'
  return Number(val).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function fmtPct(val) {
  if (val == null || isNaN(val)) return '—'
  const n = Number(val)
  return `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
}

export function clrPnl(val) {
  if (val == null || isNaN(val)) return 'text-white/60'
  return Number(val) >= 0 ? 'text-[#5DCAA5]' : 'text-[#F09595]'
}

export function fmtDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function daysUntil(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  const now = new Date()
  return Math.ceil((d - now) / (1000 * 60 * 60 * 24))
}
