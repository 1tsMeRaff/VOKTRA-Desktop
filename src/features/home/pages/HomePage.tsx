import { Link } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type {
  ICatalogRepository,
  Track,
} from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
import {
  ArtworkFrame,
  formatDurationMs,
  SectionHeader,
  StatusBanner,
  StatusPill,
  SurfaceCard,
} from '../../../core/theme/uiPrimitives';
import { AddToPlaylistButton } from '../../library/components/AddToPlaylistButton';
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
        <div className="h-48 rounded-[16px] border border-white/[0.08] bg-[#121216] animate-pulse" />
        <div className="space-y-2.5">
          <div className="h-14 rounded-[8px] border border-white/[0.06] bg-[#121216] animate-pulse" />
          <div className="h-14 rounded-[8px] border border-white/[0.06] bg-[#121216] animate-pulse" />
          <div className="h-14 rounded-[8px] border border-white/[0.06] bg-[#121216] animate-pulse" />
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section aria-label="Gagal memuat Home Feed" className="space-y-4">
        <StatusBanner
          title="Koneksi Katalog Terputus"
          message={error?.message ?? 'Gagal memuat Home Feed.'}
          tone="error"
          actionLabel="Coba Lagi"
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
        <SurfaceCard className="p-10 text-center space-y-2.5">
          <StatusPill variant="neutral">Katalog Kosong</StatusPill>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
            Belum Ada Konten Katalog
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Katalog lagu dan playlist akan muncul di sini setelah tersedia.
          </p>
        </SurfaceCard>
      </section>
    );
  }

  return (
    <div className="space-y-9">
      {featured ? (
        <section aria-label="Sinyal unggulan">
          <div className="relative overflow-hidden rounded-[16px] border border-white/[0.08] bg-[#121216] p-6 md:p-8 flex flex-wrap items-center justify-between gap-6">
            <div
              className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full opacity-15 blur-3xl"
              style={{ backgroundColor: 'var(--voktra-accent)' }}
              aria-hidden="true"
            />
            <div className="relative flex flex-wrap items-center gap-6 max-w-2xl">
              <ArtworkFrame
                src={featured.album.coverUrl}
                fallbackSrcs={featured.album.coverFallbackUrls}
                alt={featured.album.title}
                sizeClass="w-24 h-24 md:w-28 md:h-28"
                roundedClass="rounded-[12px]"
                className="shadow-xl"
              />
              <div className="space-y-2">
                <StatusPill variant="accent">Featured Track</StatusPill>
                <h1 className="text-2xl md:text-4xl font-semibold tracking-[-0.03em] text-[#F4F4F5]">
                  {featured.title}
                </h1>
                <p className="text-sm text-[#A1A1AA]">
                  <Link
                    to="/artists/$artistId"
                    params={{ artistId: featured.artist.id }}
                    className="font-medium text-[#F4F4F5] hover:underline underline-offset-4"
                  >
                    {featured.artist.name}
                  </Link>
                  {' · '}
                  <Link
                    to="/albums/$albumId"
                    params={{ albumId: featured.album.id }}
                    className="text-[#A1A1AA] hover:text-[#F4F4F5] hover:underline underline-offset-4"
                  >
                    {featured.album.title}
                  </Link>
                  <span className="tabular-nums">{` · ${formatDurationMs(featured.durationMs)}`}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handlePlay(featured, tracks)}
              className="relative inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold cursor-pointer transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              style={{
                backgroundColor: 'var(--voktra-accent)',
                color: 'var(--voktra-on-accent)',
              }}
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Putar Sekarang</span>
            </button>
          </div>
        </section>
      ) : null}

      <section aria-label="Daftar trek rekomendasi" className="space-y-4">
        <SectionHeader
          title="Trending Tracks"
          subtitle={`${tracks.length} trek pilihan`}
        />

        <div className="space-y-1">
          {tracks.map((track, index) => {
            const activeId = currentTrack?.id ?? selectedTrack?.id;
            const isSelected = activeId === track.id;
            return (
              <div
                key={track.id}
                className={`group rounded-[8px] border px-3.5 py-2.5 flex items-center justify-between gap-4 transition-colors ${
                  isSelected
                    ? 'border-white/[0.16] bg-white/[0.08]'
                    : 'border-transparent hover:bg-white/[0.04]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handlePlay(track, tracks)}
                  aria-pressed={isSelected}
                  className="flex-1 min-w-0 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
                    <ArtworkFrame
                      src={track.album.coverUrl}
                      fallbackSrcs={track.album.coverFallbackUrls}
                      alt={track.album.title}
                      sizeClass="w-10 h-10"
                      roundedClass="rounded-[6px]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F4F5] truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#A1A1AA] truncate">
                        {track.artist.name} · {track.album.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 shrink-0 text-xs text-[#A1A1AA]">
                    <span className="hidden sm:inline">
                      {track.genre ?? 'Electronic'}
                    </span>
                    <span className="tabular-nums font-medium">
                      {formatDurationMs(track.durationMs)}
                    </span>
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <AddToPlaylistButton track={track} />
                  <LikeButton track={track} likedRepository={likedRepository} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {playlists.length > 0 ? (
        <section aria-label="Playlist pilihan" className="space-y-4">
          <SectionHeader
            title="Curated Playlists"
            subtitle={`${playlists.length} koleksi`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {playlists.map((playlist) => (
              <Link
                key={playlist.id}
                to="/playlists/$playlistId"
                params={{ playlistId: playlist.id }}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] rounded-[10px]"
              >
                <SurfaceCard interactive className="p-4 space-y-3 h-full">
                  <div className="relative">
                    <ArtworkFrame
                      src={playlist.coverUrl}
                      fallbackSrcs={playlist.coverFallbackUrls}
                      alt={playlist.title}
                      sizeClass="w-full aspect-square"
                      roundedClass="rounded-[8px]"
                    />
                    <span
                      className="absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full flex items-center justify-center shadow-lg opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0"
                      style={{
                        backgroundColor: 'var(--voktra-accent)',
                        color: 'var(--voktra-on-accent)',
                      }}
                      aria-hidden="true"
                    >
                      <Play className="w-4 h-4 fill-current" />
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[#F4F4F5] leading-snug truncate">
                      {playlist.title}
                    </h3>
                    <p className="text-xs text-[#A1A1AA] tabular-nums">
                      {playlist.trackCount} Trek
                    </p>
                    {playlist.description ? (
                      <p className="text-xs text-[#A1A1AA] line-clamp-2">
                        {playlist.description}
                      </p>
                    ) : null}
                  </div>
                </SurfaceCard>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
