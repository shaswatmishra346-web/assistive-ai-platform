import Link from 'next/link'
import { useRouter } from 'next/router'
import { ArrowRight } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { cn } from '@/lib/utils'

const NAV_LINKS = [
  { href: '/docs', label: 'Documentation' },
  { href: '/about', label: 'Architecture' },
]

export function SiteHeader() {
  const router = useRouter()

  return (
    <header className="sticky top-0 z-40">
      <div className="cobalt-band border-b border-black/15">
        <nav
          className="container-custom flex h-[68px] items-center justify-between gap-4"
          aria-label="Main navigation"
        >
          <Link
            href="/"
            className="flex items-center gap-3 text-cobalt-ink transition hover:opacity-90"
            aria-label="Assistive AI Platform Home"
          >
            <BrandMark size={34} />
            <span className="font-display text-lg font-extrabold tracking-tight">
              Assistive AI
            </span>
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            {NAV_LINKS.map((link) => {
              const active = router.pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-lg px-4 py-2 text-sm font-bold transition',
                    active
                      ? 'bg-white/20 text-cobalt-ink'
                      : 'text-cobalt-ink/85 hover:bg-white/10 hover:text-cobalt-ink'
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/docs"
              className="rounded-lg px-3 py-2 text-xs font-bold text-cobalt-ink/90 hover:bg-white/10 md:hidden"
            >
              Docs
            </Link>
            <Link
              href="/app"
              className="btn-signal min-h-[42px] px-4 py-2 text-sm"
            >
              <span>Open Live App</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </div>
      <div className="signal-strip" aria-hidden="true" />
    </header>
  )
}
