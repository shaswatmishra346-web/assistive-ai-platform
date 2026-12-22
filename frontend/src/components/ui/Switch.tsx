'use client'

import * as React from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'
import { cn } from '@/lib/utils'

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> & {
    label?: string
    description?: string
  }
>(({ className, label, description, id, ...props }, ref) => {
  const generatedId = React.useId()
  const switchId = id || generatedId

  const control = (
    <SwitchPrimitive.Root
      ref={ref}
      id={switchId}
      className={cn(
        'peer inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors',
        'data-[state=checked]:bg-cobalt data-[state=checked]:border-cobalt',
        'data-[state=unchecked]:bg-bg-secondary data-[state=unchecked]:border-border-default',
        'disabled:cursor-not-allowed disabled:opacity-45',
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block h-5 w-5 rounded-full transition-transform shadow-sm',
          'data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-signal',
          'data-[state=unchecked]:translate-x-[2px] data-[state=unchecked]:bg-text-secondary'
        )}
      />
    </SwitchPrimitive.Root>
  )

  if (!label && !description) return control

  return (
    <div className="flex items-center gap-3">
      {control}
      <label htmlFor={switchId} className="cursor-pointer select-none">
        {label && <span className="block text-sm font-bold text-text-primary">{label}</span>}
        {description && <span className="block text-xs text-text-secondary">{description}</span>}
      </label>
    </div>
  )
})
Switch.displayName = SwitchPrimitive.Root.displayName

export { Switch }
