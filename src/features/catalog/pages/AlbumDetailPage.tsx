import { Link, useParams } from '@tanstack/react-router';
import type { StoreApi, UseBoundStore } from 'zustand';
import type {
  ICatalogDetailRepository,
  Track,
} from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import {
  DiagonalCard,
  formatDurationMs,
  SkewBadge,
  StatusBanner,
} from '../../../core/theme/personaPrimitives';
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
    <section data-testid="catalog-detail-loading" className="space-y-4">
      <div className="h-36 border-2 border-white bg-[#161922] animate-pulse" />
      <div className="h-12 border-2 border-white bg-[#161922] animate-pulse" />
      <div className="h-12 border-2 border-white bg-[#161922] animate-pulse" />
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
      <DiagonalCard className="p-6">
        <p className="text-sm text-[#94A3B8]">Belum ada trek pada koleksi ini.</p>
      </DiagonalCard>
    );
  }

  return (
    <div className="space-y-2">
      {tracks.map((track, index) => {
        const isSelected = selectedTrackId === track.id;
        return (
          <div
            key={track.id}
            className="border-2 border-white px-4 py-3 flex items-center justify-between gap-4"
            style={{
              backgroundColor: isSelected ? 'var(--voktra-accent)' : '#161922',
              color: isSelected ? 'var(--voktra-on-accent)' : '#FFFFFF',
            }}
          >
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectTrack(track)}
              className="flex-1 min-w-0 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="text-xs font-black w-6 shrink-0">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-black uppercase truncate">{track.title}</p>
                  <p
                    className="text-xs truncate"
                    style={{ color: isSelected ? 'var(--voktra-on-accent)' : '#94A3B8' }}
                  >
                    {track.artist.name}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold shrink-0">
                {formatDurationMs(track.durationMs)}
              </span>
            </button>
            <LikeButton track={track} likedRepository={likedRepository} />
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
          title="ALBUM TIDAK DITEMUKAN"
          message={error?.message ?? 'Data album tidak tersedia.'}
          tone="error"
          actionLabel="COBA LAGI"
          onAction={() => void refetch()}
        />
        <Link
          to="/"
          className="inline-block border-2 border-white bg-[#0A0B0F] text-white px-4 py-2 text-xs font-black uppercase tracking-wider hover:bg-white hover:text-[#0A0B0F]"
        >
          Kembali ke Home
        </Link>
      </div>
    );
  }

  const firstTrack = data.tracks[0] ?? null;

  return (
    <div className="space-y-6">
      <DiagonalCard className="p-6 md:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2">
          <SkewBadge variant="accent">ALBUM DETAIL</SkewBadge>
          <h1 className="text-3xl font-black italic uppercase">{data.title}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-[#94A3B8]">
            <Link
              to="/artists/$artistId"
              params={{ artistId: data.artist.id }}
              className="font-bold text-white underline underline-offset-4 hover:text-[#00E5FF]"
            >
              {data.artist.name}
            </Link>
            <span>/ Rilis {data.releaseYear ?? '-'}</span>
            <span>/ {data.tracks.length} Trek</span>
          </div>
        </div>

        {firstTrack ? (
          <button
            type="button"
            onClick={() => {
              selectTrack(firstTrack);
              void playTrack(firstTrack, data.tracks);
            }}
            className="border-2 border-white px-5 py-3 text-xs font-black uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              backgroundColor: 'var(--voktra-accent)',
              color: 'var(--voktra-on-accent)',
            }}
          >
            PILIH TREK PERTAMA
          </button>
        ) : null}
      </DiagonalCard>

      <section aria-label="Daftar lagu album" className="space-y-3">
        <h2 className="text-lg font-black uppercase tracking-wider border-b-2 border-white pb-2">
          Tracklist
        </h2>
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
