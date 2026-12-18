import { ArrowRight, House } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16 text-center">
      <section className="max-w-xl">
        <p className="text-sm font-bold uppercase text-sky-700">Error 404</p>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          This page could not be found
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-7 text-slate-600">
          The address may be outdated or typed incorrectly. Return to the home page to continue.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#003366] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b4f8a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] focus-visible:ring-offset-2"
        >
          <House className="h-4 w-4" aria-hidden="true" />
          Go to home
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}