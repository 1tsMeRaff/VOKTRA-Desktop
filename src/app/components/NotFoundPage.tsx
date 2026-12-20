import { Link } from '@tanstack/react-router';
import { Radio } from 'lucide-react';
import { StatusPill, SurfaceCard } from '../../core/theme/uiPrimitives';

export function NotFoundPage() {
  return (
    <main
      aria-label="Halaman tidak ditemukan"
      className="min-h-[60vh] flex items-center justify-center p-6"
    >
      <SurfaceCard className="w-full max-w-lg p-8 md:p-10 text-center space-y-5 rounded-[16px]">
        <div className="mx-auto w-12 h-12 rounded-full border border-white/[0.1] bg-[#18181D] flex items-center justify-center text-[#A1A1AA]">
          <Radio className="w-6 h-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <StatusPill variant="amber">404 · Signal Not Found</StatusPill>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
            Frekuensi Tidak Ditemukan
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Halaman yang Anda cari tidak tersedia atau telah dipindahkan.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="rounded-full px-5 py-2.5 text-xs font-semibold transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            style={{
              backgroundColor: 'var(--voktra-accent, #22D3EE)',
              color: 'var(--voktra-on-accent, #09090B)',
            }}
          >
            Kembali ke Home
          </Link>
          <Link
            to="/explore"
            className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-5 py-2.5 text-xs font-medium hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          >
            Jelajahi Katalog
          </Link>
        </div>
      </SurfaceCard>
    </main>
  );
}
