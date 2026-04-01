export default function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="glass-card p-6 text-center">
      <div className="text-3xl mb-2">⚠️</div>
      <p className="text-red-400 mb-4">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-white/10 hover:bg-white/15 rounded-lg text-sm transition-colors"
        >
          Retry
        </button>
      )}
    </div>
  )
}
