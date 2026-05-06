interface SpinnerProps {
  size?: 'sm' | 'md'
}

export function Spinner({ size = 'md' }: SpinnerProps) {
  const dim = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block ${dim} animate-spin rounded-full border-2 border-current border-t-transparent`}
    />
  )
}
