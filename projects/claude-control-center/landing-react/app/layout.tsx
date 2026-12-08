import type { Metadata, Viewport } from 'next';
import './globals.css';

// The 3×3 mark as the tab icon, inline so no extra file is requested.
const ICON =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 11"><rect width="11" height="11" fill="#141413"/>' +
      [[1, 1], [4, 1], [7, 1], [1, 4], [1, 7], [4, 7], [7, 7]].map(([x, y]) => `<rect x="${x}" y="${y}" width="3" height="3" fill="#d97757"/>`).join('') +
      '</svg>',
  );

export const metadata: Metadata = {
  title: 'Claude Control Center',
  description: 'Watch every Claude Code session on your computer and approve its requests from your phone. Runs locally and stays private.',
  openGraph: {
    title: 'Claude Control Center',
    description: 'Watch every Claude Code session on your computer and approve its requests from your phone. A personal tool that runs locally.',
    type: 'website',
  },
  icons: { icon: ICON },
};

export const viewport: Viewport = {
  themeColor: '#141413',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* The page falls back to system fonts if this cannot load. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Ubuntu+Mono:wght@400;700&family=Ubuntu:wght@300;400;500;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
