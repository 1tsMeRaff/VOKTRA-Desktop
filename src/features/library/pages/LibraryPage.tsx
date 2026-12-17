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
  DiagonalCard,
  formatDurationMs,
  SkewBadge,
  StatusBanner,
} from '../../../core/theme/personaPrimitives';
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
      <DiagonalCard className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <SkewBadge variant="accent">PERSONAL VAULT</SkewBadge>
          <h1 className="mt-2 text-2xl md:text-3xl font-black italic uppercase">
            Library & Playlists
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setFormError(null);
          }}
          className="flex items-center gap-2 border-2 border-white px-4 py-2.5 text-xs font-black uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          style={{
            backgroundColor: 'var(--voktra-accent)',
            color: 'var(--voktra-on-accent)',
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Buat Playlist</span>
        </button>
      </DiagonalCard>

      {showCreateForm ? (
        <DiagonalCard className="p-6">
          <form onSubmit={(e) => void handleCreateSubmit(e)} noValidate className="space-y-4">
            <h2 className="text-lg font-black uppercase">Playlist Baru</h2>

            {formError ? (
              <div
                role="alert"
                className="border-2 border-white bg-[#FF1E38] text-[#0A0B0F] px-3 py-2 text-xs font-bold"
              >
                {formError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="new-playlist-title"
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
              >
                Judul Playlist
              </label>
              <input
                id="new-playlist-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Midnight Synth Run"
                className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2 text-sm placeholder:text-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              />
            </div>

            <div>
              <label
                htmlFor="new-playlist-desc"
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
              >
                Deskripsi (Opsional)
              </label>
              <input
                id="new-playlist-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Maksimal 500 karakter"
                className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2 text-sm placeholder:text-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={createPlaylist.isPending}
                className="border-2 border-white px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed"
                style={{
                  backgroundColor: 'var(--voktra-accent)',
                  color: 'var(--voktra-on-accent)',
                }}
              >
                {createPlaylist.isPending ? 'MENYIMPAN...' : 'SIMPAN PLAYLIST'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="border-2 border-white bg-[#0A0B0F] text-white px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </DiagonalCard>
      ) : null}

      <div className="flex gap-2" role="tablist" aria-label="Kategori pustaka">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'likes'}
          onClick={() => setActiveTab('likes')}
          className="border-2 border-white px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer"
          style={{
            backgroundColor:
              activeTab === 'likes' ? 'var(--voktra-accent)' : '#0A0B0F',
            color:
              activeTab === 'likes' ? 'var(--voktra-on-accent)' : '#FFFFFF',
          }}
        >
          Liked Tracks ({likedTracks.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'playlists'}
          onClick={() => setActiveTab('playlists')}
          className="border-2 border-white px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer"
          style={{
            backgroundColor:
              activeTab === 'playlists' ? 'var(--voktra-accent)' : '#0A0B0F',
            color:
              activeTab === 'playlists' ? 'var(--voktra-on-accent)' : '#FFFFFF',
          }}
        >
          My Playlists ({playlists.length})
        </button>
      </div>

      {activeTab === 'likes' ? (
        <section aria-label="Daftar lagu favorit" className="space-y-2">
          {likedQuery.isError ? (
            <StatusBanner
              title="GAGAL MEMUAT FAVORIT"
              message={likedQuery.error.message}
              tone="error"
              actionLabel="COBA LAGI"
              onAction={() => void likedQuery.refetch()}
            />
          ) : null}

          {likedTracks.length === 0 && !likedQuery.isLoading ? (
            <DiagonalCard className="p-6">
              <p className="text-sm text-[#94A3B8]">
                Belum ada lagu favorit. Ketuk ikon hati pada lagu untuk menyimpannya di sini.
              </p>
            </DiagonalCard>
          ) : (
            likedTracks.map((track) => {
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
                    onClick={() => handlePlay(track, likedTracks)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <p className="text-sm font-black uppercase truncate">{track.title}</p>
                    <p
                      className="text-xs truncate"
                      style={{
                        color: isSelected ? 'var(--voktra-on-accent)' : '#94A3B8',
                      }}
                    >
                      {track.artist.name} ({formatDurationMs(track.durationMs)})
                    </p>
                  </button>
                  <LikeButton track={track} likedRepository={libraryRepository} />
                </div>
              );
            })
          )}
        </section>
      ) : (
        <section aria-label="Daftar playlist saya" className="space-y-3">
          {playlistsQuery.isError ? (
            <StatusBanner
              title="GAGAL MEMUAT PLAYLIST"
              message={playlistsQuery.error.message}
              tone="error"
              actionLabel="COBA LAGI"
              onAction={() => void playlistsQuery.refetch()}
            />
          ) : null}

          {deleteError ? (
            <StatusBanner
              title="GAGAL MENGHAPUS PLAYLIST"
              message={deleteError}
              tone="error"
            />
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {playlists.map((playlist) => (
              <DiagonalCard key={playlist.id} className="p-4 flex flex-col justify-between gap-4">
                <Link
                  to="/playlists/$playlistId"
                  params={{ playlistId: playlist.id }}
                  className="block space-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <SkewBadge variant="neutral">{playlist.trackCount} TREK</SkewBadge>
                  <h2 className="text-base font-black uppercase pt-1">
                    {playlist.title}
                  </h2>
                  {playlist.description ? (
                    <p className="text-xs text-[#94A3B8]">{playlist.description}</p>
                  ) : null}
                </Link>

                {confirmDeleteId === playlist.id ? (
                  <div className="self-end flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deletePlaylist.isPending}
                      onClick={() => void handleConfirmDelete(playlist.id)}
                      className="border-2 border-white bg-[#FF1E38] text-[#0A0B0F] px-2.5 py-1.5 text-xs font-black uppercase cursor-pointer disabled:cursor-not-allowed"
                    >
                      {deletePlaylist.isPending ? 'MENGHAPUS...' : 'Konfirmasi Hapus'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="border-2 border-white bg-[#0A0B0F] text-white px-2.5 py-1.5 text-xs font-bold uppercase cursor-pointer"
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
                    className="self-end border-2 border-white bg-[#0A0B0F] text-white px-2.5 py-1.5 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer hover:bg-[#FF1E38] hover:text-[#0A0B0F]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                )}
              </DiagonalCard>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
