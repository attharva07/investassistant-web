import LoadingSpinner from './LoadingSpinner'

export default function StatCard({ label, value, sub, variant = '', loading = false, className = '' }) {
  const cardClass = variant ? `glass-card-${variant}` : 'glass-card'
  return (
    <div className={`${cardClass} p-4 ${className}`}>
      <p className="text-xs text-white/40 uppercase tracking-wider mb-1">{label}</p>
      {loading ? (
        <div className="skeleton h-7 w-32 mt-1" />
      ) : (
        <p className="text-xl font-bold text-white">{value}</p>
      )}
      {sub && !loading && <p className="text-xs text-white/50 mt-0.5">{sub}</p>}
    </div>
  )
}
