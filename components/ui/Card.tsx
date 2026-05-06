import { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

export function Card({ children, className = '', ...props }: CardProps) {
  return (
    <div
      className={`border border-border bg-white p-6 ${className}`}
      style={{ borderRadius: '2px' }}
      {...props}
    >
      {children}
    </div>
  )
}
