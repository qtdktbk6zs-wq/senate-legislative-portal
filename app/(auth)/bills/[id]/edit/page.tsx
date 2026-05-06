import { notFound, redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { getDataStore } from '@/lib/data'
import { getSession } from '@/lib/auth/getSession'
import { isAuthor } from '@/lib/auth/permissions'
import { BillForm } from '@/components/bills/BillForm'

interface EditBillPageProps {
  params: Promise<{ id: string }>
}

export default async function EditBillPage({ params }: EditBillPageProps) {
  const { id } = await params
  const headersList = await headers()
  const session = getSession(headersList)

  if (!session) redirect('/')

  const store = getDataStore()
  const bill = await store.getBill(id)
  if (!bill) notFound()

  // Only authors can access the edit page
  if (!isAuthor(session.email, bill)) {
    redirect(`/bills/${id}`)
  }

  return <BillForm mode="edit" bill={bill} />
}
