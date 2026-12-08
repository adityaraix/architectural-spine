import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="eyebrow">404</p>
      <h1 className="text-2xl font-semibold text-fg">There is nothing here</h1>
      <p className="text-sm text-muted-fg">The page may have moved, or the link is not quite right.</p>
      <Link href="/today" className="inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg hover:opacity-85">
        Go to Home
      </Link>
    </main>
  );
}
