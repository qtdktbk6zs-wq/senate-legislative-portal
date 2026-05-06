'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_LINKS = [
  { href: '/senate-dashboard', label: 'Dashboard' },
  { href: '/bills', label: 'Bills' },
  { href: '/bills/new', label: 'New Bill' },
  { href: '/profile', label: 'My Profile' },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <nav
      className="flex-shrink-0"
      style={{
        width: '220px',
        backgroundColor: '#f7f7f5',
        borderRight: '1px solid #d4d4d4',
        minHeight: 'calc(100vh - 56px)',
      }}
      aria-label="Main navigation"
    >
      {/* Section label — static, no hydration-sensitive content */}
      <div
        className="px-5 pt-5 pb-3"
        style={{ borderBottom: '1px solid #d4d4d4' }}
        suppressHydrationWarning
      >
        <p className="text-xs font-medium text-ink-muted uppercase tracking-wide">
          University Senate
        </p>
        <p className="text-xs text-ink-muted mt-0.5">USG 3rd Congress</p>
      </div>

      {/* Navigation links */}
      <ul className="py-4" role="list">
        {NAV_LINKS.map(({ href, label }) => {
          const isActive =
            href === '/senate-dashboard'
              ? pathname === '/senate-dashboard' || pathname === '/dashboard'
              : pathname === href || pathname.startsWith(href + '/')

          return (
            <li key={href}>
              <Link
                href={href}
                className="block py-2.5 text-sm text-ink hover:bg-[#f0f4f8] transition-colors"
                style={
                  isActive
                    ? {
                        borderLeft: '3px solid #1a3a5c',
                        backgroundColor: '#f0f4f8',
                        paddingLeft: '17px',
                        paddingRight: '20px',
                        fontWeight: 500,
                        display: 'block',
                      }
                    : {
                        borderLeft: '3px solid transparent',
                        paddingLeft: '17px',
                        paddingRight: '20px',
                        display: 'block',
                      }
                }
                aria-current={isActive ? 'page' : undefined}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
