import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta charSet="utf-8" />
        <meta name="theme-color" content="#0E3A8A" />
        <meta
          name="description"
          content="Assistive AI Platform — Real-time object detection, OCR, scene description, and spatial audio guidance built for visual independence."
        />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/favicon.svg" />
        <link rel="manifest" href="/manifest.json" />
      </Head>
      <body className="min-h-screen bg-bg-primary text-text-primary antialiased">
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
