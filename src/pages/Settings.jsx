import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { checkHealth } from '../api/finance'
import LoadingSpinner from '../components/LoadingSpinner'

const DEFAULT_BASE_URL = 'https://investassistant-z1cx.onrender.com'

export default function Settings() {
  const navigate = useNavigate()
  const [apiKey, setApiKey]   = useState(() => localStorage.getItem('ia_api_key') || '')
  const [baseUrl, setBaseUrl] = useState(() => localStorage.getItem('ia_base_url') || DEFAULT_BASE_URL)
  const [showKey, setShowKey] = useState(false)
  const [saved, setSaved]     = useState(false)
  const [testStatus, setTestStatus] = useState(null) // null | 'ok' | 'err'
  const [testMsg, setTestMsg]       = useState('')
  const [testing, setTesting]       = useState(false)

  function handleSave() {
    localStorage.setItem('ia_api_key', apiKey.trim())
    localStorage.setItem('ia_base_url', baseUrl.trim() || DEFAULT_BASE_URL)
    setSaved(true)
    setTimeout(() => { setSaved(false); navigate('/') }, 1200)
  }

  async function handleTest() {
    setTesting(true); setTestStatus(null); setTestMsg('')
    // Temporarily apply values so the request uses them
    const prev_key = localStorage.getItem('ia_api_key')
    const prev_url = localStorage.getItem('ia_base_url')
    localStorage.setItem('ia_api_key', apiKey.trim())
    localStorage.setItem('ia_base_url', baseUrl.trim() || DEFAULT_BASE_URL)
    try {
      await checkHealth()
      setTestStatus('ok')
      setTestMsg('Connected! Server is healthy.')
    } catch (e) {
      setTestStatus('err')
      setTestMsg(e?.response?.data?.detail || e.message || 'Connection failed')
      // Restore previous values on failure
      localStorage.setItem('ia_api_key', prev_key || '')
      localStorage.setItem('ia_base_url', prev_url || '')
    } finally {
      setTesting(false)
    }
  }

  function handleClear() {
    if (!confirm('Clear all stored data? This will remove your API key and settings.')) return
    localStorage.removeItem('ia_api_key')
    localStorage.removeItem('ia_base_url')
    setApiKey('')
    setBaseUrl(DEFAULT_BASE_URL)
  }

  const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#5DCAA5]/50 placeholder:text-white/30 font-mono'

  const noKey = !localStorage.getItem('ia_api_key')

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        {noKey && (
          <div className="mt-3 glass-card-amber px-4 py-3 text-sm text-[#EF9F27] flex items-center gap-2">
            <span>⚠️</span> Enter your API key to get started
          </div>
        )}
      </div>

      <div className="glass-card p-6 space-y-5">
        <h2 className="text-base font-semibold text-white border-b border-white/8 pb-3">API Configuration</h2>

        {/* API Key */}
        <div>
          <label className="text-xs text-white/50 mb-1.5 block">API Key</label>
          <div className="relative">
            <input
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              type={showKey ? 'text' : 'password'}
              placeholder="Enter your API key"
              className={inputCls + ' pr-12'}
            />
            <button
              onClick={() => setShowKey(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors text-sm"
              type="button"
            >
              {showKey ? '🙈' : '👁️'}
            </button>
          </div>
        </div>

        {/* Base URL */}
        <div>
          <label className="text-xs text-white/50 mb-1.5 block">Base URL</label>
          <input
            value={baseUrl}
            onChange={e => setBaseUrl(e.target.value)}
            placeholder={DEFAULT_BASE_URL}
            className={inputCls}
          />
          <p className="text-xs text-white/30 mt-1">Default: {DEFAULT_BASE_URL}</p>
        </div>

        {/* Test connection status */}
        {testStatus === 'ok' && (
          <div className="flex items-center gap-2 text-[#5DCAA5] text-sm bg-[#5DCAA5]/10 rounded-xl px-4 py-3">
            <span>✓</span> {testMsg}
          </div>
        )}
        {testStatus === 'err' && (
          <div className="flex items-center gap-2 text-[#F09595] text-sm bg-[#F09595]/10 rounded-xl px-4 py-3">
            <span>✗</span> {testMsg}
          </div>
        )}

        {/* Buttons */}
        <div className="flex flex-col gap-3 pt-1">
          <button
            onClick={handleSave}
            disabled={!apiKey.trim()}
            className="w-full py-3 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors border border-[#5DCAA5]/30 disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {saved ? '✓ Saved! Redirecting…' : 'Save & Go to Dashboard'}
          </button>

          <button
            onClick={handleTest}
            disabled={testing || !apiKey.trim()}
            className="w-full py-3 glass-card hover:bg-white/6 text-white/70 rounded-xl text-sm font-medium transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {testing ? <><LoadingSpinner size="sm" />Testing…</> : '⚡ Test Connection'}
          </button>

          <button
            onClick={handleClear}
            className="w-full py-3 bg-[#F09595]/10 hover:bg-[#F09595]/20 text-[#F09595] rounded-xl text-sm font-medium transition-colors border border-[#F09595]/20"
          >
            🗑️ Clear All Data
          </button>
        </div>
      </div>

      <div className="glass-card p-5">
        <h2 className="text-base font-semibold text-white mb-3">About</h2>
        <p className="text-white/40 text-sm">InvestAssistant — Personal Finance Dashboard</p>
        <p className="text-white/25 text-xs mt-1">Data is stored only in your browser's localStorage</p>
      </div>
    </div>
  )
}
