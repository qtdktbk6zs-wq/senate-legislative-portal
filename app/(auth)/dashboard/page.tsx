import { redirect } from 'next/navigation'

// /dashboard is kept for backwards compatibility — redirects to /senate-dashboard
export default function DashboardRedirect() {
  redirect('/senate-dashboard')
}
