import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ISearchRepository } from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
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
import type { ShellState } from '../../shell/store/useShellStore';
import { useCatalogSearch } from '../hooks/useCatalogSearch';

type ExploreFilter = 'all' | 'tracks' | 'albums' | 'artists' | 'playlists';

const FILTER_TABS: readonly { readonly id: ExploreFilter; readonly label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'tracks', label: 'Tracks' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artists' },
  { id: 'playlists', label: 'Playlists' },
];

interface ExplorePageProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly searchRepository?: ISearchRepository;
  readonly likedRepository?: ILikedTracksRepository;
  readonly debounceMs?: number;
}

export function ExplorePage({
  shellStore,
  playerStore = usePlayerStore,
  searchRepository,
  likedRepository,
  debounceMs = 250,
}: ExplorePageProps) {
  const navigate = useNavigate();
  const searchParams = useSearch({ strict: false }) as { q?: string };
  const initialQuery = typeof searchParams?.q === 'string' ? searchParams.q : '';

  const [query, setQuery] = useState(initialQuery);
  const [activeFilter, setActiveFilter] = useState<ExploreFilter>('all');

  const selectedTrack = shellStore((state) => state.selectedTrack);
  const selectTrack = shellStore((state) => state.selectTrack);
  const currentTrack = playerStore((state) => state.currentTrack);
  const playTrack = playerStore((state) => state.playTrack);

  useEffect(() => {
    const paramQuery = typeof searchParams?.q === 'string' ? searchParams.q : '';
    if (paramQuery !== query) {
      setQuery(paramQuery);
    }
  }, [searchParams?.q]);

  const { debouncedQuery, data, isFetching, isError, error, refetch } =
    useCatalogSearch(query, { searchRepository, debounceMs });

  const handleQueryChange = (nextValue: string): void => {
    setQuery(nextValue);
    void navigate({
      to: '/explore',
      search: nextValue.trim().length > 0 ? { q: nextValue } : {},
      replace: true,
    });
  };

  const tracks = data?.tracks ?? [];
  const albums = data?.albums ?? [];
  const artists = data?.artists ?? [];
  const playlists = data?.playlists ?? [];

  const totalMatches = tracks.length + albums.length + artists.length + playlists.length;
  const showTracks = activeFilter === 'all' || activeFilter === 'tracks';
  const showAlbums = activeFilter === 'all' || activeFilter === 'albums';
  const showArtists = activeFilter === 'all' || activeFilter === 'artists';
  const showPlaylists = activeFilter === 'all' || activeFilter === 'playlists';

  return (
    <div className="space-y-6">
      <SurfaceCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <StatusPill variant="accent">Catalog Explorer</StatusPill>
            <h1 className="mt-2 text-2xl md:text-3xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
              Explore &amp; Search
            </h1>
          </div>
        </div>

        <div className="rounded-[10px] border border-white/[0.1] bg-[#18181D] px-3.5 py-2.5 flex items-center gap-3 focus-within:border-white/[0.24] transition-colors">
          <Search className="w-4 h-4 text-[#A1A1AA] shrink-0" aria-hidden="true" />
          <label htmlFor="explore-search-input" className="sr-only">
            Cari di katalog VOKTRA
          </label>
          <input
            id="explore-search-input"
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Cari lagu, artis, album, atau playlist (min 2 karakter)..."
            className="w-full bg-transparent text-[#F4F4F5] text-sm placeholder:text-[#A1A1AA] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori pencarian">
          {FILTER_TABS.map((tab) => {
            const isSelected = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveFilter(tab.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] ${
                  isSelected
                    ? 'border-transparent'
                    : 'border-white/[0.1] bg-[#18181D] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-white/[0.2]'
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
      </SurfaceCard>

      {query.trim().length < 2 ? (
        <SurfaceCard className="p-6">
          <p className="text-sm text-[#A1A1AA]">
            Masukkan minimal 2 karakter untuk memulai pencarian katalog, atau tekan Ctrl+K kapan saja.
          </p>
        </SurfaceCard>
      ) : null}

      {isFetching ? (
        <div data-testid="explore-loading" className="space-y-2.5">
          <div className="h-14 rounded-[8px] border border-white/[0.06] bg-[#121216] animate-pulse" />
          <div className="h-14 rounded-[8px] border border-white/[0.06] bg-[#121216] animate-pulse" />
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

      {!isFetching && !isError && debouncedQuery.length >= 2 && totalMatches === 0 ? (
        <SurfaceCard className="p-8 text-center">
          <p className="text-sm font-medium text-[#F4F4F5]">
            Tidak ditemukan hasil untuk &quot;{debouncedQuery}&quot;
          </p>
        </SurfaceCard>
      ) : null}

      {showTracks && tracks.length > 0 ? (
        <section aria-label="Hasil trek" className="space-y-3">
          <SectionHeader title={`Tracks (${tracks.length})`} />
          <div className="space-y-1">
            {tracks.map((track) => {
              const isSelected = (currentTrack?.id ?? selectedTrack?.id) === track.id;
              return (
                <div
                  key={track.id}
                  className={`rounded-[8px] border px-3.5 py-2.5 flex items-center justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'border-white/[0.16] bg-white/[0.08]'
                      : 'border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      selectTrack(track);
                      void playTrack(track, tracks);
                    }}
                    className="flex-1 min-w-0 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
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
                    <span className="text-xs font-medium tabular-nums text-[#A1A1AA] shrink-0">
                      {formatDurationMs(track.durationMs)}
                    </span>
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
      ) : null}

      {showAlbums && albums.length > 0 ? (
        <section aria-label="Hasil album" className="space-y-3">
          <SectionHeader title={`Albums (${albums.length})`} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {albums.map((album) => (
              <Link
                key={album.id}
                to="/albums/$albumId"
                params={{ albumId: album.id }}
                className="block rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                <SurfaceCard interactive className="p-4 flex items-center gap-3.5">
                  <ArtworkFrame
                    src={album.coverUrl}
                    fallbackSrcs={album.coverFallbackUrls}
                    alt={album.title}
                    sizeClass="w-12 h-12"
                    roundedClass="rounded-[8px]"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F4F4F5] truncate">
                      {album.title}
                    </p>
                    <p className="text-xs text-[#A1A1AA] mt-0.5 tabular-nums">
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
          <SectionHeader title={`Artists (${artists.length})`} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {artists.map((artist) => (
              <Link
                key={artist.id}
                to="/artists/$artistId"
                params={{ artistId: artist.id }}
                className="block rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                <SurfaceCard interactive className="p-4 flex items-center gap-3.5">
                  <ArtworkFrame
                    src={artist.imageUrl}
                    alt={artist.name}
                    sizeClass="w-12 h-12"
                    roundedClass="rounded-full"
                  />
                  <p className="text-sm font-semibold text-[#F4F4F5] truncate">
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
          <SectionHeader title={`Playlists (${playlists.length})`} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {playlists.map((playlist) => (
              <Link
                key={playlist.id}
                to="/playlists/$playlistId"
                params={{ playlistId: playlist.id }}
                className="block rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                <SurfaceCard interactive className="p-4 flex items-center gap-3.5">
                  <ArtworkFrame
                    src={playlist.coverUrl}
                    alt={playlist.title}
                    sizeClass="w-12 h-12"
                    roundedClass="rounded-[8px]"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F4F4F5] truncate">
                      {playlist.title}
                    </p>
                    <p className="text-xs text-[#A1A1AA] mt-0.5 tabular-nums">
                      {playlist.trackCount} Trek
                    </p>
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
