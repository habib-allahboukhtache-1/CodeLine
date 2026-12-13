import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../components/ui/Navigation';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full glass-panel p-8 text-center space-y-4 animate-glass-up">
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-[#4f9dff]">
            404 · Station Not Found
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Off the map</h1>
          <p className="text-sm text-[#565d7d]">
            The page or problem you&apos;re looking for doesn&apos;t exist in this universe.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="btn-press px-5 py-2.5 rounded-[14px] bg-[#12142b] text-[#f4f5fb] text-sm font-semibold hover:opacity-90"
            >
              Back to Home
            </Link>
            <Link
              href="/problems"
              className="btn-press px-5 py-2.5 rounded-[14px] bg-white/85 border border-[#1e235a]/14 text-sm font-semibold hover:border-[#4f9dff]"
            >
              Problem Set
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
