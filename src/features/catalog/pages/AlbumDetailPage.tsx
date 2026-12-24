import { Link, useParams } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type {
  ICatalogDetailRepository,
  Track,
} from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { ApiDomainError } from '../../../core/domain/errors';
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
      <div className="h-44 rounded-[8px] voktra-card animate-pulse" />
      <div className="h-12 rounded-[8px] border border-[#292929] bg-[#000000] animate-pulse" />
      <div className="h-12 rounded-[8px] border border-[#292929] bg-[#000000] animate-pulse" />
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
        <p className="text-sm text-[#B3B3B3]">Belum ada trek pada koleksi ini.</p>
      </SurfaceCard>
    );
  }

  return (
    <div className="divide-y divide-[#292929] border-t border-b border-[#292929]">
      {tracks.map((track, index) => {
        const isSelected = selectedTrackId === track.id;
        return (
          <div
            key={track.id}
            className={`px-3 min-[600px]:px-4 py-2 flex items-center justify-between gap-3 transition-colors voktra-motion-fast ${
              isSelected
                ? 'bg-[#181818]'
                : 'hover:bg-[#181818]/70'
            }`}
          >
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectTrack(track)}
              className="flex-1 min-w-0 min-h-11 text-left flex items-center justify-between gap-4 rounded-[4px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className="text-xs font-semibold tabular-nums w-5 shrink-0 text-right"
                  style={{
                    color: isSelected ? 'var(--voktra-accent-on-dark)' : '#B3B3B3',
                  }}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                    {track.title}
                  </p>
                  <p className="text-xs font-normal text-[#B3B3B3] truncate">
                    {track.artist.name}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium tabular-nums text-[#B3B3B3] shrink-0">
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
    const isNotFound =
      error instanceof ApiDomainError &&
      (error.status === 404 || error.code === 'NOT_FOUND');
    return (
      <div className="space-y-4">
        <StatusBanner
          headingLevel="h1"
          title="Album Tidak Ditemukan"
          message={error?.message ?? 'Data album tidak tersedia.'}
          tone="error"
          actionLabel={isNotFound ? undefined : 'Coba Lagi'}
          onAction={isNotFound ? undefined : () => void refetch()}
        />
        <Link
          to="/"
          className="inline-flex items-center min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-2 text-xs font-semibold hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const firstTrack = data.tracks[0] ?? null;

  return (
    <div className="space-y-8">
      <SurfaceCard className="p-5 min-[600px]:p-6 md:p-8 flex flex-col min-[600px]:flex-row min-[600px]:items-center justify-between gap-5 min-[600px]:gap-6">
        <div className="flex flex-col min-[600px]:flex-row min-[600px]:items-center gap-4 min-[600px]:gap-6 flex-1 min-w-0">
          <ArtworkFrame
            src={data.coverUrl}
            fallbackSrcs={data.coverFallbackUrls}
            alt={data.title}
            sizeClass="w-28 h-28 md:w-36 md:h-36"
            roundedClass="rounded-[8px]"
            width={144}
            height={144}
            priority
          />
          <div className="space-y-2">
            <h1 className="text-[clamp(1.5rem,3vw,2.375rem)] font-bold tracking-[-0.025em] leading-tight text-[#FFFFFF]">
              {data.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#B3B3B3]">
              <Link
                to="/artists/$artistId"
                params={{ artistId: data.artist.id }}
                className="inline-flex items-center min-h-11 font-semibold text-[#FFFFFF] rounded-[4px] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
            className="inline-flex items-center gap-2 min-h-11 rounded-full px-6 py-2.5 text-xs font-bold cursor-pointer transition-transform voktra-motion-fast hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
