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
  StatusPill,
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
          : 'Gagal menghapus playlist.',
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
        setFormError('Gagal membuat playlist.');
      }
    }
  };

  const likedTracks = likedQuery.data ?? [];
  const playlists = playlistsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <SurfaceCard className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <StatusPill variant="accent">Personal Vault</StatusPill>
          <h1 className="mt-2 text-2xl md:text-3xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
            Library &amp; Playlists
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setFormError(null);
          }}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold cursor-pointer transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
          style={{
            backgroundColor: 'var(--voktra-accent)',
            color: 'var(--voktra-on-accent)',
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Buat Playlist</span>
        </button>
      </SurfaceCard>

      {showCreateForm ? (
        <SurfaceCard className="p-6">
          <form onSubmit={(e) => void handleCreateSubmit(e)} noValidate className="space-y-4">
            <h2 className="text-base font-semibold text-[#F4F4F5]">Playlist Baru</h2>

            {formError ? (
              <div
                role="alert"
                className="rounded-[8px] border border-[#FB7185]/40 bg-[#FB7185]/15 text-[#F4F4F5] px-3.5 py-2.5 text-xs font-medium"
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
                placeholder="Contoh: Midnight Synth Run"
                className="w-full rounded-[8px] border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2.5 text-sm placeholder:text-[#A1A1AA]/60 focus:border-white/[0.25] focus:outline-none"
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
                className="w-full rounded-[8px] border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2.5 text-sm placeholder:text-[#A1A1AA]/60 focus:border-white/[0.25] focus:outline-none"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="submit"
                disabled={createPlaylist.isPending}
                className="rounded-full px-4 py-2 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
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
                className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-4 py-2 text-xs font-medium cursor-pointer hover:bg-white/[0.08]"
              >
                Batal
              </button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <div
        className="inline-flex rounded-[10px] border border-white/[0.08] bg-[#121216] p-1 gap-1"
        role="tablist"
        aria-label="Kategori pustaka"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'likes'}
          onClick={() => setActiveTab('likes')}
          className={`rounded-[7px] px-4 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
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
          Liked Tracks ({likedTracks.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'playlists'}
          onClick={() => setActiveTab('playlists')}
          className={`rounded-[7px] px-4 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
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
          My Playlists ({playlists.length})
        </button>
      </div>

      {activeTab === 'likes' ? (
        <section aria-label="Daftar lagu favorit" className="space-y-1.5">
          {likedQuery.isError ? (
            <StatusBanner
              title="Gagal Memuat Favorit"
              message={likedQuery.error.message}
              tone="error"
              actionLabel="Coba Lagi"
              onAction={() => void likedQuery.refetch()}
            />
          ) : null}

          {likedTracks.length === 0 && !likedQuery.isLoading ? (
            <SurfaceCard className="p-6">
              <p className="text-sm text-[#A1A1AA]">
                Belum ada lagu favorit. Ketuk ikon hati pada lagu untuk menyimpannya di sini.
              </p>
            </SurfaceCard>
          ) : (
            likedTracks.map((track) => {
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
                    onClick={() => handlePlay(track, likedTracks)}
                    className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer"
                  >
                    <ArtworkFrame
                      src={track.album.coverUrl}
                      alt={track.album.title}
                      sizeClass="w-10 h-10"
                      roundedClass="rounded-[6px]"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {playlists.map((playlist) => (
              <SurfaceCard key={playlist.id} interactive className="p-4 flex flex-col justify-between gap-4">
                <Link
                  to="/playlists/$playlistId"
                  params={{ playlistId: playlist.id }}
                  className="block space-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5] rounded-[8px]"
                >
                  <ArtworkFrame
                    src={playlist.coverUrl}
                    alt={playlist.title}
                    sizeClass="w-full aspect-video"
                    roundedClass="rounded-[8px]"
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
                      className="rounded-md border border-[#FB7185]/40 bg-[#FB7185] text-[#09090B] px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                    >
                      {deletePlaylist.isPending ? 'Menghapus...' : 'Konfirmasi Hapus'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-md border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-white/[0.08]"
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
                    className="self-end rounded-md border border-white/[0.08] bg-[#18181D] text-[#A1A1AA] px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors hover:text-[#FB7185] hover:border-[#FB7185]/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                )}
              </SurfaceCard>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
