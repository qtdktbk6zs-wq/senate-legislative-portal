import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { getSession } from '@/lib/auth/getSession'
import { getDataStore } from '@/lib/data'
import { NavHeader } from '@/components/layout/NavHeader'
import { Sidebar } from '@/components/layout/Sidebar'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const headersList = await headers()
  const session = getSession(headersList)

  if (!session) {
    redirect('/')
  }

  const store = getDataStore()
  let senator = await store.getSenator(session.email)

  // First login: initialize profile with empty names
  if (!senator) {
    const now = new Date().toISOString()
    senator = {
      email: session.email,
      firstName: '',
      lastName: '',
      createdAt: now,
      updatedAt: now,
    }
    await store.upsertSenator(senator)
  }

  // Always ensure the user has a role — covers cases where the profile
  // exists but the role record was never written (e.g. created before
  // role provisioning was added, or roles.json was reset).
  const existingRoles = await store.getUserRoles(session.email)
  if (existingRoles.length === 0) {
    await store.setUserRoles(session.email, ['senator'])
  }

  const senatorName =
    senator.lastName
      ? `${senator.lastName}`
      : senator.email

  // Redirect to profile if name is not yet set (first login)
  const isProfilePage = headersList.get('x-pathname')?.startsWith('/profile')
  if ((!senator.firstName || !senator.lastName) && !isProfilePage) {
    // We can't easily check the current path in server layout without middleware
    // The profile page will handle the incomplete profile state
  }

  return (
    <div className="min-h-screen bg-white">
      <NavHeader senatorName={senatorName} />
      <div className="flex" style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <Sidebar />
        <main className="flex-1 p-8 bg-white min-h-[calc(100vh-56px)]">
          {children}
        </main>
      </div>
    </div>
  )
}
