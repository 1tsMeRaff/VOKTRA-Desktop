import { Link } from '@tanstack/react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { Track } from '../../../core/contracts/catalog.contracts';
import type { ILibraryRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
import { DomainValidationError } from '../../../core/domain/errors';
import {
  assertValidPlaylistDescription,
  assertValidPlaylistTitle,
} from '../../../core/domain/validators';
import {
  ArtworkFrame,
  formatDurationMs,
  StatusBanner,
  SurfaceCard,
} from '../../../core/theme/uiPrimitives';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../../shell/store/useShellStore';
import { LikeButton } from '../components/LikeButton';
import {
  useCreatePlaylist,
  useDeletePlaylist,
  useLikedTracks,
  useUserPlaylists,
} from '../hooks/useLibrary';

type LibraryTab = 'likes' | 'playlists';

interface LibraryPageProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly libraryRepository?: ILibraryRepository;
}

export function LibraryPage({
  shellStore,
  playerStore = usePlayerStore,
  libraryRepository = appContainer.libraryRepository,
}: LibraryPageProps) {
  const [activeTab, setActiveTab] = useState<LibraryTab>('likes');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const likesTabRef = useRef<HTMLButtonElement | null>(null);
  const playlistsTabRef = useRef<HTMLButtonElement | null>(null);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const nextTab: LibraryTab = activeTab === 'likes' ? 'playlists' : 'likes';
      setActiveTab(nextTab);
      (nextTab === 'likes' ? likesTabRef.current : playlistsTabRef.current)?.focus();
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      setActiveTab('likes');
      likesTabRef.current?.focus();
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      setActiveTab('playlists');
      playlistsTabRef.current?.focus();
    }
  };

  const selectedTrack = shellStore((state) => state.selectedTrack);
  const selectTrack = shellStore((state) => state.selectTrack);
  const currentTrack = playerStore((state) => state.currentTrack);
  const playTrack = playerStore((state) => state.playTrack);

  const likedQuery = useLikedTracks(libraryRepository);
  const playlistsQuery = useUserPlaylists(libraryRepository);
  const createPlaylist = useCreatePlaylist(libraryRepository);
  const deletePlaylist = useDeletePlaylist(libraryRepository);

  const handlePlay = (track: Track, queue: readonly Track[]): void => {
    selectTrack(track);
    void playTrack(track, queue);
  };

  const handleConfirmDelete = async (playlistId: string): Promise<void> => {
    setDeleteError(null);
    try {
      await deletePlaylist.mutateAsync(playlistId);
      setConfirmDeleteId(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : 'Gagal menghapus Playlist.',
      );
    }
  };

  const handleCreateSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);
    try {
      const validTitle = assertValidPlaylistTitle(title);
      const validDesc = assertValidPlaylistDescription(description);
      await createPlaylist.mutateAsync({
        title: validTitle,
        description: validDesc,
      });
      setTitle('');
      setDescription('');
      setShowCreateForm(false);
      setActiveTab('playlists');
    } catch (err) {
      if (err instanceof DomainValidationError || err instanceof Error) {
        setFormError(err.message);
      } else {
        setFormError('Gagal membuat Playlist.');
      }
    }
  };

  const likedTracks = likedQuery.data ?? [];
  const playlists = playlistsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#292929] pb-5">
        <h1 className="text-[clamp(1.5rem,2.6vw,2.125rem)] font-bold tracking-[-0.025em] text-[#FFFFFF]">
          Pustaka &amp; Playlist
        </h1>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setFormError(null);
          }}
          className="min-h-11 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition-transform voktra-motion-fast hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
          style={{
            backgroundColor: 'var(--voktra-accent)',
            color: 'var(--voktra-on-accent)',
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Buat Playlist</span>
        </button>
      </div>

      {showCreateForm ? (
        <SurfaceCard className="p-5 md:p-6">
          <form onSubmit={(e) => void handleCreateSubmit(e)} noValidate className="space-y-4">
            <h2 className="text-base font-semibold text-[#FFFFFF]">Playlist Baru</h2>

            {formError ? (
              <div
                role="alert"
                className="rounded-[8px] border border-[#FB7185] bg-[#FB7185]/15 text-[#FFFFFF] px-3.5 py-2.5 text-xs font-medium"
              >
                {formError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="new-playlist-title"
                className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
              >
                Judul Playlist
              </label>
              <input
                id="new-playlist-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Sesi Malam"
                className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-3.5 py-2.5 text-sm placeholder:text-[#B3B3B3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              />
            </div>

            <div>
              <label
                htmlFor="new-playlist-desc"
                className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
              >
                Deskripsi (Opsional)
              </label>
              <input
                id="new-playlist-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Maksimal 500 karakter"
                className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-3.5 py-2.5 text-sm placeholder:text-[#B3B3B3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                disabled={createPlaylist.isPending}
                className="min-h-11 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                style={{
                  backgroundColor: 'var(--voktra-accent)',
                  color: 'var(--voktra-on-accent)',
                }}
              >
                {createPlaylist.isPending ? 'Menyimpan...' : 'Simpan Playlist'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-2 text-xs font-semibold transition-colors voktra-motion-fast hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                Batal
              </button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <div
        className="inline-flex rounded-[50px] border border-[#292929] bg-[#000000] p-1 gap-1"
        role="tablist"
        aria-label="Kategori pustaka"
        onKeyDown={handleTabKeyDown}
      >
        <button
          ref={likesTabRef}
          id="library-tab-likes"
          type="button"
          role="tab"
          aria-selected={activeTab === 'likes'}
          aria-controls="library-panel-likes"
          tabIndex={activeTab === 'likes' ? 0 : -1}
          onClick={() => setActiveTab('likes')}
          className={`min-h-11 rounded-full px-5 py-2 text-xs font-bold transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
            activeTab === 'likes' ? '' : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
          }`}
          style={
            activeTab === 'likes'
              ? {
                  backgroundColor: 'var(--voktra-accent)',
                  color: 'var(--voktra-on-accent)',
                }
              : undefined
          }
        >
          Trek Disukai ({likedTracks.length})
        </button>

        <button
          ref={playlistsTabRef}
          id="library-tab-playlists"
          type="button"
          role="tab"
          aria-selected={activeTab === 'playlists'}
          aria-controls="library-panel-playlists"
          tabIndex={activeTab === 'playlists' ? 0 : -1}
          onClick={() => setActiveTab('playlists')}
          className={`min-h-11 rounded-full px-5 py-2 text-xs font-bold transition-colors voktra-motion-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] ${
            activeTab === 'playlists' ? '' : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
          }`}
          style={
            activeTab === 'playlists'
              ? {
                  backgroundColor: 'var(--voktra-accent)',
                  color: 'var(--voktra-on-accent)',
                }
              : undefined
          }
        >
          Playlist Saya ({playlists.length})
        </button>
      </div>

      {activeTab === 'likes' ? (
        <section
          id="library-panel-likes"
          role="tabpanel"
          aria-labelledby="library-tab-likes"
          aria-label="Daftar lagu favorit"
          className="space-y-2"
        >
          {likedQuery.isLoading ? (
            <div
              role="status"
              aria-busy="true"
              data-testid="library-likes-loading"
              className="space-y-2"
            >
              <span className="sr-only">Memuat trek disukai...</span>
              <div className="h-14 rounded-[8px] border border-[#292929] bg-[#000000] animate-pulse" />
              <div className="h-14 rounded-[8px] border border-[#292929] bg-[#000000] animate-pulse" />
            </div>
          ) : null}

          {likedQuery.isError ? (
            <StatusBanner
              title="Gagal Memuat Favorit"
              message={likedQuery.error.message}
              tone="error"
              actionLabel="Coba Lagi"
              onAction={() => void likedQuery.refetch()}
            />
          ) : null}

          {!likedQuery.isLoading && !likedQuery.isError && likedTracks.length === 0 ? (
            <SurfaceCard className="p-6 space-y-3">
              <p className="text-sm text-[#B3B3B3]">
                Belum ada trek yang disukai. Ketuk ikon hati pada lagu untuk menyimpannya di sini.
              </p>
              <Link
                to="/explore"
                className="min-h-11 inline-flex items-center rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-2 text-xs font-semibold hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                Jelajahi Katalog
              </Link>
            </SurfaceCard>
          ) : (
            <div className="divide-y divide-[#292929] border-t border-b border-[#292929]">
              {likedTracks.map((track) => {
                const isSelected = (currentTrack?.id ?? selectedTrack?.id) === track.id;
                return (
                  <div
                    key={track.id}
                    className={`px-3 py-2 flex items-center justify-between gap-3 transition-colors voktra-motion-fast ${
                      isSelected
                        ? 'bg-[#181818]'
                        : 'hover:bg-[#181818]/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handlePlay(track, likedTracks)}
                      className="flex-1 min-w-0 min-h-11 text-left flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] rounded-[4px]"
                    >
                      <ArtworkFrame
                        src={track.album.coverUrl}
                        fallbackSrcs={track.album.coverFallbackUrls}
                        alt=""
                        sizeClass="w-10 h-10"
                        roundedClass="rounded-[4px]"
                        width={40}
                        height={40}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                          {track.title}
                        </p>
                        <p className="text-xs font-normal text-[#B3B3B3] truncate tabular-nums">
                          {track.artist.name} · {formatDurationMs(track.durationMs)}
                        </p>
                      </div>
                    </button>
                    <LikeButton track={track} likedRepository={libraryRepository} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section
          id="library-panel-playlists"
          role="tabpanel"
          aria-labelledby="library-tab-playlists"
          aria-label="Daftar playlist saya"
          className="space-y-4"
        >
          {playlistsQuery.isLoading ? (
            <div
              role="status"
              aria-busy="true"
              data-testid="library-playlists-loading"
              className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <span className="sr-only">Memuat daftar Playlist...</span>
              <div className="h-44 rounded-[8px] voktra-card animate-pulse" />
              <div className="h-44 rounded-[8px] voktra-card animate-pulse" />
            </div>
          ) : null}

          {playlistsQuery.isError ? (
            <StatusBanner
              title="Gagal Memuat Playlist"
              message={playlistsQuery.error.message}
              tone="error"
              actionLabel="Coba Lagi"
              onAction={() => void playlistsQuery.refetch()}
            />
          ) : null}

          {deleteError ? (
            <StatusBanner
              title="Gagal Menghapus Playlist"
              message={deleteError}
              tone="error"
            />
          ) : null}

          {!playlistsQuery.isLoading && !playlistsQuery.isError && playlists.length === 0 ? (
            <SurfaceCard className="p-6 space-y-3">
              <p className="text-sm text-[#B3B3B3]">
                Belum ada Playlist. Buat Playlist pertama Anda untuk mengumpulkan trek pilihan.
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(true);
                  setFormError(null);
                }}
                className="min-h-11 inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                style={{
                  backgroundColor: 'var(--voktra-accent)',
                  color: 'var(--voktra-on-accent)',
                }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Buat Playlist Pertama</span>
              </button>
            </SurfaceCard>
          ) : (
            <div className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3 gap-4">
              {playlists.map((playlist) => (
                <SurfaceCard key={playlist.id} interactive className="p-4 flex flex-col justify-between gap-4">
                  <Link
                    to="/playlists/$playlistId"
                    params={{ playlistId: playlist.id }}
                    className="block space-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] rounded-[8px]"
                  >
                    <ArtworkFrame
                      src={playlist.coverUrl}
                      fallbackSrcs={playlist.coverFallbackUrls}
                      alt={playlist.title}
                      sizeClass="w-full aspect-square"
                      roundedClass="rounded-[8px]"
                      width={360}
                      height={360}
                    />
                    <div>
                      <h2 className="text-base font-bold text-[#FFFFFF] truncate">
                        {playlist.title}
                      </h2>
                      <p className="text-xs text-[#B3B3B3] tabular-nums mt-0.5">
                        {playlist.trackCount} Trek
                      </p>
                      {playlist.description ? (
                        <p className="text-xs text-[#B3B3B3] mt-1 line-clamp-2">
                          {playlist.description}
                        </p>
                      ) : null}
                    </div>
                  </Link>

                  {confirmDeleteId === playlist.id ? (
                    <div className="self-end flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deletePlaylist.isPending}
                        onClick={() => void handleConfirmDelete(playlist.id)}
                        className="min-h-11 rounded-full bg-[#FB7185] text-[#000000] px-4 py-2 text-xs font-bold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                      >
                        {deletePlaylist.isPending ? 'Menghapus...' : 'Konfirmasi Hapus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-4 py-2 text-xs font-semibold hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setConfirmDeleteId(playlist.id);
                      }}
                      aria-label={`Hapus playlist ${playlist.title}`}
                      className="self-end min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors voktra-motion-fast hover:text-[#FB7185] hover:border-[#FB7185] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  )}
                </SurfaceCard>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
