import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  getAccounts, createAccount, addAccountTransaction,
  getCards, createCard, addCardTransaction,
} from '../api/finance'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorState from '../components/ErrorState'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'

const ACCOUNT_TYPES = ['checking', 'savings', 'investment', 'other']
const ACCOUNT_COLORS = {
  checking:   'bg-blue-500/20 text-blue-300',
  savings:    'bg-purple-500/20 text-purple-300',
  investment: 'bg-[#5DCAA5]/20 text-[#5DCAA5]',
  other:      'bg-white/10 text-white/60',
}

function fmt(n) {
  if (n == null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function daysUntil(d) {
  if (!d) return null
  const diff = new Date(d) - new Date()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function AccountCard({ account, onAddTx }) {
  const [open, setOpen] = useState(false)
  const txns = account.transactions ?? []

  return (
    <div className="glass-card overflow-hidden">
      <button
        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors text-left"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-3">
          <div>
            <p className="font-semibold text-white">{account.name}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full ${ACCOUNT_COLORS[account.account_type] || ACCOUNT_COLORS.other}`}>
              {account.account_type}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-xl font-bold text-white">{fmt(account.balance)}</p>
          <span className="text-white/30 text-sm">{open ? '▲' : '▼'}</span>
        </div>
      </button>

      {open && (
        <div className="border-t border-white/5 px-4 pb-4">
          <div className="flex items-center justify-between py-3 mb-2">
            <p className="text-xs text-white/40 uppercase tracking-wider">Transactions</p>
            <button
              onClick={() => onAddTx(account)}
              className="text-xs px-3 py-1.5 glass-card text-[#5DCAA5] border-[#5DCAA5]/30 hover:bg-[#5DCAA5]/10 transition-colors rounded-xl"
            >
              + Add Transaction
            </button>
          </div>
          {txns.length === 0 ? (
            <p className="text-white/30 text-sm py-2">No transactions yet</p>
          ) : (
            <div className="space-y-1">
              {txns.slice(-10).reverse().map((tx, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 text-sm border-b border-white/5 last:border-0">
                  <div>
                    <p className="text-white/80">{tx.note || tx.action}</p>
                    <p className="text-white/30 text-xs">{fmtDate(tx.date)}</p>
                  </div>
                  <p className={tx.action === 'deposit' ? 'text-[#5DCAA5]' : 'text-[#F09595]'}>
                    {tx.action === 'deposit' ? '+' : '-'}{fmt(tx.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function CardItem({ card, onAddCharge }) {
  const limit = card.credit_limit ?? 0
  const balance = card.balance ?? 0
  const pct = limit > 0 ? Math.min((balance / limit) * 100, 100) : 0
  const barColor = pct > 90 ? '#F09595' : pct > 75 ? '#EF9F27' : '#5DCAA5'
  const days = daysUntil(card.due_date)
  const dueSoon = days != null && days <= 3

  return (
    <div className="glass-card p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-semibold text-white">{card.name}</p>
          {card.interest_rate != null && (
            <p className="text-xs text-white/40">APR: {card.interest_rate}%</p>
          )}
        </div>
        <button
          onClick={() => onAddCharge(card)}
          className="text-xs px-3 py-1.5 glass-card text-[#5DCAA5] border-[#5DCAA5]/30 hover:bg-[#5DCAA5]/10 transition-colors rounded-xl"
        >
          + Charge
        </button>
      </div>

      <div className="flex items-end justify-between mb-2">
        <div>
          <p className="text-xs text-white/40 mb-0.5">Balance / Limit</p>
          <p className="font-bold text-white">{fmt(balance)}&nbsp;
            <span className="text-white/40 font-normal text-sm">/ {fmt(limit)}</span>
          </p>
        </div>
        {card.due_date && (
          <p className={`text-xs ${dueSoon ? 'text-[#F09595] font-semibold' : 'text-white/40'}`}>
            Due {fmtDate(card.due_date)}{dueSoon ? ' !' : ''}
          </p>
        )}
      </div>

      <div className="w-full bg-white/10 rounded-full h-1.5">
        <div className="h-1.5 rounded-full transition-all" style={{ width: `${pct}%`, background: barColor }} />
      </div>
      <p className="text-xs text-white/30 mt-1">{pct.toFixed(0)}% utilization</p>
    </div>
  )
}

export default function Money() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('accounts')

  const [addAccOpen, setAddAccOpen] = useState(false)
  const [addTxOpen, setAddTxOpen] = useState(false)
  const [addCardOpen, setAddCardOpen] = useState(false)
  const [addChargeOpen, setAddChargeOpen] = useState(false)
  const [activeItem, setActiveItem] = useState(null)

  const [accForm, setAccForm] = useState({ name: '', account_type: 'checking', balance: '' })
  const [txForm, setTxForm] = useState({ action: 'deposit', amount: '', note: '' })
  const [cardForm, setCardForm] = useState({ name: '', credit_limit: '', interest_rate: '', due_date: '' })
  const [chargeForm, setChargeForm] = useState({ amount: '', category: '', note: '' })
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  const accQ = useQuery({ queryKey: ['accounts'], queryFn: getAccounts })
  const cardQ = useQuery({ queryKey: ['cards'], queryFn: getCards })

  const accounts = accQ.data ?? []
  const cards = cardQ.data ?? []

  async function handleAddAccount(e) {
    e.preventDefault(); setLoading(true); setErr('')
    try {
      await createAccount({
        name: accForm.name,
        account_type: accForm.account_type,
        balance: parseFloat(accForm.balance) || 0,
        interest_rate: 0,
      })
      setAddAccOpen(false)
      setAccForm({ name: '', account_type: 'checking', balance: '' })
      qc.invalidateQueries({ queryKey: ['accounts'] })
    } catch (ex) { setErr(ex?.response?.data?.detail || ex.message) }
    finally { setLoading(false) }
  }

  async function handleAddTx(e) {
    e.preventDefault(); setLoading(true); setErr('')
    try {
      await addAccountTransaction({
        account_id: activeItem?.id,
        action: txForm.action,
        amount: parseFloat(txForm.amount),
        note: txForm.note || null,
      })
      setAddTxOpen(false)
      setTxForm({ action: 'deposit', amount: '', note: '' })
      qc.invalidateQueries({ queryKey: ['accounts'] })
    } catch (ex) { setErr(ex?.response?.data?.detail || ex.message) }
    finally { setLoading(false) }
  }

  async function handleAddCard(e) {
    e.preventDefault(); setLoading(true); setErr('')
    try {
      await createCard({
        name: cardForm.name,
        credit_limit: parseFloat(cardForm.credit_limit) || 0,
        interest_rate: parseFloat(cardForm.interest_rate) || 0,
        due_date: cardForm.due_date || null,
        balance: 0,
      })
      setAddCardOpen(false)
      setCardForm({ name: '', credit_limit: '', interest_rate: '', due_date: '' })
      qc.invalidateQueries({ queryKey: ['cards'] })
    } catch (ex) { setErr(ex?.response?.data?.detail || ex.message) }
    finally { setLoading(false) }
  }

  async function handleAddCharge(e) {
    e.preventDefault(); setLoading(true); setErr('')
    try {
      await addCardTransaction({
        card_id: activeItem?.id,
        amount: parseFloat(chargeForm.amount),
        category: chargeForm.category || null,
        note: chargeForm.note || null,
      })
      setAddChargeOpen(false)
      setChargeForm({ amount: '', category: '', note: '' })
      qc.invalidateQueries({ queryKey: ['cards'] })
    } catch (ex) { setErr(ex?.response?.data?.detail || ex.message) }
    finally { setLoading(false) }
  }

  const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-[#5DCAA5]/50 placeholder:text-white/30'
  const labelCls = 'text-xs text-white/50 mb-1 block'

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-white">Money</h1>

      <div className="flex gap-1 glass-card p-1 w-fit">
        {['accounts', 'cards'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
              tab === t ? 'bg-[#5DCAA5]/20 text-[#5DCAA5]' : 'text-white/40 hover:text-white/70'
            }`}
          >{t}</button>
        ))}
      </div>

      {tab === 'accounts' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { setAddAccOpen(true); setErr('') }}
              className="px-4 py-2 bg-[#5DCAA5]/15 hover:bg-[#5DCAA5]/25 text-[#5DCAA5] rounded-xl text-sm transition-colors border border-[#5DCAA5]/30">
              + Add Account
            </button>
          </div>
          {accQ.isError && <ErrorState message={accQ.error?.message} onRetry={() => qc.invalidateQueries({ queryKey: ['accounts'] })} />}
          {accQ.isLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 w-full rounded-2xl bg-white/5 animate-pulse" />)}</div>
          ) : accounts.length === 0 ? (
            <EmptyState icon="🏦" title="No accounts" subtitle="Add your first bank account" />
          ) : (
            accounts.map((a, i) => (
              <AccountCard key={a.id ?? i} account={a} onAddTx={(acc) => { setActiveItem(acc); setAddTxOpen(true); setErr('') }} />
            ))
          )}
        </div>
      )}

      {tab === 'cards' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { setAddCardOpen(true); setErr('') }}
              className="px-4 py-2 bg-[#5DCAA5]/15 hover:bg-[#5DCAA5]/25 text-[#5DCAA5] rounded-xl text-sm transition-colors border border-[#5DCAA5]/30">
              + Add Card
            </button>
          </div>
          {cardQ.isError && <ErrorState message={cardQ.error?.message} onRetry={() => qc.invalidateQueries({ queryKey: ['cards'] })} />}
          {cardQ.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[1,2].map(i => <div key={i} className="h-32 rounded-2xl bg-white/5 animate-pulse" />)}</div>
          ) : cards.length === 0 ? (
            <EmptyState icon="💳" title="No cards" subtitle="Add your first credit card" />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cards.map((c, i) => (
                <CardItem key={c.id ?? i} card={c} onAddCharge={(card) => { setActiveItem(card); setAddChargeOpen(true); setErr('') }} />
              ))}
            </div>
          )}
        </div>
      )}

      <Modal open={addAccOpen} onClose={() => setAddAccOpen(false)} title="Add Account">
        <form onSubmit={handleAddAccount} className="space-y-4">
          <div><label className={labelCls}>Account name</label>
            <input value={accForm.name} onChange={e => setAccForm(f => ({ ...f, name: e.target.value }))} className={inputCls} placeholder="e.g. Chase Checking" required />
          </div>
          <div><label className={labelCls}>Type</label>
            <select value={accForm.account_type} onChange={e => setAccForm(f => ({ ...f, account_type: e.target.value }))} className={inputCls}>
              {ACCOUNT_TYPES.map(t => <option key={t} value={t} className="bg-gray-900">{t}</option>)}
            </select>
          </div>
          <div><label className={labelCls}>Initial balance</label>
            <input value={accForm.balance} onChange={e => setAccForm(f => ({ ...f, balance: e.target.value }))} className={inputCls} type="number" step="any" placeholder="0.00" />
          </div>
          {err && <p className="text-[#F09595] text-sm">{err}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40">
            {loading ? 'Adding…' : 'Add Account'}
          </button>
        </form>
      </Modal>

      <Modal open={addTxOpen} onClose={() => setAddTxOpen(false)} title={`Add Transaction — ${activeItem?.name ?? ''}`}>
        <form onSubmit={handleAddTx} className="space-y-4">
          <div className="flex gap-2">
            {['deposit', 'withdrawal'].map(s => (
              <button key={s} type="button" onClick={() => setTxForm(f => ({ ...f, action: s }))}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  txForm.action === s
                    ? s === 'deposit' ? 'bg-[#5DCAA5]/20 text-[#5DCAA5] border border-[#5DCAA5]/30' : 'bg-[#F09595]/20 text-[#F09595] border border-[#F09595]/30'
                    : 'bg-white/5 text-white/40 border border-transparent'
                }`}>{s}</button>
            ))}
          </div>
          <div><label className={labelCls}>Amount</label>
            <input value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} className={inputCls} type="number" step="any" min="0" placeholder="0.00" required />
          </div>
          <div><label className={labelCls}>Note</label>
            <input value={txForm.note} onChange={e => setTxForm(f => ({ ...f, note: e.target.value }))} className={inputCls} placeholder="Optional note" />
          </div>
          {err && <p className="text-[#F09595] text-sm">{err}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40">
            {loading ? 'Saving…' : 'Save Transaction'}
          </button>
        </form>
      </Modal>

      <Modal open={addCardOpen} onClose={() => setAddCardOpen(false)} title="Add Card">
        <form onSubmit={handleAddCard} className="space-y-4">
          <div><label className={labelCls}>Card name</label>
            <input value={cardForm.name} onChange={e => setCardForm(f => ({ ...f, name: e.target.value }))} className={inputCls} placeholder="e.g. Chase Sapphire" required />
          </div>
          <div><label className={labelCls}>Credit limit</label>
            <input value={cardForm.credit_limit} onChange={e => setCardForm(f => ({ ...f, credit_limit: e.target.value }))} className={inputCls} type="number" step="any" min="0" placeholder="5000" required />
          </div>
          <div><label className={labelCls}>Interest rate (APR %)</label>
            <input value={cardForm.interest_rate} onChange={e => setCardForm(f => ({ ...f, interest_rate: e.target.value }))} className={inputCls} type="number" step="any" min="0" placeholder="24.99" />
          </div>
          <div><label className={labelCls}>Due date</label>
            <input value={cardForm.due_date} onChange={e => setCardForm(f => ({ ...f, due_date: e.target.value }))} className={inputCls} type="date" />
          </div>
          {err && <p className="text-[#F09595] text-sm">{err}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40">
            {loading ? 'Adding…' : 'Add Card'}
          </button>
        </form>
      </Modal>

      <Modal open={addChargeOpen} onClose={() => setAddChargeOpen(false)} title={`Add Charge — ${activeItem?.name ?? ''}`}>
        <form onSubmit={handleAddCharge} className="space-y-4">
          <div><label className={labelCls}>Amount</label>
            <input value={chargeForm.amount} onChange={e => setChargeForm(f => ({ ...f, amount: e.target.value }))} className={inputCls} type="number" step="any" min="0" placeholder="0.00" required />
          </div>
          <div><label className={labelCls}>Category</label>
            <input value={chargeForm.category} onChange={e => setChargeForm(f => ({ ...f, category: e.target.value }))} className={inputCls} placeholder="e.g. Groceries" />
          </div>
          <div><label className={labelCls}>Note</label>
            <input value={chargeForm.note} onChange={e => setChargeForm(f => ({ ...f, note: e.target.value }))} className={inputCls} placeholder="Optional note" />
          </div>
          {err && <p className="text-[#F09595] text-sm">{err}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-[#5DCAA5]/20 hover:bg-[#5DCAA5]/30 text-[#5DCAA5] rounded-xl text-sm font-semibold transition-colors disabled:opacity-40">
            {loading ? 'Saving…' : 'Add Charge'}
          </button>
        </form>
      </Modal>
    </div>
  )
}