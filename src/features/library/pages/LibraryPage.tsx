import { Link } from '@tanstack/react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <h1 className="text-2xl md:text-3xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
          Pustaka &amp; Playlist
        </h1>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setFormError(null);
          }}
          className="min-h-11 inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-transform duration-150 hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
            <h2 className="text-base font-semibold text-[#F4F4F5]">Playlist Baru</h2>

            {formError ? (
              <div
                role="alert"
                className="rounded-md border border-[#FB7185]/45 bg-[#FB7185]/15 text-[#F4F4F5] px-3.5 py-2.5 text-xs font-medium"
              >
                {formError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="new-playlist-title"
                className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
              >
                Judul Playlist
              </label>
              <input
                id="new-playlist-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Sesi Malam"
                className="w-full min-h-11 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2.5 text-sm placeholder:text-[#A1A1AA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              />
            </div>

            <div>
              <label
                htmlFor="new-playlist-desc"
                className="block text-xs font-medium text-[#A1A1AA] mb-1.5"
              >
                Deskripsi (Opsional)
              </label>
              <input
                id="new-playlist-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Maksimal 500 karakter"
                className="w-full min-h-11 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2.5 text-sm placeholder:text-[#A1A1AA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                disabled={createPlaylist.isPending}
                className="min-h-11 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
                className="min-h-11 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-4 py-2 text-xs font-medium hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                Batal
              </button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <div
        className="inline-flex rounded-lg border border-white/[0.08] bg-[#121216] p-1 gap-1"
        role="tablist"
        aria-label="Kategori pustaka"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'likes'}
          onClick={() => setActiveTab('likes')}
          className={`min-h-11 rounded-md px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] ${
            activeTab === 'likes' ? '' : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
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
          type="button"
          role="tab"
          aria-selected={activeTab === 'playlists'}
          onClick={() => setActiveTab('playlists')}
          className={`min-h-11 rounded-md px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] ${
            activeTab === 'playlists' ? '' : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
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
        <section aria-label="Daftar lagu favorit" className="space-y-1.5">
          {likedQuery.isLoading ? (
            <div
              role="status"
              aria-busy="true"
              data-testid="library-likes-loading"
              className="space-y-2"
            >
              <span className="sr-only">Memuat trek disukai...</span>
              <div className="h-14 rounded-md border border-white/[0.08] bg-[#121216] animate-pulse" />
              <div className="h-14 rounded-md border border-white/[0.08] bg-[#121216] animate-pulse" />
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
              <p className="text-sm text-[#A1A1AA]">
                Belum ada trek yang disukai. Ketuk ikon hati pada lagu untuk menyimpannya di sini.
              </p>
              <Link
                to="/explore"
                className="min-h-11 inline-flex items-center rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-4 py-2 text-xs font-medium hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              >
                Jelajahi Katalog
              </Link>
            </SurfaceCard>
          ) : (
            likedTracks.map((track) => {
              const isSelected = (currentTrack?.id ?? selectedTrack?.id) === track.id;
              return (
                <div
                  key={track.id}
                  className={`rounded-md border px-3 py-1.5 flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-[#6B6B76] bg-white/[0.06]'
                      : 'border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePlay(track, likedTracks)}
                    className="flex-1 min-w-0 min-h-11 text-left flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] rounded"
                  >
                    <ArtworkFrame
                      src={track.album.coverUrl}
                      fallbackSrcs={track.album.coverFallbackUrls}
                      alt={track.album.title}
                      sizeClass="w-10 h-10"
                      roundedClass="rounded-md"
                      width={40}
                      height={40}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F4F5] truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#A1A1AA] truncate tabular-nums">
                        {track.artist.name} · {formatDurationMs(track.durationMs)}
                      </p>
                    </div>
                  </button>
                  <LikeButton track={track} likedRepository={libraryRepository} />
                </div>
              );
            })
          )}
        </section>
      ) : (
        <section aria-label="Daftar playlist saya" className="space-y-4">
          {playlistsQuery.isLoading ? (
            <div
              role="status"
              aria-busy="true"
              data-testid="library-playlists-loading"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <span className="sr-only">Memuat daftar Playlist...</span>
              <div className="h-44 rounded-lg border border-white/[0.08] bg-[#121216] animate-pulse" />
              <div className="h-44 rounded-lg border border-white/[0.08] bg-[#121216] animate-pulse" />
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
              <p className="text-sm text-[#A1A1AA]">
                Belum ada Playlist. Buat Playlist pertama Anda untuk mengumpulkan trek pilihan.
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(true);
                  setFormError(null);
                }}
                className="min-h-11 inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {playlists.map((playlist) => (
                <SurfaceCard key={playlist.id} interactive className="p-4 flex flex-col justify-between gap-4">
                  <Link
                    to="/playlists/$playlistId"
                    params={{ playlistId: playlist.id }}
                    className="block space-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] rounded-md"
                  >
                    <ArtworkFrame
                      src={playlist.coverUrl}
                      fallbackSrcs={playlist.coverFallbackUrls}
                      alt={playlist.title}
                      sizeClass="w-full aspect-video"
                      roundedClass="rounded-md"
                      width={360}
                      height={202}
                    />
                    <div>
                      <h2 className="text-base font-semibold text-[#F4F4F5] truncate">
                        {playlist.title}
                      </h2>
                      <p className="text-xs text-[#A1A1AA] tabular-nums mt-0.5">
                        {playlist.trackCount} Trek
                      </p>
                      {playlist.description ? (
                        <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2">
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
                        className="min-h-11 rounded-md bg-[#FB7185] text-[#09090B] px-3.5 py-2 text-xs font-semibold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
                      >
                        {deletePlaylist.isPending ? 'Menghapus...' : 'Konfirmasi Hapus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-11 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2 text-xs font-medium hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
                      className="self-end min-h-11 rounded-md border border-[#6B6B76] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors hover:text-[#FB7185] hover:border-[#FB7185] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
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
