import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-plum-800 px-6 text-center text-white">
      <div><h1 className="display text-8xl font-semibold text-lime-400"><span className="sr-only">Page not found. </span>404</h1><p className="mt-4 text-xl text-plum-100">This plot hasn't been surveyed yet.</p><Link href="/" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-lime-400 px-6 font-bold text-plum-950">Back to Kora Estates</Link></div>
    </main>
  );
}
