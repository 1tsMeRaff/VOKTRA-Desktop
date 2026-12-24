import { Link } from '@tanstack/react-router';
import { Radio } from 'lucide-react';
import { StatusPill, SurfaceCard } from '../../core/theme/uiPrimitives';

export function NotFoundPage() {
  return (
    <main
      aria-label="Halaman tidak ditemukan"
      className="min-h-[60vh] flex items-center justify-center p-6"
    >
      <SurfaceCard className="w-full max-w-lg p-8 md:p-10 text-center space-y-5">
        <div className="mx-auto w-12 h-12 rounded-full border border-[#7C7C7C] bg-[#121212] flex items-center justify-center text-[#B3B3B3]">
          <Radio className="w-6 h-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <StatusPill variant="neutral">404 · Sinyal Tidak Ditemukan</StatusPill>
          <h1 className="text-[clamp(1.375rem,2.5vw,1.875rem)] font-bold tracking-[-0.025em] text-[#FFFFFF]">
            Frekuensi Tidak Ditemukan
          </h1>
          <p className="text-sm text-[#B3B3B3]">
            Halaman yang Anda cari tidak tersedia atau telah dipindahkan.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center min-h-11 rounded-full px-6 py-2.5 text-xs font-bold transition-transform voktra-motion-fast hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            style={{
              backgroundColor: 'var(--voktra-accent, #0000EE)',
              color: 'var(--voktra-on-accent, #FFFFFF)',
            }}
          >
            Kembali ke Beranda
          </Link>
          <Link
            to="/explore"
            className="inline-flex items-center min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-6 py-2.5 text-xs font-semibold hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          >
            Jelajahi Katalog
          </Link>
        </div>
      </SurfaceCard>
    </main>
  );
}
