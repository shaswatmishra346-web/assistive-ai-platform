import * as React from 'react'
import { cn } from '@/lib/utils'

interface BrandMarkProps {
  size?: number
  className?: string
}

export function BrandMark({ size = 32, className }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8" fill="#0E3A8A" />
      <rect x="0" y="32" width="40" height="8" rx="0" fill="#FFD000" />
      <path
        d="M7 18C10.5 11.5 15 8.5 20 8.5C25 8.5 29.5 11.5 33 18C29.5 24.5 25 27.5 20 27.5C15 27.5 10.5 24.5 7 18Z"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="18" r="4.5" fill="#FFD000" />
      <circle cx="20" cy="18" r="1.9" fill="#0E3A8A" />
    </svg>
  )
}
