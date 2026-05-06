import type { BillStatus } from '@/lib/data/types'

interface BadgeProps {
  status: BillStatus
  className?: string
}

const STATUS_STYLES: Record<BillStatus, { bg: string; text: string }> = {
  'Proposal':                   { bg: '#f0f0f0', text: '#4a4a4a' },
  'First Reading':              { bg: '#eef3f8', text: '#1a3a5c' },
  'Second Reading':             { bg: '#e4ecf5', text: '#1a3a5c' },
  'Third Reading':              { bg: '#d9e5f2', text: '#1a3a5c' },
  'Transmitted to High Court':  { bg: '#fef3d0', text: '#4a3000' },
  'Approved':                   { bg: '#e6f4ec', text: '#1a4731' },
  'Vetoed':                     { bg: '#fdeaea', text: '#7a1a1a' },
}

export function Badge({ status, className = '' }: BadgeProps) {
  const styles = STATUS_STYLES[status]
  return (
    <span
      className={`inline-block px-2 py-0.5 text-xs font-medium ${className}`}
      style={{
        backgroundColor: styles.bg,
        color: styles.text,
        borderRadius: '2px',
      }}
    >
      {status}
    </span>
  )
}
