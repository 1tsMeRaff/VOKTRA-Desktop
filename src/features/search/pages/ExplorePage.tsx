import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ISearchRepository } from '../../../core/contracts/catalog.contracts';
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
    if (typeof searchParams?.q === 'string' && searchParams.q !== query) {
      setQuery(searchParams.q);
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
      <DiagonalCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <SkewBadge variant="accent">CATALOG EXPLORER</SkewBadge>
            <h1 className="mt-2 text-2xl md:text-3xl font-black italic uppercase">
              Explore & Search
            </h1>
          </div>
        </div>

        <div className="border-2 border-white bg-[#0A0B0F] px-3 py-2.5 flex items-center gap-3">
          <Search className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
          <label htmlFor="explore-search-input" className="sr-only">
            Cari di katalog VOKTRA
          </label>
          <input
            id="explore-search-input"
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Cari lagu, artis, album, atau playlist (min 2 karakter)..."
            className="w-full bg-transparent text-white text-sm font-semibold placeholder:text-[#94A3B8] focus:outline-none"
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
                className="border-2 border-white px-3 py-1.5 text-xs font-black uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                style={{
                  backgroundColor: isSelected ? 'var(--voktra-accent)' : '#0A0B0F',
                  color: isSelected ? 'var(--voktra-on-accent)' : '#FFFFFF',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </DiagonalCard>

      {query.trim().length < 2 ? (
        <DiagonalCard className="p-6">
          <p className="text-sm text-[#94A3B8]">
            Masukkan minimal 2 karakter untuk memulai pencarian katalog, atau tekan Ctrl+K kapan saja.
          </p>
        </DiagonalCard>
      ) : null}

      {isFetching ? (
        <div data-testid="explore-loading" className="space-y-3">
          <div className="h-14 border-2 border-white bg-[#161922] animate-pulse" />
          <div className="h-14 border-2 border-white bg-[#161922] animate-pulse" />
        </div>
      ) : null}

      {isError ? (
        <StatusBanner
          title="SIGNAL LOST"
          message={error?.message ?? 'Gagal melakukan pencarian katalog.'}
          tone="error"
          actionLabel="COBA LAGI"
          onAction={() => void refetch()}
        />
      ) : null}

      {!isFetching && !isError && debouncedQuery.length >= 2 && totalMatches === 0 ? (
        <DiagonalCard className="p-6 text-center">
          <p className="text-sm font-black uppercase">
            Tidak ditemukan hasil untuk &quot;{debouncedQuery}&quot;
          </p>
        </DiagonalCard>
      ) : null}

      {showTracks && tracks.length > 0 ? (
        <section aria-label="Hasil trek" className="space-y-2">
          <h2 className="text-sm font-black uppercase tracking-wider border-b-2 border-white pb-1.5">
            Tracks ({tracks.length})
          </h2>
          {tracks.map((track) => {
            const isSelected = (currentTrack?.id ?? selectedTrack?.id) === track.id;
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
                  onClick={() => {
                    selectTrack(track);
                    void playTrack(track, tracks);
                  }}
                  className="flex-1 min-w-0 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-black uppercase truncate">{track.title}</p>
                    <p
                      className="text-xs truncate"
                      style={{ color: isSelected ? 'var(--voktra-on-accent)' : '#94A3B8' }}
                    >
                      {track.artist.name} / {track.album.title}
                    </p>
                  </div>
                  <span className="text-xs font-bold shrink-0">
                    {formatDurationMs(track.durationMs)}
                  </span>
                </button>
                <LikeButton track={track} likedRepository={likedRepository} />
              </div>
            );
          })}
        </section>
      ) : null}

      {showAlbums && albums.length > 0 ? (
        <section aria-label="Hasil album" className="space-y-2">
          <h2 className="text-sm font-black uppercase tracking-wider border-b-2 border-white pb-1.5">
            Albums ({albums.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {albums.map((album) => (
              <Link
                key={album.id}
                to="/albums/$albumId"
                params={{ albumId: album.id }}
                className="border-2 border-white bg-[#161922] p-4 block hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <p className="text-sm font-black uppercase">{album.title}</p>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Rilis {album.releaseYear ?? '-'}
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {showArtists && artists.length > 0 ? (
        <section aria-label="Hasil artis" className="space-y-2">
          <h2 className="text-sm font-black uppercase tracking-wider border-b-2 border-white pb-1.5">
            Artists ({artists.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {artists.map((artist) => (
              <Link
                key={artist.id}
                to="/artists/$artistId"
                params={{ artistId: artist.id }}
                className="border-2 border-white bg-[#161922] p-4 block hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <p className="text-sm font-black uppercase">{artist.name}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {showPlaylists && playlists.length > 0 ? (
        <section aria-label="Hasil playlist" className="space-y-2">
          <h2 className="text-sm font-black uppercase tracking-wider border-b-2 border-white pb-1.5">
            Playlists ({playlists.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {playlists.map((playlist) => (
              <Link
                key={playlist.id}
                to="/playlists/$playlistId"
                params={{ playlistId: playlist.id }}
                className="border-2 border-white bg-[#161922] p-4 block hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <p className="text-sm font-black uppercase">{playlist.title}</p>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {playlist.trackCount} Trek
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
