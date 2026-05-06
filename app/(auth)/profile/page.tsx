import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/getSession'
import { getDataStore } from '@/lib/data'
import { ProfileForm } from './ProfileForm'

export default async function ProfilePage() {
  const headersList = await headers()
  const session = getSession(headersList)

  if (!session) redirect('/')

  const store = getDataStore()
  const senator = await store.getSenator(session.email)

  return (
    <ProfileForm
      email={session.email}
      initialFirstName={senator?.firstName ?? ''}
      initialLastName={senator?.lastName ?? ''}
    />
  )
}
