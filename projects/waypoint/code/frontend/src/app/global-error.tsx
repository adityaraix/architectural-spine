'use client';

/** The last resort, for a crash in the page shell itself. It cannot rely on any styles or components. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100dvh', margin: 0, background: '#f2f2f0', color: '#0f0f0e' }}>
        <div style={{ maxWidth: 380, textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Something went wrong</h1>
          <p style={{ color: '#62625e', fontSize: 14, margin: '0 0 16px' }}>Reload to try again. Nothing you saved is lost.</p>
          <button onClick={reset} style={{ background: '#0f0f0e', color: '#fff', border: 0, borderRadius: 10, padding: '10px 18px', fontSize: 14, cursor: 'pointer' }}>
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
