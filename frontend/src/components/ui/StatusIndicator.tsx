'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface StatusIndicatorProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: 'online' | 'offline' | 'connecting' | 'warning' | 'emergency'
  size?: 'sm' | 'md' | 'lg'
  label?: string
  showPulse?: boolean
}

const StatusIndicator = React.forwardRef<HTMLSpanElement, StatusIndicatorProps>(
  ({ className, status, size = 'md', label, showPulse = true, children, ...props }, ref) => {
    const dotSizes = {
      sm: 'h-2.5 w-2.5',
      md: 'h-3 w-3',
      lg: 'h-3.5 w-3.5',
    }

    const labelSizes = {
      sm: 'text-xs',
      md: 'text-xs',
      lg: 'text-sm',
    }

    const colorClasses = {
      online: 'bg-status-success',
      offline: 'bg-text-muted',
      connecting: 'bg-status-warning',
      warning: 'bg-status-warning',
      emergency: 'bg-status-danger',
    }

    const textColors = {
      online: 'text-status-success',
      offline: 'text-text-secondary',
      connecting: 'text-status-warning',
      warning: 'text-status-warning',
      emergency: 'text-status-danger',
    }

    return (
      <span
        ref={ref}
        className={cn('inline-flex items-center gap-2 whitespace-nowrap', className)}
        {...props}
      >
        <span className={cn('relative flex shrink-0', dotSizes[size])} aria-hidden="true">
          {showPulse && status !== 'offline' && (
            <span
              className={cn(
                'absolute inline-flex h-full w-full animate-ping rounded-full opacity-45',
                colorClasses[status]
              )}
            />
          )}
          <span className={cn('relative inline-flex h-full w-full rounded-full', colorClasses[status])} />
        </span>
        {(label || children) && (
          <span className={cn('font-bold', labelSizes[size], textColors[status])}>
            {label || children}
          </span>
        )}
      </span>
    )
  }
)
StatusIndicator.displayName = 'StatusIndicator'

export { StatusIndicator }
