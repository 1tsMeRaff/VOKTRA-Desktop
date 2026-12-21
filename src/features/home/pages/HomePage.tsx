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
      <section
        aria-label="Memuat beranda"
        aria-busy="true"
        role="status"
        data-testid="home-feed-loading"
        className="space-y-6"
      >
        <span className="sr-only">Memuat katalog musik...</span>
        <div className="h-44 rounded-lg border border-white/[0.08] bg-[#121216] animate-pulse" />
        <div className="space-y-2.5">
          <div className="h-14 rounded-md border border-white/[0.08] bg-[#121216] animate-pulse" />
          <div className="h-14 rounded-md border border-white/[0.08] bg-[#121216] animate-pulse" />
          <div className="h-14 rounded-md border border-white/[0.08] bg-[#121216] animate-pulse" />
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section aria-label="Gagal memuat beranda" className="space-y-4">
        <StatusBanner
          title="Koneksi Katalog Terputus"
          message={error?.message ?? 'Gagal memuat katalog beranda.'}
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
      <section aria-label="Beranda kosong" data-testid="home-feed-empty">
        <SurfaceCard className="p-10 text-center space-y-2.5">
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
            Belum Ada Konten Katalog
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Katalog lagu dan Playlist akan muncul di sini setelah tersedia.
          </p>
        </SurfaceCard>
      </section>
    );
  }

  return (
    <div className="space-y-9">
      {featured ? (
        <section aria-label="Trek unggulan">
          <div className="rounded-lg border border-white/[0.08] bg-[#121216] p-5 md:p-8 flex flex-wrap items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-5 max-w-2xl min-w-0">
              <ArtworkFrame
                src={featured.album.coverUrl}
                fallbackSrcs={featured.album.coverFallbackUrls}
                alt={featured.album.title}
                sizeClass="w-24 h-24 md:w-28 md:h-28"
                roundedClass="rounded-lg"
                priority
                width={112}
                height={112}
              />
              <div className="space-y-1.5 min-w-0">
                <h1 className="text-2xl md:text-4xl font-semibold tracking-[-0.03em] text-[#F4F4F5] break-words">
                  {featured.title}
                </h1>
                <p className="text-sm text-[#A1A1AA]">
                  <Link
                    to="/artists/$artistId"
                    params={{ artistId: featured.artist.id }}
                    className="font-medium text-[#F4F4F5] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] rounded"
                  >
                    {featured.artist.name}
                  </Link>
                  {' · '}
                  <Link
                    to="/albums/$albumId"
                    params={{ albumId: featured.album.id }}
                    className="text-[#A1A1AA] hover:text-[#F4F4F5] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] rounded"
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
              className="min-h-11 inline-flex items-center gap-2 rounded-md px-6 py-3 text-sm font-semibold transition-colors duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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

      <section aria-label="Daftar lagu populer" className="space-y-4">
        <SectionHeader
          title="Lagu Populer"
          subtitle={`${tracks.length} trek tersedia`}
        />

        <div className="space-y-1">
          {tracks.map((track, index) => {
            const activeId = currentTrack?.id ?? selectedTrack?.id;
            const isSelected = activeId === track.id;
            return (
              <div
                key={track.id}
                className={`group rounded-md border px-2 sm:px-3.5 py-1.5 flex items-center justify-between gap-1.5 sm:gap-4 transition-colors ${
                  isSelected
                    ? 'border-[#6B6B76] bg-white/[0.06]'
                    : 'border-transparent hover:bg-white/[0.04]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handlePlay(track, tracks)}
                  aria-pressed={isSelected}
                  className="flex-1 min-w-0 min-h-11 text-left flex items-center justify-between gap-2 sm:gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] rounded"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <span
                      className="hidden sm:inline text-xs font-medium tabular-nums w-5 shrink-0 text-right"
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
                      roundedClass="rounded-md"
                      width={40}
                      height={40}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#F4F4F5] truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#A1A1AA] truncate">
                        {track.artist.name}
                        <span className="hidden sm:inline">{` · ${track.album.title}`}</span>
                      </p>
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center gap-4 shrink-0 text-xs text-[#A1A1AA]">
                    <span className="hidden md:inline">
                      {track.genre ?? 'Elektronik'}
                    </span>
                    <span className="tabular-nums font-medium">
                      {formatDurationMs(track.durationMs)}
                    </span>
                  </div>
                </button>
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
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
            title="Playlist Pilihan"
            subtitle={`${playlists.length} koleksi`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {playlists.map((playlist) => (
              <Link
                key={playlist.id}
                to="/playlists/$playlistId"
                params={{ playlistId: playlist.id }}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] rounded-lg"
              >
                <SurfaceCard interactive className="p-4 space-y-3 h-full">
                  <div className="relative">
                    <ArtworkFrame
                      src={playlist.coverUrl}
                      fallbackSrcs={playlist.coverFallbackUrls}
                      alt={playlist.title}
                      sizeClass="w-full aspect-square"
                      roundedClass="rounded-md"
                      width={360}
                      height={360}
                    />
                    <span
                      className="absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity duration-150"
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
