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
  { id: 'all', label: 'Semua' },
  { id: 'tracks', label: 'Trek' },
  { id: 'albums', label: 'Album' },
  { id: 'artists', label: 'Artist' },
  { id: 'playlists', label: 'Playlist' },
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
    <div className="space-y-8">
      <div className="space-y-4 pb-5 border-b border-[#292929]">
        <h1 className="text-[clamp(1.5rem,2.6vw,2.125rem)] font-bold tracking-[-0.025em] text-[#FFFFFF]">
          Jelajah &amp; Pencarian
        </h1>

        <div className="min-h-12 rounded-[500px] border border-[#7C7C7C] bg-[#000000] px-4 py-2 flex items-center gap-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#FFFFFF]">
          <Search className="w-4 h-4 text-[#B3B3B3] shrink-0" aria-hidden="true" />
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

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori pencarian">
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
      </div>

      {query.trim().length < 2 ? (
        <SurfaceCard className="p-6">
          <p className="text-sm text-[#B3B3B3]">
            Masukkan minimal 2 karakter untuk memulai pencarian katalog, atau tekan Ctrl+K kapan saja.
          </p>
        </SurfaceCard>
      ) : null}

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

      {!isFetching && !isError && debouncedQuery.length >= 2 && totalMatches === 0 ? (
        <SurfaceCard className="p-8 text-center">
          <p className="text-sm font-semibold text-[#FFFFFF]">
            Tidak ditemukan hasil untuk &quot;{debouncedQuery}&quot;
          </p>
        </SurfaceCard>
      ) : null}

      {showTracks && tracks.length > 0 ? (
        <section aria-label="Hasil trek" className="space-y-3">
          <SectionHeader title={`Trek (${tracks.length})`} />
          <div className="divide-y divide-[#292929] border-t border-b border-[#292929]">
            {tracks.map((track) => {
              const isSelected = (currentTrack?.id ?? selectedTrack?.id) === track.id;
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
          <SectionHeader title={`Album (${albums.length})`} />
          <div className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3 gap-4">
            {albums.map((album) => (
              <Link
                key={album.id}
                to="/albums/$albumId"
                params={{ albumId: album.id }}
                className="block rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                <SurfaceCard interactive className="p-4 flex items-center gap-3.5">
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
                <SurfaceCard interactive className="p-4 flex items-center gap-3.5">
                  <ArtworkFrame
                    src={artist.imageUrl}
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
                <SurfaceCard interactive className="p-4 flex items-center gap-3.5">
                  <ArtworkFrame
                    src={playlist.coverUrl}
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
                    <p className="text-xs text-[#B3B3B3] mt-0.5 tabular-nums">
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
