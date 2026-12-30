export default function RootPage() {
  return (
    <html>
      <head>
        <meta httpEquiv="refresh" content="0; url=/hu" />
        <title>Redirecting...</title>
        <style dangerouslySetInnerHTML={{
          __html: 'body { background: #F4F1E9; color: #211F1F; font-family: system-ui, sans-serif; margin: 0; padding: 20px; } a { color: inherit; }'
        }} />
      </head>
      <body>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <p>Redirecting to <a href="/hu">/hu</a>...</p>
        <script dangerouslySetInnerHTML={{
          __html: `
            if (typeof window !== 'undefined') {
              window.location.href = '/hu';
            }
          `
        }} />
      </body>
    </html>
  )
}