import Link from 'next/link'

export default function RootPage() {
  // The landing page is always shown at /.
  // Authenticated users can navigate to /senate-dashboard via the portal card.
  // (In local dev with BYPASS_AUTH=true, the session is always present but
  //  we intentionally do NOT auto-redirect so the landing page remains visible.)

  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
      {/* Top bar */}
      <header
        className="flex items-center justify-between px-8 bg-white"
        style={{ height: '56px', borderBottom: '1px solid #d4d4d4' }}
      >
        <div className="flex flex-col leading-tight">
          <span
            className="text-sm font-semibold text-ink"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            Holy Angel University Student Government
          </span>
          <span className="text-xs text-ink-muted">USG 3rd Congress</span>
        </div>
        <span className="text-xs text-ink-muted">Holy Angel University · Angeles City, Pampanga</span>
      </header>

      {/* Hero */}
      <section
        className="flex flex-col items-center justify-center text-center px-6 py-20"
        style={{ borderBottom: '1px solid #d4d4d4' }}
      >
        <p className="mb-3 text-xs font-medium uppercase tracking-widest text-ink-muted">
          USG 3rd Congress · 2026–2027
        </p>
        <h1
          className="mb-4 text-4xl font-semibold text-ink"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif', maxWidth: '640px' }}
        >
          Holy Angel University<br />Student Government
        </h1>
        <p className="text-sm text-ink-muted" style={{ maxWidth: '480px' }}>
          The central governing body of the Holy Angel University studentry — uniting students, protecting rights, and fostering a collaborative university community.
        </p>
      </section>

      {/* Branch portals */}
      <section className="px-8 py-16" style={{ maxWidth: '960px', margin: '0 auto' }}>
        <h2
          className="mb-2 text-lg font-semibold text-ink"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Government Portals
        </h2>
        <p className="mb-8 text-sm text-ink-muted">
          Select a branch to access its portal. Additional portals will be made available as they are established.
        </p>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {/* Legislative — active */}
          <Link
            href="/senate-dashboard"
            className="block border border-accent p-6 hover:bg-[#f0f4f8] transition-colors"
            style={{ borderRadius: '2px' }}
          >
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-accent">Legislative Branch</p>
            <h3
              className="mb-2 text-base font-semibold text-ink"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              University Senate
            </h3>
            <p className="text-xs text-ink-muted">
              Access the Senate Legislative Portal to file bills, track legislative progress, and manage the Senate's agenda.
            </p>
            <p className="mt-4 text-xs font-medium text-accent">Enter Portal →</p>
          </Link>

          {/* Executive — reserved */}
          <div
            className="block border border-border p-6 opacity-60 cursor-not-allowed"
            style={{ borderRadius: '2px' }}
            title="This portal is not yet available."
          >
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-muted">Executive Branch</p>
            <h3
              className="mb-2 text-base font-semibold text-ink"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              University Student Council
            </h3>
            <p className="text-xs text-ink-muted">
              The Executive portal is reserved for future use by the University Student Council and College Student Councils.
            </p>
            <p className="mt-4 text-xs text-ink-muted italic">Coming soon</p>
          </div>

          {/* Judiciary — reserved */}
          <div
            className="block border border-border p-6 opacity-60 cursor-not-allowed"
            style={{ borderRadius: '2px' }}
            title="This portal is not yet available."
          >
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-muted">Judicial Branch</p>
            <h3
              className="mb-2 text-base font-semibold text-ink"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              High Court
            </h3>
            <p className="text-xs text-ink-muted">
              The Judiciary portal is reserved for future use by the High Court for case management and constitutional review.
            </p>
            <p className="mt-4 text-xs text-ink-muted italic">Coming soon</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="px-8 py-6 text-center text-xs text-ink-muted"
        style={{ borderTop: '1px solid #d4d4d4' }}
      >
        <p>Holy Angel University Student Government · USG 3rd Congress · 2026–2027</p>
        <p className="mt-1">Holy Angel University · Angeles City, Pampanga, Philippines</p>
      </footer>
    </div>
  )
}
