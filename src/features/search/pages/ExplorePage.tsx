import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import {
  CATALOG_GENRES,
  getGenreLabel,
  normalizeCatalogGenre,
} from '../../../core/catalog/genreMapping';
import type {
  CatalogGenre,
  ICatalogRepository,
  ISearchRepository,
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
import {
  flattenUniqueTracks,
  useBrowseTracks,
} from '../../home/hooks/useHomeFeed';
import { AddToPlaylistButton } from '../../library/components/AddToPlaylistButton';
import { LikeButton } from '../../library/components/LikeButton';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../../shell/store/useShellStore';
import { useInfiniteCatalogSearch } from '../hooks/useCatalogSearch';

type ExploreFilter = 'all' | 'tracks' | 'albums' | 'artists' | 'playlists';

const FILTER_TABS: readonly {
  readonly id: ExploreFilter;
  readonly label: string;
}[] = [
  { id: 'all', label: 'Semua' },
  { id: 'tracks', label: 'Trek' },
  { id: 'albums', label: 'Album' },
  { id: 'artists', label: 'Artist' },
  { id: 'playlists', label: 'Playlist' },
];

interface ExplorePageProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly catalogRepository?: ICatalogRepository;
  readonly searchRepository?: ISearchRepository;
  readonly likedRepository?: ILikedTracksRepository;
  readonly debounceMs?: number;
}

function dedupeById<T extends { readonly id: string }>(
  lists: readonly (readonly T[])[],
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const list of lists) {
    for (const item of list) {
      if (seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
}

export function ExplorePage({
  shellStore,
  playerStore = usePlayerStore,
  catalogRepository = appContainer.catalogRepository,
  searchRepository,
  likedRepository,
  debounceMs = 250,
}: ExplorePageProps) {
  const navigate = useNavigate();
  const searchParams = useSearch({ strict: false }) as {
    q?: string;
    genre?: string;
  };
  const initialQuery = typeof searchParams?.q === 'string' ? searchParams.q : '';
  const initialGenre = normalizeCatalogGenre(searchParams?.genre);

  const [query, setQuery] = useState(initialQuery);
  const [selectedGenre, setSelectedGenre] = useState<CatalogGenre>(initialGenre);
  const [activeFilter, setActiveFilter] = useState<ExploreFilter>('all');
  const pendingUrlQueryRef = useRef<string | null>(null);
  const pendingUrlGenreRef = useRef<CatalogGenre | null>(null);

  const selectedTrack = shellStore((state) => state.selectedTrack);
  const selectTrack = shellStore((state) => state.selectTrack);
  const currentTrack = playerStore((state) => state.currentTrack);
  const playTrack = playerStore((state) => state.playTrack);

  useEffect(() => {
    const paramQuery = typeof searchParams?.q === 'string' ? searchParams.q : '';
    if (pendingUrlQueryRef.current !== null) {
      if (paramQuery === pendingUrlQueryRef.current) {
        pendingUrlQueryRef.current = null;
      }
      return;
    }
    setQuery(paramQuery);
  }, [searchParams?.q]);

  useEffect(() => {
    const paramGenre = normalizeCatalogGenre(searchParams?.genre);
    if (pendingUrlGenreRef.current !== null) {
      if (paramGenre === pendingUrlGenreRef.current) {
        pendingUrlGenreRef.current = null;
      }
      return;
    }
    setSelectedGenre(paramGenre);
  }, [searchParams?.genre]);

  const updateUrlSearch = (nextQuery: string, nextGenre: CatalogGenre): void => {
    pendingUrlQueryRef.current = nextQuery;
    pendingUrlGenreRef.current = nextGenre;
    const search: { q?: string; genre?: CatalogGenre } = {};
    if (nextQuery.trim().length > 0) {
      search.q = nextQuery;
    }
    if (nextGenre !== 'all') {
      search.genre = nextGenre;
    }
    void navigate({
      to: '/explore',
      search,
      replace: true,
    });
  };

  const {
    debouncedQuery,
    data: searchData,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    error,
    refetch,
  } = useInfiniteCatalogSearch(query, { searchRepository, debounceMs });

  const isBrowseMode = query.trim().length < 2;
  const browseQuery = useBrowseTracks(
    {
      genre: selectedGenre,
      time: 'week',
      underground: false,
      enabled: isBrowseMode,
    },
    catalogRepository,
  );

  const handleQueryChange = (nextValue: string): void => {
    setQuery(nextValue);
    updateUrlSearch(nextValue, selectedGenre);
  };

  const handleGenreChange = (nextGenre: CatalogGenre): void => {
    setSelectedGenre(nextGenre);
    updateUrlSearch(query, nextGenre);
  };

  const pages = searchData?.pages ?? [];
  const tracks = dedupeById(pages.map((page) => page.tracks));
  const albums = pages[0]?.albums ?? [];
  const artists = pages[0]?.artists ?? [];
  const playlists = pages[0]?.playlists ?? [];
  const browseTracks = flattenUniqueTracks(browseQuery.data?.pages);

  const totalMatches =
    tracks.length + albums.length + artists.length + playlists.length;
  const showTracks = activeFilter === 'all' || activeFilter === 'tracks';
  const showAlbums = activeFilter === 'all' || activeFilter === 'albums';
  const showArtists = activeFilter === 'all' || activeFilter === 'artists';
  const showPlaylists = activeFilter === 'all' || activeFilter === 'playlists';
  const isRefreshingSearch = isFetching && !isFetchingNextPage && totalMatches > 0;
  const isRefreshingBrowse =
    browseQuery.isFetching &&
    !browseQuery.isFetchingNextPage &&
    browseTracks.length > 0;

  return (
    <div className="space-y-8">
      <div className="space-y-4 pb-5 border-b border-[#292929]">
        <h1 className="text-[clamp(1.5rem,2.6vw,2.125rem)] font-bold tracking-[-0.025em] text-[#FFFFFF]">
          Jelajah &amp; Pencarian
        </h1>

        <div className="min-h-12 rounded-[500px] border border-[#7C7C7C] bg-[#000000] px-4 py-2 flex items-center gap-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#FFFFFF]">
          <Search
            className="w-4 h-4 text-[#B3B3B3] shrink-0"
            aria-hidden="true"
          />
          <label htmlFor="explore-search-input" className="sr-only">
            Cari di katalog VOKTRA
          </label>
          <input
            id="explore-search-input"
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Cari lagu, artis, album, atau playlist (min 2 karakter)..."
            className="w-full bg-transparent text-[#FFFFFF] text-sm font-medium placeholder:text-[#B3B3B3] focus:outline-none"
          />
        </div>

        {!isBrowseMode ? (
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter kategori pencarian"
            >
              {FILTER_TABS.map((tab) => {
                const isSelected = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`min-h-11 rounded-full border px-5 py-2 text-xs font-semibold cursor-pointer transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
                      isSelected
                        ? 'border-transparent'
                        : 'border-[#7C7C7C] bg-[#000000] text-[#B3B3B3] hover:text-[#FFFFFF] hover:bg-[#181818]'
                    }`}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--voktra-accent)',
                            color: 'var(--voktra-on-accent)',
                          }
                        : undefined
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            {isRefreshingSearch ? (
              <span role="status" className="text-xs text-[#B3B3B3] pl-1">
                Memperbarui hasil...
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {isBrowseMode ? (
        <div className="space-y-8">
          <section aria-label="Jelajah genre" className="space-y-3">
            <SectionHeader
              title="Jelajah Genre"
              subtitle="Pilih genre untuk langsung memutar trek populer tanpa mengetik"
            />
            <div
              className="grid grid-cols-2 min-[600px]:grid-cols-3 lg:grid-cols-4 gap-2.5"
              role="group"
              aria-label="Pilih genre jelajah"
            >
              {CATALOG_GENRES.map((genreOption) => {
                const isActive = selectedGenre === genreOption.id;
                return (
                  <button
                    key={genreOption.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleGenreChange(genreOption.id)}
                    className={`min-h-11 rounded-[8px] border px-4 py-3 text-left text-xs font-semibold transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
                      isActive
                        ? 'border-transparent'
                        : 'border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] hover:bg-[#181818]'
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
          </section>

          <section aria-label="Chart trek berdasarkan genre" className="space-y-4">
            <SectionHeader
              title={`Trek Populer · ${getGenreLabel(selectedGenre)}`}
              subtitle={
                isRefreshingBrowse
                  ? 'Memperbarui daftar...'
                  : `${browseTracks.length} trek tersedia`
              }
            />

            {browseQuery.isFetching && browseTracks.length === 0 ? (
              <div
                data-testid="explore-browse-loading"
                role="status"
                aria-busy="true"
                aria-label="Memuat daftar genre"
                className="space-y-2"
              >
                <span className="sr-only">Memuat daftar genre...</span>
                <div className="h-14 rounded-[8px] bg-[#000000] border border-[#292929] animate-pulse" />
                <div className="h-14 rounded-[8px] bg-[#000000] border border-[#292929] animate-pulse" />
                <div className="h-14 rounded-[8px] bg-[#000000] border border-[#292929] animate-pulse" />
              </div>
            ) : null}

            {browseQuery.isError ? (
              <StatusBanner
                title="Gagal Memuat Jelajah Genre"
                message={
                  browseQuery.error?.message ??
                  'Koneksi katalog sedang terganggu.'
                }
                tone="error"
                actionLabel="Coba Lagi"
                onAction={() => void browseQuery.refetch()}
              />
            ) : null}

            {!browseQuery.isFetching &&
            !browseQuery.isError &&
            browseTracks.length === 0 ? (
              <SurfaceCard className="p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-[#FFFFFF]">
                  Belum ada trek untuk genre {getGenreLabel(selectedGenre)}.
                </p>
                <button
                  type="button"
                  onClick={() => handleGenreChange('all')}
                  className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-2 text-xs font-semibold hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                >
                  Tampilkan Semua Genre
                </button>
              </SurfaceCard>
            ) : null}

            {browseTracks.length > 0 ? (
              <div
                className={`divide-y divide-[#292929] border-t border-b border-[#292929] transition-opacity voktra-motion-fast ${
                  isRefreshingBrowse ? 'opacity-70' : 'opacity-100'
                }`}
              >
                {browseTracks.map((track, index) => {
                  const isSelected =
                    (currentTrack?.id ?? selectedTrack?.id) === track.id;
                  return (
                    <div
                      key={track.id}
                      className={`px-3 min-[600px]:px-4 py-2 flex items-center justify-between gap-3 transition-colors voktra-motion-fast ${
                        isSelected ? 'bg-[#181818]' : 'hover:bg-[#181818]/70'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          selectTrack(track);
                          void playTrack(track, browseTracks);
                        }}
                        className="flex-1 min-w-0 min-h-11 rounded-[4px] text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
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
                            alt={track.album.title}
                            sizeClass="w-10 h-10"
                            roundedClass="rounded-[4px]"
                            width={40}
                            height={40}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                              {track.title}
                            </p>
                            <p className="text-xs font-normal text-[#B3B3B3] truncate">
                              {track.artist.name} · {track.album.title}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium tabular-nums text-[#B3B3B3] shrink-0">
                          {formatDurationMs(track.durationMs)}
                        </span>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <AddToPlaylistButton track={track} />
                        <LikeButton
                          track={track}
                          likedRepository={likedRepository}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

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
        </div>
      ) : (
        <>
          {isFetching && totalMatches === 0 ? (
            <div
              data-testid="explore-loading"
              role="status"
              aria-busy="true"
              aria-label="Mencari katalog"
              className="space-y-2"
            >
              <span className="sr-only">Mencari katalog...</span>
              <div className="h-14 rounded-[8px] bg-[#000000] border border-[#292929] animate-pulse" />
              <div className="h-14 rounded-[8px] bg-[#000000] border border-[#292929] animate-pulse" />
            </div>
          ) : null}

          {isError ? (
            <StatusBanner
              title="Koneksi Katalog Terputus"
              message={error?.message ?? 'Gagal melakukan pencarian katalog.'}
              tone="error"
              actionLabel="Coba Lagi"
              onAction={() => void refetch()}
            />
          ) : null}

          {!isFetching &&
          !isError &&
          debouncedQuery.length >= 2 &&
          totalMatches === 0 ? (
            <SurfaceCard className="p-8 text-center">
              <p className="text-sm font-semibold text-[#FFFFFF]">
                Tidak ditemukan hasil untuk &quot;{debouncedQuery}&quot;
              </p>
            </SurfaceCard>
          ) : null}

          {showTracks && tracks.length > 0 ? (
            <section aria-label="Hasil trek" className="space-y-3">
              <SectionHeader title={`Trek (${tracks.length})`} />
              <div
                className={`divide-y divide-[#292929] border-t border-b border-[#292929] transition-opacity voktra-motion-fast ${
                  isRefreshingSearch ? 'opacity-70' : 'opacity-100'
                }`}
              >
                {tracks.map((track) => {
                  const isSelected =
                    (currentTrack?.id ?? selectedTrack?.id) === track.id;
                  return (
                    <div
                      key={track.id}
                      className={`px-3 min-[600px]:px-4 py-2 flex items-center justify-between gap-3 transition-colors voktra-motion-fast ${
                        isSelected ? 'bg-[#181818]' : 'hover:bg-[#181818]/70'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          selectTrack(track);
                          void playTrack(track, tracks);
                        }}
                        className="flex-1 min-w-0 min-h-11 rounded-[4px] text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ArtworkFrame
                            src={track.album.coverUrl}
                            fallbackSrcs={track.album.coverFallbackUrls}
                            alt={track.album.title}
                            sizeClass="w-10 h-10"
                            roundedClass="rounded-[4px]"
                            width={40}
                            height={40}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                              {track.title}
                            </p>
                            <p className="text-xs font-normal text-[#B3B3B3] truncate">
                              {track.artist.name} · {track.album.title}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium tabular-nums text-[#B3B3B3] shrink-0">
                          {formatDurationMs(track.durationMs)}
                        </span>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <AddToPlaylistButton track={track} />
                        <LikeButton
                          track={track}
                          likedRepository={likedRepository}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {hasNextPage ? (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    disabled={isFetchingNextPage}
                    onClick={() => void fetchNextPage()}
                    className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#000000] text-[#FFFFFF] px-7 py-2.5 text-xs font-semibold hover:bg-[#181818] disabled:opacity-60 disabled:cursor-not-allowed transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                  >
                    {isFetchingNextPage
                      ? 'Memuat lagu...'
                      : 'Muat Lebih Banyak'}
                  </button>
                </div>
              ) : null}
            </section>
          ) : null}

          {showAlbums && albums.length > 0 ? (
            <section aria-label="Hasil album" className="space-y-3">
              <SectionHeader title={`Album (${albums.length})`} />
              <div className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3 gap-4">
                {albums.map((album) => (
                  <Link
                    key={album.id}
                    to="/albums/$albumId"
                    params={{ albumId: album.id }}
                    className="block rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                  >
                    <SurfaceCard
                      interactive
                      className="p-4 flex items-center gap-3.5"
                    >
                      <ArtworkFrame
                        src={album.coverUrl}
                        fallbackSrcs={album.coverFallbackUrls}
                        alt={album.title}
                        sizeClass="w-12 h-12"
                        roundedClass="rounded-[4px]"
                        width={48}
                        height={48}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#FFFFFF] truncate">
                          {album.title}
                        </p>
                        <p className="text-xs text-[#B3B3B3] mt-0.5 tabular-nums">
                          Rilis {album.releaseYear ?? '-'}
                        </p>
                      </div>
                    </SurfaceCard>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {showArtists && artists.length > 0 ? (
            <section aria-label="Hasil artis" className="space-y-3">
              <SectionHeader title={`Artist (${artists.length})`} />
              <div className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3 gap-4">
                {artists.map((artist) => (
                  <Link
                    key={artist.id}
                    to="/artists/$artistId"
                    params={{ artistId: artist.id }}
                    className="block rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                  >
                    <SurfaceCard
                      interactive
                      className="p-4 flex items-center gap-3.5"
                    >
                      <ArtworkFrame
                        src={artist.imageUrl}
                        fallbackSrcs={artist.imageFallbackUrls}
                        alt={artist.name}
                        sizeClass="w-12 h-12"
                        roundedClass="rounded-full"
                        width={48}
                        height={48}
                      />
                      <p className="text-sm font-bold text-[#FFFFFF] truncate">
                        {artist.name}
                      </p>
                    </SurfaceCard>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {showPlaylists && playlists.length > 0 ? (
            <section aria-label="Hasil playlist" className="space-y-3">
              <SectionHeader title={`Playlist (${playlists.length})`} />
              <div className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3 gap-4">
                {playlists.map((playlist) => (
                  <Link
                    key={playlist.id}
                    to="/playlists/$playlistId"
                    params={{ playlistId: playlist.id }}
                    className="block rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                  >
                    <SurfaceCard
                      interactive
                      className="p-4 flex items-center gap-3.5"
                    >
                      <ArtworkFrame
                        src={playlist.coverUrl}
                        fallbackSrcs={playlist.coverFallbackUrls}
                        alt={playlist.title}
                        sizeClass="w-12 h-12"
                        roundedClass="rounded-[4px]"
                        width={48}
                        height={48}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#FFFFFF] truncate">
                          {playlist.title}
                        </p>
                        {playlist.trackCountKnown !== false ? (
                          <p className="text-xs text-[#B3B3B3] mt-0.5 tabular-nums">
                            {playlist.trackCount} Trek
                          </p>
                        ) : null}
                      </div>
                    </SurfaceCard>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
