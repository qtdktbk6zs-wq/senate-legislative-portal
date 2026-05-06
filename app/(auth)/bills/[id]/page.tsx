import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getDataStore } from '@/lib/data'
import { getSession } from '@/lib/auth/getSession'
import { resolvePermissions, isAuthor } from '@/lib/auth/permissions'
import { BillDetail } from '@/components/bills/BillDetail'
import { ADMIN_EMAIL } from '@/lib/data/types'

interface BillPageProps {
  params: Promise<{ id: string }>
}

export default async function BillPage({ params }: BillPageProps) {
  const { id } = await params
  const headersList = await headers()
  const session = getSession(headersList)

  const store = getDataStore()
  const bill = await store.getBill(id)
  if (!bill) notFound()

  const userEmail = session?.email ?? ''
  const roles = userEmail ? await store.getUserRoles(userEmail) : []
  const permissions = resolvePermissions(roles)

  const userIsAuthor = userEmail ? isAuthor(userEmail, bill) : false
  const canChangeStatus = permissions.has('bill:status:change')
  const isAdmin = userEmail === ADMIN_EMAIL

  // Resolve author names
  const senators = await store.listSenators()
  const authorNames: Record<string, string> = {}
  for (const senator of senators) {
    if (senator.firstName || senator.lastName) {
      authorNames[senator.email] = `${senator.firstName} ${senator.lastName}`.trim()
    }
  }

  return (
    <BillDetail
      bill={bill}
      isAuthor={userIsAuthor}
      canChangeStatus={canChangeStatus}
      isAdmin={isAdmin}
      authorNames={authorNames}
    />
  )
}
