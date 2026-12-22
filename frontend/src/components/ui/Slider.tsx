'use client'

import * as React from 'react'
import * as SliderPrimitive from '@radix-ui/react-slider'
import { cn } from '@/lib/utils'

interface SliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  label?: string
  valueLabel?: string
  showValue?: boolean
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(({ className, label, valueLabel, showValue = false, max = 100, min = 0, step = 1, ...props }, ref) => {
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold text-text-primary">{label}</span>
          {showValue && valueLabel && (
            <span className="font-mono text-xs font-semibold tabular-nums text-cobalt">
              {valueLabel}
            </span>
          )}
        </div>
      )}
      <SliderPrimitive.Root
        ref={ref}
        className={cn(
          'relative flex h-6 w-full touch-none select-none items-center',
          'disabled:cursor-not-allowed disabled:opacity-45'
        )}
        max={max}
        min={min}
        step={step}
        {...props}
      >
        <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full border border-border-default bg-bg-secondary">
          <SliderPrimitive.Range className="absolute h-full bg-cobalt" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          className={cn(
            'block h-5 w-5 rounded-full border-2 border-cobalt bg-signal shadow transition-transform',
            'hover:scale-110 disabled:pointer-events-none'
          )}
        />
      </SliderPrimitive.Root>
    </div>
  )
})
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
