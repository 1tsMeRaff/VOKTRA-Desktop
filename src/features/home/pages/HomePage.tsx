import { Link } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import { useState } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import {
  CATALOG_GENRES,
  CATALOG_TIME_RANGES,
} from '../../../core/catalog/genreMapping';
import type {
  CatalogGenre,
  CatalogTimeRange,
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
import {
  flattenUniqueTracks,
  useBrowseTracks,
  useHomeFeed,
} from '../hooks/useHomeFeed';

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
  const [selectedGenre, setSelectedGenre] = useState<CatalogGenre>('all');
  const [selectedTime, setSelectedTime] = useState<CatalogTimeRange>('week');
  const [isUnderground, setIsUnderground] = useState(false);

  const { data, isLoading, isError, error, refetch } = useHomeFeed(catalogRepository);
  const isDefaultFilter =
    selectedGenre === 'all' && selectedTime === 'week' && !isUnderground;

  const browseQuery = useBrowseTracks(
    {
      genre: selectedGenre,
      time: selectedTime,
      underground: isUnderground,
      enabled: Boolean(data) || !isDefaultFilter,
      seedTracks: isDefaultFilter && data ? data.trendingTracks : undefined,
      seedHasMore: isDefaultFilter && data ? data.trendingHasMore : undefined,
      seedNextOffset:
        isDefaultFilter && data ? data.trendingNextOffset : undefined,
    },
    catalogRepository,
  );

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
        <div className="h-44 rounded-[8px] voktra-card animate-pulse" />
        <div className="space-y-2">
          <div className="h-14 rounded-[8px] bg-[#000000] border border-[#292929] animate-pulse" />
          <div className="h-14 rounded-[8px] bg-[#000000] border border-[#292929] animate-pulse" />
          <div className="h-14 rounded-[8px] bg-[#000000] border border-[#292929] animate-pulse" />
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

  const baseTracks = data?.trendingTracks ?? [];
  const tracks = browseQuery.data
    ? flattenUniqueTracks(browseQuery.data.pages)
    : baseTracks;
  const playlists = data?.playlists ?? [];
  const featured = data?.featured ?? null;

  if (!featured && baseTracks.length === 0 && playlists.length === 0) {
    return (
      <section aria-label="Beranda kosong" data-testid="home-feed-empty">
        <SurfaceCard className="p-8 min-[600px]:p-10 text-center space-y-3">
          <h1 className="text-[clamp(1.375rem,2.4vw,1.875rem)] font-bold tracking-[-0.025em] text-[#FFFFFF]">
            Belum Ada Konten Katalog
          </h1>
          <p className="text-sm text-[#B3B3B3]">
            Katalog lagu dan Playlist akan muncul di sini setelah tersedia.
          </p>
        </SurfaceCard>
      </section>
    );
  }

  const supportsBrowse = Boolean(catalogRepository.browseTracks);
  const isFiltering = browseQuery.isFetching && !browseQuery.isFetchingNextPage;

  return (
    <div className="space-y-10">
      {featured ? (
        <section aria-label="Trek unggulan">
          <SurfaceCard className="p-5 min-[600px]:p-6 md:p-8 flex flex-col min-[600px]:flex-row min-[600px]:items-center justify-between gap-5 min-[600px]:gap-6">
            <div className="flex flex-col min-[600px]:flex-row min-[600px]:items-center gap-4 min-[600px]:gap-6 flex-1 min-w-0">
              <ArtworkFrame
                src={featured.album.coverUrl}
                fallbackSrcs={featured.album.coverFallbackUrls}
                alt={`Sampul ${featured.title}`}
                sizeClass="w-24 h-24 md:w-28 md:h-28"
                roundedClass="rounded-[8px]"
                priority
                width={112}
                height={112}
              />
              <div className="space-y-2 min-w-0">
                <h1 className="text-[clamp(1.5rem,2.6vw,2.25rem)] font-bold tracking-[-0.03em] leading-tight text-[#FFFFFF] break-words">
                  {featured.title}
                </h1>
                <p className="text-sm text-[#B3B3B3] flex flex-wrap items-center gap-x-1.5">
                  <Link
                    to="/artists/$artistId"
                    params={{ artistId: featured.artist.id }}
                    className="inline-flex items-center min-h-11 font-semibold text-[#FFFFFF] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] rounded-[4px]"
                  >
                    {featured.artist.name}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <Link
                    to="/albums/$albumId"
                    params={{ albumId: featured.album.id }}
                    className="inline-flex items-center min-h-11 text-[#B3B3B3] hover:text-[#FFFFFF] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] rounded-[4px]"
                  >
                    {featured.album.title}
                  </Link>
                  <span className="tabular-nums inline-flex items-center min-h-11">{`· ${formatDurationMs(featured.durationMs)}`}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handlePlay(featured, tracks.length > 0 ? tracks : baseTracks)}
              className="shrink-0 self-start min-[600px]:self-center min-h-11 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold whitespace-nowrap transition-transform voktra-motion-base hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              style={{
                backgroundColor: 'var(--voktra-accent)',
                color: 'var(--voktra-on-accent)',
              }}
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Putar Sekarang</span>
            </button>
          </SurfaceCard>
        </section>
      ) : null}

      <section aria-label="Daftar lagu populer" className="space-y-4">
        <SectionHeader
          title="Lagu Populer"
          subtitle={`${tracks.length} trek ditampilkan`}
        />

        {supportsBrowse ? (
          <div className="space-y-3">
            <div
              className="flex gap-2 overflow-x-auto md:flex-wrap md:overflow-x-visible pb-1 min-w-0"
              role="group"
              aria-label="Filter genre lagu populer"
            >
              {CATALOG_GENRES.map((genreOption) => {
                const isActive = !isUnderground && selectedGenre === genreOption.id;
                return (
                  <button
                    key={genreOption.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setIsUnderground(false);
                      setSelectedGenre(genreOption.id);
                    }}
                    className={`shrink-0 min-h-11 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
                      isActive
                        ? 'border-transparent'
                        : 'border-[#7C7C7C] bg-[#000000] text-[#B3B3B3] hover:text-[#FFFFFF] hover:bg-[#181818]'
                    }`}
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--voktra-accent)',
                            color: 'var(--voktra-on-accent)',
                          }
                        : undefined
                    }
                  >
                    {genreOption.label}
                  </button>
                );
              })}
            </div>

            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter rentang waktu dan mode Underground"
            >
              {CATALOG_TIME_RANGES.map((range) => {
                const isActive = !isUnderground && selectedTime === range.id;
                return (
                  <button
                    key={range.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setIsUnderground(false);
                      setSelectedTime(range.id);
                    }}
                    className={`min-h-11 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
                      isActive
                        ? 'border-[#FFFFFF] bg-[#FFFFFF] text-[#000000]'
                        : 'border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] hover:bg-[#181818]'
                    }`}
                  >
                    {range.label}
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={isUnderground}
                onClick={() => setIsUnderground((prev) => !prev)}
                className={`min-h-11 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
                  isUnderground
                    ? 'border-[#FFFFFF] bg-[#FFFFFF] text-[#000000]'
                    : 'border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] hover:bg-[#181818]'
                }`}
              >
                Underground
              </button>

              {isFiltering ? (
                <span role="status" className="text-xs text-[#B3B3B3] pl-1">
                  Memperbarui daftar...
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {browseQuery.isError ? (
          <StatusBanner
            title="Gagal Memuat Filter Lagu"
            message={
              browseQuery.error?.message ?? 'Terjadi gangguan saat memuat daftar lagu.'
            }
            tone="error"
            actionLabel="Coba Lagi"
            onAction={() => void browseQuery.refetch()}
          />
        ) : null}

        {tracks.length === 0 && !browseQuery.isFetching ? (
          <SurfaceCard className="p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-[#FFFFFF]">
              Belum ada lagu untuk filter yang dipilih.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedGenre('all');
                setSelectedTime('week');
                setIsUnderground(false);
              }}
              className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-2 text-xs font-semibold hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            >
              Tampilkan Semua Genre
            </button>
          </SurfaceCard>
        ) : (
          <div
            className={`divide-y divide-[#292929] border-t border-b border-[#292929] transition-opacity voktra-motion-fast ${
              isFiltering ? 'opacity-70' : 'opacity-100'
            }`}
          >
            {tracks.map((track, index) => {
              const activeId = currentTrack?.id ?? selectedTrack?.id;
              const isSelected = activeId === track.id;
              return (
                <div
                  key={track.id}
                  className={`group px-2 min-[600px]:px-3.5 py-2 flex items-center justify-between gap-2 min-[600px]:gap-4 transition-colors voktra-motion-fast ${
                    isSelected ? 'bg-[#181818]' : 'hover:bg-[#181818]/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePlay(track, tracks)}
                    aria-pressed={isSelected}
                    className="flex-1 min-w-0 min-h-11 text-left flex items-center justify-between gap-2 min-[600px]:gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] rounded-[4px]"
                  >
                    <div className="flex items-center gap-2.5 min-[600px]:gap-3.5 min-w-0 flex-1">
                      <span
                        className="hidden min-[600px]:inline text-xs font-semibold tabular-nums w-5 shrink-0 text-right"
                        style={{
                          color: isSelected
                            ? 'var(--voktra-accent-on-dark)'
                            : '#B3B3B3',
                        }}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <ArtworkFrame
                        src={track.album.coverUrl}
                        fallbackSrcs={track.album.coverFallbackUrls}
                        alt=""
                        sizeClass="w-10 h-10"
                        roundedClass="rounded-[4px]"
                        width={40}
                        height={40}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                          {track.title}
                        </p>
                        <p className="text-xs font-normal text-[#B3B3B3] truncate">
                          {track.artist.name}
                          <span className="hidden min-[600px]:inline">{` · ${track.album.title}`}</span>
                        </p>
                      </div>
                    </div>

                    <div className="hidden min-[600px]:flex items-center gap-4 shrink-0 text-xs text-[#B3B3B3]">
                      {track.genre ? (
                        <span className="hidden md:inline">{track.genre}</span>
                      ) : null}
                      <span className="tabular-nums font-medium">
                        {formatDurationMs(track.durationMs)}
                      </span>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 min-[600px]:gap-1.5 shrink-0">
                    <AddToPlaylistButton track={track} />
                    <LikeButton track={track} likedRepository={likedRepository} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {browseQuery.hasNextPage ? (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              disabled={browseQuery.isFetchingNextPage}
              onClick={() => void browseQuery.fetchNextPage()}
              className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-7 py-2.5 text-xs font-semibold hover:bg-[#181818] disabled:opacity-60 disabled:cursor-not-allowed transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            >
              {browseQuery.isFetchingNextPage
                ? 'Memuat lagu...'
                : 'Muat Lebih Banyak'}
            </button>
          </div>
        ) : null}
      </section>

      {playlists.length > 0 ? (
        <section aria-label="Playlist pilihan" className="space-y-4">
          <SectionHeader
            title="Playlist Pilihan"
            subtitle={`${playlists.length} koleksi`}
          />

          <div className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3 gap-4 min-[600px]:gap-5">
            {playlists.map((playlist) => (
              <Link
                key={playlist.id}
                to="/playlists/$playlistId"
                params={{ playlistId: playlist.id }}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] rounded-[8px]"
              >
                <SurfaceCard interactive className="p-4 space-y-3 h-full">
                  <div className="relative">
                    <ArtworkFrame
                      src={playlist.coverUrl}
                      fallbackSrcs={playlist.coverFallbackUrls}
                      alt={playlist.title}
                      sizeClass="w-full aspect-square"
                      roundedClass="rounded-[8px]"
                      width={360}
                      height={360}
                    />
                    <span
                      className="absolute bottom-3 right-3 w-11 h-11 rounded-full flex items-center justify-center opacity-100 min-[600px]:opacity-0 min-[600px]:group-hover:opacity-100 min-[600px]:group-focus-visible:opacity-100 transition-opacity voktra-motion-base"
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
                    <h3 className="text-sm font-bold text-[#FFFFFF] leading-snug truncate">
                      {playlist.title}
                    </h3>
                    {playlist.trackCountKnown !== false ? (
                      <p className="text-xs font-medium text-[#B3B3B3] tabular-nums">
                        {playlist.trackCount} Trek
                      </p>
                    ) : null}
                    {playlist.description ? (
                      <p className="text-xs font-normal text-[#B3B3B3] line-clamp-2">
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
