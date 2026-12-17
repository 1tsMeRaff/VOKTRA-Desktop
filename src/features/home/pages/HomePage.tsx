import { Link } from '@tanstack/react-router';
import type { StoreApi, UseBoundStore } from 'zustand';
import type {
  ICatalogRepository,
  Track,
} from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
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
import { useShellStore, type ShellState } from '../../shell/store/useShellStore';
import { useHomeFeed } from '../hooks/useHomeFeed';

interface HomePageProps {
  readonly shellStore?: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly catalogRepository?: ICatalogRepository;
  readonly likedRepository?: ILikedTracksRepository;
}

export function HomePage({
  shellStore = useShellStore,
  playerStore = usePlayerStore,
  catalogRepository = appContainer.catalogRepository,
  likedRepository,
}: HomePageProps) {
  const { data, isLoading, isError, error, refetch } = useHomeFeed(catalogRepository);
  const selectedTrack = shellStore((state) => state.selectedTrack);
  const selectTrack = shellStore((state) => state.selectTrack);
  const currentTrack = playerStore((state) => state.currentTrack);
  const playTrack = playerStore((state) => state.playTrack);

  const handlePlay = (track: Track, queue: readonly Track[]): void => {
    selectTrack(track);
    void playTrack(track, queue);
  };

  if (isLoading) {
    return (
      <section aria-label="Memuat Home Feed" data-testid="home-feed-loading" className="space-y-6">
        <div className="h-44 border-2 border-white bg-[#161922] animate-pulse" />
        <div className="space-y-3">
          <div className="h-14 border-2 border-white bg-[#161922] animate-pulse" />
          <div className="h-14 border-2 border-white bg-[#161922] animate-pulse" />
          <div className="h-14 border-2 border-white bg-[#161922] animate-pulse" />
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section aria-label="Gagal memuat Home Feed" className="space-y-4">
        <StatusBanner
          title="SIGNAL LOST"
          message={error?.message ?? 'Gagal memuat Home Feed.'}
          tone="error"
          actionLabel="COBA LAGI"
          onAction={() => void refetch()}
        />
      </section>
    );
  }

  const tracks = data?.trendingTracks ?? [];
  const playlists = data?.playlists ?? [];
  const featured = data?.featured ?? null;

  if (!featured && tracks.length === 0 && playlists.length === 0) {
    return (
      <section aria-label="Home Feed kosong" data-testid="home-feed-empty">
        <DiagonalCard className="p-8 text-center space-y-2">
          <SkewBadge variant="yellow">SINYAL KOSONG</SkewBadge>
          <h1 className="text-2xl font-black uppercase">Belum Ada Konten Katalog</h1>
          <p className="text-sm text-[#94A3B8]">
            Katalog lagu dan playlist akan muncul di sini setelah tersedia.
          </p>
        </DiagonalCard>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      {featured ? (
        <section aria-label="Sinyal unggulan">
          <DiagonalCard className="p-6 md:p-8 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <SkewBadge variant="accent">TRENDING SIGNAL</SkewBadge>
              <h1 className="text-3xl md:text-4xl font-black italic uppercase tracking-tight">
                {featured.title}
              </h1>
              <p className="text-sm font-semibold text-[#94A3B8]">
                <Link
                  to="/artists/$artistId"
                  params={{ artistId: featured.artist.id }}
                  className="text-white underline underline-offset-4 hover:text-[#00E5FF]"
                >
                  {featured.artist.name}
                </Link>
                {' / '}
                <Link
                  to="/albums/$albumId"
                  params={{ albumId: featured.album.id }}
                  className="text-white underline underline-offset-4 hover:text-[#00E5FF]"
                >
                  {featured.album.title}
                </Link>
                {` (${formatDurationMs(featured.durationMs)})`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handlePlay(featured, tracks)}
              className="border-2 border-white px-6 py-3 text-sm font-black uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              style={{
                backgroundColor: 'var(--voktra-accent)',
                color: 'var(--voktra-on-accent)',
              }}
            >
              PILIH TREK UNGGULAN
            </button>
          </DiagonalCard>
        </section>
      ) : null}

      <section aria-label="Daftar trek rekomendasi" className="space-y-3">
        <div className="flex items-center justify-between border-b-2 border-white pb-2">
          <h2 className="text-lg font-black uppercase tracking-wider">
            Trending Tracks
          </h2>
          <span className="text-xs font-bold uppercase text-[#94A3B8]">
            {tracks.length} Trek
          </span>
        </div>

        <div className="space-y-2">
          {tracks.map((track, index) => {
            const activeId = currentTrack?.id ?? selectedTrack?.id;
            const isSelected = activeId === track.id;
            return (
              <div
                key={track.id}
                className="border-2 border-white px-4 py-3 flex items-center justify-between gap-4 transition-colors"
                style={{
                  backgroundColor: isSelected ? 'var(--voktra-accent)' : '#161922',
                  color: isSelected ? 'var(--voktra-on-accent)' : '#FFFFFF',
                }}
              >
                <button
                  type="button"
                  onClick={() => handlePlay(track, tracks)}
                  aria-pressed={isSelected}
                  className="flex-1 min-w-0 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-xs font-black w-6 shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black uppercase truncate">
                        {track.title}
                      </p>
                      <p
                        className="text-xs truncate"
                        style={{
                          color: isSelected ? 'var(--voktra-on-accent)' : '#94A3B8',
                        }}
                      >
                        {track.artist.name} / {track.album.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 text-xs font-bold">
                    <span className="hidden sm:inline uppercase">
                      {track.genre ?? 'Electronic'}
                    </span>
                    <span>{formatDurationMs(track.durationMs)}</span>
                  </div>
                </button>
                <LikeButton track={track} likedRepository={likedRepository} />
              </div>
            );
          })}
        </div>
      </section>

      {playlists.length > 0 ? (
        <section aria-label="Playlist pilihan" className="space-y-3">
          <div className="flex items-center justify-between border-b-2 border-white pb-2">
            <h2 className="text-lg font-black uppercase tracking-wider">
              Curated Playlists
            </h2>
            <span className="text-xs font-bold uppercase text-[#94A3B8]">
              {playlists.length} Koleksi
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {playlists.map((playlist) => (
              <Link
                key={playlist.id}
                to="/playlists/$playlistId"
                params={{ playlistId: playlist.id }}
                className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <DiagonalCard className="p-4 space-y-2 h-full hover:bg-[#0A0B0F] transition-colors">
                  <SkewBadge variant="neutral">{playlist.trackCount} TREK</SkewBadge>
                  <h3 className="text-base font-black uppercase leading-snug pt-1">
                    {playlist.title}
                  </h3>
                  {playlist.description ? (
                    <p className="text-xs text-[#94A3B8]">{playlist.description}</p>
                  ) : null}
                </DiagonalCard>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
