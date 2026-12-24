import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center bg-app px-8 py-16 text-center text-ink">
      <h1 className="font-serif text-3xl tracking-tight">Page not found</h1>
      <p className="mt-3 text-sm text-subtle">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-cream px-5 text-[13px] font-medium text-cream-ink hover:bg-ink"
        href="/"
      >
        Back to home
      </Link>
    </main>
  )
}
