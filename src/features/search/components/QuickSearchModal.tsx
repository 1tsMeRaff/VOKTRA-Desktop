import { useNavigate } from '@tanstack/react-router';
import { Search, X } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import { useFocusTrap } from '../../../core/a11y/useFocusTrap';
import type {
  AlbumBrief,
  ArtistBrief,
  ISearchRepository,
  PlaylistSummary,
  Track,
} from '../../../core/contracts/catalog.contracts';
import {
  formatDurationMs,
  StatusBanner,
  StatusPill,
} from '../../../core/theme/uiPrimitives';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../../shell/store/useShellStore';
import { useCatalogSearch } from '../hooks/useCatalogSearch';

type NavigableSearchItem =
  | { readonly kind: 'trek'; readonly id: string; readonly label: string; readonly sublabel: string; readonly data: Track }
  | { readonly kind: 'album'; readonly id: string; readonly label: string; readonly sublabel: string; readonly data: AlbumBrief }
  | { readonly kind: 'artist'; readonly id: string; readonly label: string; readonly sublabel: string; readonly data: ArtistBrief }
  | { readonly kind: 'playlist'; readonly id: string; readonly label: string; readonly sublabel: string; readonly data: PlaylistSummary };

const KIND_LABELS: Record<NavigableSearchItem['kind'], string> = {
  trek: 'Trek',
  album: 'Album',
  artist: 'Artist',
  playlist: 'Playlist',
};

interface QuickSearchModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly searchRepository?: ISearchRepository;
  readonly debounceMs?: number;
}

export function QuickSearchModal({
  isOpen,
  onClose,
  shellStore,
  playerStore = usePlayerStore,
  searchRepository,
  debounceMs = 250,
}: QuickSearchModalProps) {
  const navigate = useNavigate();
  const selectTrack = shellStore((state) => state.selectTrack);
  const playTrack = playerStore((state) => state.playTrack);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({
    isOpen,
    containerRef: dialogRef,
    onClose,
    initialFocusRef: inputRef,
  });

  const { debouncedQuery, data, isFetching, isError, error, refetch } =
    useCatalogSearch(query, { searchRepository, debounceMs });

  const flatItems = useMemo<readonly NavigableSearchItem[]>(() => {
    if (!data) {
      return [];
    }
    const tracks: NavigableSearchItem[] = data.tracks.map((track) => ({
      kind: 'trek',
      id: `track-${track.id}`,
      label: track.title,
      sublabel: `${track.artist.name} (${formatDurationMs(track.durationMs)})`,
      data: track,
    }));
    const albums: NavigableSearchItem[] = data.albums.map((album) => ({
      kind: 'album',
      id: `album-${album.id}`,
      label: album.title,
      sublabel: album.releaseYear ? `Album ${album.releaseYear}` : 'Album',
      data: album,
    }));
    const artists: NavigableSearchItem[] = data.artists.map((artist) => ({
      kind: 'artist',
      id: `artist-${artist.id}`,
      label: artist.name,
      sublabel: 'Artist',
      data: artist,
    }));
    const playlists: NavigableSearchItem[] = data.playlists.map((playlist) => ({
      kind: 'playlist',
      id: `playlist-${playlist.id}`,
      label: playlist.title,
      sublabel: `${playlist.trackCount} Trek`,
      data: playlist,
    }));
    return [...tracks, ...albums, ...artists, ...playlists];
  }, [data]);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      return;
    }
    setQuery('');
    setActiveIndex(0);
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [flatItems.length, debouncedQuery]);

  if (!isOpen) {
    return null;
  }

  const executeItem = async (item: NavigableSearchItem): Promise<void> => {
    if (item.kind === 'trek') {
      selectTrack(item.data);
      void playTrack(item.data, data?.tracks ?? [item.data]);
      onClose();
      return;
    }
    if (item.kind === 'album') {
      onClose();
      await navigate({ to: '/albums/$albumId', params: { albumId: item.data.id } });
      return;
    }
    if (item.kind === 'artist') {
      onClose();
      await navigate({ to: '/artists/$artistId', params: { artistId: item.data.id } });
      return;
    }
    onClose();
    await navigate({ to: '/playlists/$playlistId', params: { playlistId: item.data.id } });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (flatItems.length === 0) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      return;
    }
    if (event.key === 'Enter') {
      const selected = flatItems[activeIndex];
      if (selected) {
        event.preventDefault();
        void executeItem(selected);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#000000]/80 flex items-start justify-center p-4 md:pt-20"
      data-testid="quick-search-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Pencarian cepat katalog"
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl rounded-[8px] border border-[#7C7C7C] bg-[#000000] overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#292929] flex items-center gap-3 focus-within:bg-[#121212]">
          <Search className="w-4 h-4 shrink-0 text-[#B3B3B3]" aria-hidden="true" />
          <label htmlFor="quick-search-input" className="sr-only">
            Cari trek, album, artis, atau playlist
          </label>
          <input
            ref={inputRef}
            id="quick-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik minimal 2 karakter (trek, Artist, Album, Playlist)..."
            className="flex-1 min-w-0 min-h-11 bg-transparent px-2 text-[#FFFFFF] text-sm font-medium placeholder:text-[#B3B3B3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] rounded-[4px]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-3.5 space-y-2.5 bg-[#121212]">
          {query.trim().length < 2 ? (
            <p className="px-1 text-xs text-[#B3B3B3]">
              Tekan panah atas/bawah untuk memilih, Enter untuk membuka, Esc untuk menutup.
            </p>
          ) : null}

          {isFetching ? (
            <div
              data-testid="quick-search-loading"
              aria-busy="true"
              role="status"
              className="space-y-2"
            >
              <span className="sr-only">Mencari katalog...</span>
              <div className="h-11 rounded-[8px] border border-[#292929] bg-[#000000] animate-pulse" />
              <div className="h-11 rounded-[8px] border border-[#292929] bg-[#000000] animate-pulse" />
            </div>
          ) : null}

          {isError ? (
            <StatusBanner
              title="Pencarian Gagal"
              message={error?.message ?? 'Gagal mencari katalog.'}
              tone="error"
              actionLabel="Coba Lagi"
              onAction={() => void refetch()}
            />
          ) : null}

          {!isFetching && !isError && debouncedQuery.length >= 2 && flatItems.length === 0 ? (
            <div className="rounded-[8px] bg-[#000000] border border-[#292929] p-5 text-center">
              <p className="text-xs font-medium text-[#B3B3B3]">
                Tidak ada hasil untuk &quot;{debouncedQuery}&quot;
              </p>
            </div>
          ) : null}

          {flatItems.length > 0 ? (
            <ul role="listbox" aria-label="Hasil pencarian cepat" className="space-y-1">
              {flatItems.map((item, index) => {
                const isActive = index === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => void executeItem(item)}
                      className={`w-full min-h-11 text-left rounded-[8px] border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
                        isActive
                          ? 'border-[#7C7C7C] bg-[#181818]'
                          : 'border-transparent hover:bg-[#000000]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                          {item.label}
                        </p>
                        <p className="text-xs text-[#B3B3B3] truncate">
                          {item.sublabel}
                        </p>
                      </div>
                      <StatusPill variant={isActive ? 'accent' : 'neutral'}>
                        {KIND_LABELS[item.kind]}
                      </StatusPill>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        <div className="px-4 py-3 border-t border-[#292929] bg-[#000000] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#B3B3B3]">
            Pintasan: Ctrl+K / Esc
          </span>
          <button
            type="button"
            onClick={() => {
              const targetQuery = query.trim();
              onClose();
              void navigate({
                to: '/explore',
                search: targetQuery ? { q: targetQuery } : {},
              });
            }}
            className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-1.5 text-xs font-semibold transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          >
            Buka Halaman Jelajah
          </button>
        </div>
      </div>
    </div>
  );
}
