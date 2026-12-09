import { formatDays } from "@/lib/leave-days"
import type { LeaveBalance } from "@/server/modules/leave/queries"

function Remaining({ balance }: { balance: LeaveBalance }) {
  if (balance.available === null) return <span className="text-lg font-semibold">No limit</span>
  return (
    <span className="text-lg font-semibold tabular-nums">
      {formatDays(balance.available)}
      <span className="text-sm font-normal text-muted-foreground"> left</span>
    </span>
  )
}

export function LeaveBalances({ balances }: { balances: LeaveBalance[] }) {
  if (balances.length === 0) return null
  return (
    <ul className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 xl:grid-cols-3">
      {balances.map((balance) => (
        <li key={balance.leaveTypeId} className="flex flex-col gap-1 bg-card p-4">
          <span className="text-sm text-muted-foreground">
            {balance.name}
            {balance.isPaid ? null : " · unpaid"}
          </span>
          <Remaining balance={balance} />
          <span className="text-xs text-muted-foreground tabular-nums">
            {balance.allowance === null ? null : `${formatDays(balance.allowance + balance.adjusted)} this year · `}
            {formatDays(balance.taken)} taken
            {balance.pending > 0 ? ` · ${formatDays(balance.pending)} waiting` : null}
          </span>
        </li>
      ))}
    </ul>
  )
}
