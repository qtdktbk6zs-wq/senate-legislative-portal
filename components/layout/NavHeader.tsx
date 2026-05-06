interface NavHeaderProps {
  senatorName: string
}

export function NavHeader({ senatorName }: NavHeaderProps) {
  return (
    <header
      className="flex items-center justify-between bg-white px-6"
      style={{
        height: '56px',
        borderBottom: '1px solid #d4d4d4',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}
    >
      <div className="flex flex-col leading-tight">
        <span
          className="text-sm font-semibold text-ink"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          HAUSG Senate Portal
        </span>
        <span className="text-xs text-ink-muted">USG 3rd Congress · 2026–2027</span>
      </div>
      <div className="flex items-center gap-4 text-sm text-ink">
        <span>Sen. {senatorName}</span>
      </div>
    </header>
  )
}
