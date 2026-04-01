export default function EmptyState({ icon = '📭', title = 'Nothing here yet', subtitle, action }) {
  return (
    <div className="glass-card p-8 text-center">
      <div className="text-4xl mb-3">{icon}</div>
      <p className="text-white/70 font-medium mb-1">{title}</p>
      {subtitle && <p className="text-white/40 text-sm mb-4">{subtitle}</p>}
      {action}
    </div>
  )
}
