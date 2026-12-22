'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'signal'
  size?: 'sm' | 'md' | 'lg'
  dot?: boolean
  dotColor?: string
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'neutral', size = 'md', dot = false, dotColor, children, ...props }, ref) => {
    const variantClasses = {
      primary: 'bg-cobalt-soft text-cobalt border border-cobalt/30',
      signal: 'bg-signal text-signal-ink border border-[#111316]/30',
      success: 'bg-status-success-bg text-status-success border border-status-success/30',
      warning: 'bg-status-warning-bg text-status-warning border border-status-warning/35',
      danger: 'bg-status-danger-bg text-status-danger border border-status-danger/35',
      neutral: 'bg-bg-secondary text-text-secondary border border-border-default',
    }

    const sizeClasses = {
      sm: 'px-2 py-0.5 text-[11px] leading-4 gap-1.5',
      md: 'px-2.5 py-0.5 text-xs leading-5 gap-1.5',
      lg: 'px-3 py-1 text-sm gap-2',
    }

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-md font-bold whitespace-nowrap',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: dotColor || 'currentColor' }}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    )
  }
)
Badge.displayName = 'Badge'

export { Badge }
