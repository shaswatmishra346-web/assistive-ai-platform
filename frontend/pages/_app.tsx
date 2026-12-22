import '@fontsource/archivo/600.css'
import '@fontsource/archivo/700.css'
import '@fontsource/archivo/800.css'
import '@fontsource/atkinson-hyperlegible/400.css'
import '@fontsource/atkinson-hyperlegible/700.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/600.css'
import '@/styles/globals.css'

import type { AppProps } from 'next/app'
import { TooltipProvider } from '@/components/ui/Tooltip'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <TooltipProvider delayDuration={250}>
      <Component {...pageProps} />
    </TooltipProvider>
  )
}
