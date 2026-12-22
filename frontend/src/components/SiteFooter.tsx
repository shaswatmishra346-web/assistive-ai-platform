import Link from 'next/link'
import { BrandMark } from '@/components/BrandMark'

const REPO_URL = 'https://github.com/shaswatmishra346-web/visually-impaired-ai-assistant'

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-border-strong bg-bg-secondary" role="contentinfo">
      <div className="container-custom py-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <BrandMark size={30} />
            <div>
              <p className="font-display text-base font-extrabold tracking-tight text-text-primary">
                Assistive AI Platform
              </p>
              <p className="text-xs text-text-secondary">
                Open-source offline-first vision guidance · MIT License
              </p>
            </div>
          </div>

          <nav
            className="flex flex-wrap items-center gap-6 text-sm font-bold text-text-primary"
            aria-label="Footer navigation"
          >
            <Link href="/app" className="underline-offset-4 hover:text-cobalt hover:underline">
              Live App
            </Link>
            <Link href="/docs" className="underline-offset-4 hover:text-cobalt hover:underline">
              Documentation
            </Link>
            <Link href="/about" className="underline-offset-4 hover:text-cobalt hover:underline">
              Architecture
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-4 hover:text-cobalt hover:underline"
            >
              GitHub
            </a>
          </nav>
        </div>

        <div className="mt-7 border-t border-border-default pt-5 text-xs text-text-muted">
          © {new Date().getFullYear()} Assistive AI Platform. Runs locally with FastAPI, ONNX
          Runtime, EasyOCR, and Web Speech API.
        </div>
      </div>
    </footer>
  )
}
