import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-3xl font-bold text-forest-900">Page not found</h1>
      <p className="mt-2 text-slate-500">That link doesn&apos;t lead to a wish list.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/join" className="btn-primary">Enter an access code</Link>
        <Link href="/" className="btn-secondary">Owner sign-in</Link>
      </div>
    </main>
  );
}
