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
import type {
  AlbumBrief,
  ArtistBrief,
  ISearchRepository,
  PlaylistSummary,
  Track,
} from '../../../core/contracts/catalog.contracts';
import {
  formatDurationMs,
  SkewBadge,
  StatusBanner,
} from '../../../core/theme/personaPrimitives';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../../shell/store/useShellStore';
import { useCatalogSearch } from '../hooks/useCatalogSearch';

type NavigableSearchItem =
  | { readonly kind: 'track'; readonly id: string; readonly label: string; readonly sublabel: string; readonly data: Track }
  | { readonly kind: 'album'; readonly id: string; readonly label: string; readonly sublabel: string; readonly data: AlbumBrief }
  | { readonly kind: 'artist'; readonly id: string; readonly label: string; readonly sublabel: string; readonly data: ArtistBrief }
  | { readonly kind: 'playlist'; readonly id: string; readonly label: string; readonly sublabel: string; readonly data: PlaylistSummary };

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

  const { debouncedQuery, data, isFetching, isError, error, refetch } =
    useCatalogSearch(query, { searchRepository, debounceMs });

  const flatItems = useMemo<readonly NavigableSearchItem[]>(() => {
    if (!data) {
      return [];
    }
    const tracks: NavigableSearchItem[] = data.tracks.map((track) => ({
      kind: 'track',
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
      sublabel: 'Artis',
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
      const timer = globalThis.setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
      return () => globalThis.clearTimeout(timer);
    }
    setQuery('');
    setActiveIndex(0);
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [flatItems.length, debouncedQuery]);

  if (!isOpen) {
    return null;
  }

  const executeItem = async (item: NavigableSearchItem): Promise<void> => {
    if (item.kind === 'track') {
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
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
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
      className="fixed inset-0 z-50 bg-[#0A0B0F]/85 flex items-start justify-center p-4 md:pt-20"
      data-testid="quick-search-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pencarian cepat katalog"
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl border-2 border-white bg-[#161922] voktra-diagonal-cut"
      >
        <div className="p-4 border-b-2 border-white flex items-center gap-3 bg-[#0A0B0F]">
          <Search className="w-5 h-5 shrink-0 text-white" aria-hidden="true" />
          <label htmlFor="quick-search-input" className="sr-only">
            Cari trek, album, artis, atau playlist
          </label>
          <input
            ref={inputRef}
            id="quick-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik minimal 2 karakter (lagu, artis, album, playlist)..."
            className="flex-1 bg-transparent text-white text-sm font-bold placeholder:text-[#94A3B8] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            className="border-2 border-white bg-[#161922] text-white p-1.5 cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-4 space-y-3">
          {query.trim().length < 2 ? (
            <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
              Tekan panah atas/bawah untuk memilih, Enter untuk membuka, Esc untuk menutup.
            </p>
          ) : null}

          {isFetching ? (
            <div data-testid="quick-search-loading" className="space-y-2">
              <div className="h-10 border-2 border-white bg-[#0A0B0F] animate-pulse" />
              <div className="h-10 border-2 border-white bg-[#0A0B0F] animate-pulse" />
            </div>
          ) : null}

          {isError ? (
            <StatusBanner
              title="PENCARIAN GAGAL"
              message={error?.message ?? 'Gagal mencari katalog.'}
              tone="error"
              actionLabel="COBA LAGI"
              onAction={() => void refetch()}
            />
          ) : null}

          {!isFetching && !isError && debouncedQuery.length >= 2 && flatItems.length === 0 ? (
            <div className="border-2 border-white bg-[#0A0B0F] p-4 text-center">
              <p className="text-xs font-black uppercase">
                Tidak ada hasil untuk &quot;{debouncedQuery}&quot;
              </p>
            </div>
          ) : null}

          {flatItems.length > 0 ? (
            <ul role="listbox" aria-label="Hasil pencarian cepat" className="space-y-1.5">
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
                      className="w-full text-left border-2 border-white px-3 py-2.5 flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      style={{
                        backgroundColor: isActive ? 'var(--voktra-accent)' : '#0A0B0F',
                        color: isActive ? 'var(--voktra-on-accent)' : '#FFFFFF',
                      }}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-black uppercase truncate">
                          {item.label}
                        </p>
                        <p
                          className="text-xs truncate"
                          style={{
                            color: isActive ? 'var(--voktra-on-accent)' : '#94A3B8',
                          }}
                        >
                          {item.sublabel}
                        </p>
                      </div>
                      <SkewBadge variant={isActive ? 'neutral' : 'yellow'}>
                        {item.kind.toUpperCase()}
                      </SkewBadge>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        <div className="p-3 border-t-2 border-white bg-[#0A0B0F] flex items-center justify-between gap-3">
          <span className="text-[11px] font-bold uppercase text-[#94A3B8]">
            Shortcut: Ctrl+K / Esc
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
            className="border-2 border-white bg-[#161922] text-white px-3 py-1.5 text-xs font-black uppercase tracking-wider cursor-pointer hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Buka Halaman Explore
          </button>
        </div>
      </div>
    </div>
  );
}
