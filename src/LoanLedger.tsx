import { useState } from 'react'
import { EmptyState, StatCard, inputClass, labelClass, money, tableWrap, td, th } from './ui'

type LedgerLoan = {
  id: string
  client_id: string
  client: { name: string; company: string | null } | null
  kind: 'lent' | 'borrowed'
  amount: number
  repaid: number
  loan_date: string
  notes: string | null
}

/** Positive balance = the client owes you; negative = you owe the client. */
function Balance({ value }: { value: number }) {
  if (Math.abs(value) < 0.005) return <span className="text-[#545454]">Settled</span>
  return value > 0
    ? <span className="text-[#10b981]">{money(value)} to receive</span>
    : <span className="text-[#ef4444]">{money(-value)} to pay</span>
}

/** One client's loans, oldest first, with a running balance. */
export default function LoanLedger({ loans }: { loans: LedgerLoan[] }) {
  const clients = [...new Map(loans.map((l) => [l.client_id, l.client])).entries()]
    .map(([id, c]) => ({ id, label: c ? (c.company ? `${c.name} (${c.company})` : c.name) : 'Unknown client' }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const [selected, setSelected] = useState('')
  const clientId = clients.some((c) => c.id === selected) ? selected : (clients[0]?.id ?? '')

  if (!clients.length) return <EmptyState message="No loans yet" />

  let balance = 0
  const rows = loans
    .filter((l) => l.client_id === clientId)
    .sort((a, b) => a.loan_date.localeCompare(b.loan_date))
    .map((l) => {
      balance += (l.kind === 'lent' ? 1 : -1) * (l.amount - l.repaid)
      return { ...l, balance }
    })
  const total = (kind: 'lent' | 'borrowed') => rows.filter((r) => r.kind === kind).reduce((s, r) => s + r.amount, 0)

  return (
    <div>
      <label className="mb-4 block w-full sm:w-72">
        <span className={labelClass}>Client</span>
        <select value={clientId} onChange={(e) => setSelected(e.target.value)} className={inputClass}>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total lent" value={money(total('lent'))} tone="text-[#10b981]" icon="fa-arrow-up-right-from-square" />
        <StatCard label="Total borrowed" value={money(total('borrowed'))} tone="text-[#ef4444]" icon="fa-hand-holding-dollar" />
        <StatCard
          label={balance < 0 ? 'You owe' : 'They owe you'}
          value={money(Math.abs(balance))}
          tone={balance < 0 ? 'text-[#ef4444]' : 'text-[#1E1E1E]'}
          icon="fa-scale-balanced"
        />
      </div>

      <div className={tableWrap}>
        <table className="w-full text-sm">
          <thead className="border-b border-[#e8e8e8] text-left text-[#545454]">
            <tr><th className={th}>Date</th><th className={th}>Details</th><th className={`${th} text-right`}>Lent</th><th className={`${th} text-right`}>Borrowed</th><th className={`${th} text-right`}>Repaid</th><th className={`${th} text-right`}>Balance</th></tr>
          </thead>
          <tbody className="divide-y divide-[#f1f1f1]">
            {rows.map((r) => (
              <tr key={r.id} className="align-top hover:bg-[rgba(226,30,83,0.04)]">
                <td className={`${td} whitespace-nowrap`}>{new Date(`${r.loan_date}T00:00:00`).toLocaleDateString()}</td>
                <td className={td}>{r.notes || (r.kind === 'lent' ? 'Loan given' : 'Loan taken')}</td>
                <td className={`${td} text-right tabular-nums`}>{r.kind === 'lent' ? money(r.amount) : '—'}</td>
                <td className={`${td} text-right tabular-nums`}>{r.kind === 'borrowed' ? money(r.amount) : '—'}</td>
                <td className={`${td} text-right tabular-nums`}>{r.repaid ? money(r.repaid) : '—'}</td>
                <td className={`${td} whitespace-nowrap text-right font-bold tabular-nums`}><Balance value={r.balance} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
