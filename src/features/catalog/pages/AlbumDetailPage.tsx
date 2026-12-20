import { Link, useParams } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type {
  ICatalogDetailRepository,
  Track,
} from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import {
  ArtworkFrame,
  formatDurationMs,
  SectionHeader,
  StatusBanner,
  SurfaceCard,
} from '../../../core/theme/uiPrimitives';
import { AddToPlaylistButton } from '../../library/components/AddToPlaylistButton';
import { LikeButton } from '../../library/components/LikeButton';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../../shell/store/useShellStore';
import { useAlbumDetail } from '../hooks/useCatalogDetail';

interface DetailProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly detailRepository?: ICatalogDetailRepository;
  readonly likedRepository?: ILikedTracksRepository;
}

export function DetailLoadingSkeleton() {
  return (
    <section
      data-testid="catalog-detail-loading"
      role="status"
      aria-busy="true"
      aria-label="Memuat detail katalog"
      className="space-y-4"
    >
      <span className="sr-only">Memuat detail katalog...</span>
      <div className="h-44 rounded-lg border border-white/[0.08] bg-[#121216] animate-pulse" />
      <div className="h-12 rounded-md border border-white/[0.06] bg-[#121216] animate-pulse" />
      <div className="h-12 rounded-md border border-white/[0.06] bg-[#121216] animate-pulse" />
    </section>
  );
}

export function DetailTrackList({
  tracks,
  selectedTrackId,
  onSelectTrack,
  likedRepository,
}: {
  readonly tracks: readonly Track[];
  readonly selectedTrackId: string | undefined;
  readonly onSelectTrack: (track: Track) => void;
  readonly likedRepository?: ILikedTracksRepository;
}) {
  if (tracks.length === 0) {
    return (
      <SurfaceCard className="p-6">
        <p className="text-sm text-[#A1A1AA]">Belum ada trek pada koleksi ini.</p>
      </SurfaceCard>
    );
  }

  return (
    <div className="space-y-1">
      {tracks.map((track, index) => {
        const isSelected = selectedTrackId === track.id;
        return (
          <div
            key={track.id}
            className={`rounded-md border px-3.5 py-2 flex items-center justify-between gap-4 transition-colors ${
              isSelected
                ? 'border-[#6B6B76] bg-white/[0.08]'
                : 'border-transparent hover:bg-white/[0.04]'
            }`}
          >
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectTrack(track)}
              className="flex-1 min-w-0 min-h-11 text-left flex items-center justify-between gap-4 rounded-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className="text-xs font-medium tabular-nums w-5 shrink-0 text-right"
                  style={{
                    color: isSelected ? 'var(--voktra-accent)' : '#A1A1AA',
                  }}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F4F5] truncate">
                    {track.title}
                  </p>
                  <p className="text-xs text-[#A1A1AA] truncate">
                    {track.artist.name}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium tabular-nums text-[#A1A1AA] shrink-0">
                {formatDurationMs(track.durationMs)}
              </span>
            </button>
            <div className="flex items-center gap-1.5 shrink-0">
              <AddToPlaylistButton track={track} />
              <LikeButton track={track} likedRepository={likedRepository} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AlbumDetailPage({
  shellStore,
  playerStore = usePlayerStore,
  detailRepository,
  likedRepository,
}: DetailProps) {
  const params = useParams({ strict: false }) as { albumId?: string };
  const albumId = params.albumId ?? '';
  const { data, isLoading, isError, error, refetch } = useAlbumDetail(
    albumId,
    detailRepository,
  );
  const selectedTrack = shellStore((state) => state.selectedTrack);
  const selectTrack = shellStore((state) => state.selectTrack);
  const currentTrack = playerStore((state) => state.currentTrack);
  const playTrack = playerStore((state) => state.playTrack);

  if (isLoading) {
    return <DetailLoadingSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <StatusBanner
          title="Album Tidak Ditemukan"
          message={error?.message ?? 'Data album tidak tersedia.'}
          tone="error"
          actionLabel="Coba Lagi"
          onAction={() => void refetch()}
        />
        <Link
          to="/"
          className="inline-flex items-center min-h-11 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-4 py-2 text-xs font-medium hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const firstTrack = data.tracks[0] ?? null;

  return (
    <div className="space-y-7">
      <SurfaceCard className="p-6 md:p-8 flex flex-wrap items-center justify-between gap-6 rounded-lg">
        <div className="flex flex-wrap items-center gap-6">
          <ArtworkFrame
            src={data.coverUrl}
            fallbackSrcs={data.coverFallbackUrls}
            alt={data.title}
            sizeClass="w-28 h-28 md:w-36 md:h-36"
            roundedClass="rounded-lg"
            width={144}
            height={144}
            priority
          />
          <div className="space-y-2">
            <h1 className="text-2xl md:text-4xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
              {data.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#A1A1AA]">
              <Link
                to="/artists/$artistId"
                params={{ artistId: data.artist.id }}
                className="font-medium text-[#F4F4F5] rounded-sm hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                {data.artist.name}
              </Link>
              <span className="tabular-nums">· Rilis {data.releaseYear ?? '-'}</span>
              <span className="tabular-nums">· {data.tracks.length} Trek</span>
            </div>
          </div>
        </div>

        {firstTrack ? (
          <button
            type="button"
            onClick={() => {
              selectTrack(firstTrack);
              void playTrack(firstTrack, data.tracks);
            }}
            className="inline-flex items-center gap-2 min-h-11 rounded-md px-5 py-2.5 text-xs font-semibold cursor-pointer transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
            style={{
              backgroundColor: 'var(--voktra-accent)',
              color: 'var(--voktra-on-accent)',
            }}
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Putar Album</span>
          </button>
        ) : null}
      </SurfaceCard>

      <section aria-label="Daftar lagu album" className="space-y-3">
        <SectionHeader title="Daftar Trek" />
        <DetailTrackList
          tracks={data.tracks}
          selectedTrackId={currentTrack?.id ?? selectedTrack?.id}
          likedRepository={likedRepository}
          onSelectTrack={(track) => {
            selectTrack(track);
            void playTrack(track, data.tracks);
          }}
        />
      </section>
    </div>
  );
}
