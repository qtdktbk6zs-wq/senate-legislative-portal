import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
      {/* Top bar */}
      <header
        className="flex items-center justify-between px-8 bg-white"
        style={{ height: '56px', borderBottom: '1px solid #d4d4d4' }}
      >
        <div className="flex flex-col leading-tight">
          <span
            className="text-sm font-semibold"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif', color: '#1a1a1a' }}
          >
            Holy Angel University Student Government
          </span>
          <span className="text-xs" style={{ color: '#6b6b6b' }}>Academic Year · 2026–2027</span>
        </div>
      </header>

      {/* 404 content */}
      <div
        className="flex flex-col items-center justify-center text-center px-6"
        style={{ minHeight: 'calc(100vh - 56px - 57px)' }}
      >
        <p
          className="text-xs font-medium uppercase tracking-widest mb-4"
          style={{ color: '#6b6b6b', letterSpacing: '0.15em' }}
        >
          Error 404
        </p>
        <h1
          className="mb-4 text-3xl font-semibold"
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            color: '#1a1a1a',
            maxWidth: '480px',
          }}
        >
          Page Not Found
        </h1>
        <p
          className="mb-8 text-sm"
          style={{ color: '#6b6b6b', maxWidth: '400px', lineHeight: '1.6' }}
        >
          The page you are looking for does not exist or has been moved. Please check the address and try again.
        </p>
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center px-5 py-2 text-sm font-medium text-white transition-colors"
            style={{ backgroundColor: '#1a3a5c', borderRadius: '2px' }}
          >
            Return to Home
          </Link>
          <Link
            href="/senate-dashboard"
            className="inline-flex items-center px-5 py-2 text-sm font-medium transition-colors"
            style={{
              backgroundColor: 'white',
              color: '#1a1a1a',
              border: '1px solid #a3a3a3',
              borderRadius: '2px',
            }}
          >
            Senate Dashboard
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer
        className="px-8 py-4 text-center text-xs"
        style={{ borderTop: '1px solid #d4d4d4', color: '#6b6b6b' }}
      >
        <p>Holy Angel University Student Government · USG 3rd Congress · 2026–2027</p>
      </footer>
    </div>
  )
}
