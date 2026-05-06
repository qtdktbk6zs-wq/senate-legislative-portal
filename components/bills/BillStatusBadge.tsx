import { Badge } from '@/components/ui/Badge'
import type { BillStatus } from '@/lib/data/types'

interface BillStatusBadgeProps {
  status: BillStatus
  className?: string
}

export function BillStatusBadge({ status, className }: BillStatusBadgeProps) {
  return <Badge status={status} className={className} />
}
