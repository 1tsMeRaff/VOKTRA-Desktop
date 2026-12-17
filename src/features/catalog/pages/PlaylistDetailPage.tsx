import { Link, useNavigate, useParams } from '@tanstack/react-router';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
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
import { LikeButton } from '../../library/components/LikeButton';
import {
  useDeletePlaylist,
  useLibraryPlaylistDetail,
  useRemoveTrackFromPlaylist,
  useReorderPlaylistTracks,
  useUpdatePlaylist,
} from '../../library/hooks/useLibrary';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../../shell/store/useShellStore';
import { DetailLoadingSkeleton } from './AlbumDetailPage';

interface PlaylistDetailPageProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly libraryRepository?: ILibraryRepository;
}

export function PlaylistDetailPage({
  shellStore,
  playerStore = usePlayerStore,
  libraryRepository = appContainer.libraryRepository,
}: PlaylistDetailPageProps) {
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { playlistId?: string };
  const playlistId = params.playlistId ?? '';

  const { data, isLoading, isError, error, refetch } = useLibraryPlaylistDetail(
    playlistId,
    libraryRepository,
  );
  const updatePlaylist = useUpdatePlaylist(libraryRepository);
  const deletePlaylist = useDeletePlaylist(libraryRepository);
  const removeTrack = useRemoveTrackFromPlaylist(libraryRepository);
  const reorderTracks = useReorderPlaylistTracks(libraryRepository);

  const selectedTrack = shellStore((state) => state.selectedTrack);
  const selectTrack = shellStore((state) => state.selectTrack);
  const currentTrack = playerStore((state) => state.currentTrack);
  const playTrack = playerStore((state) => state.playTrack);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  if (isLoading) {
    return <DetailLoadingSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <StatusBanner
          title="PLAYLIST TIDAK DITEMUKAN"
          message={error?.message ?? 'Data playlist tidak tersedia.'}
          tone="error"
          actionLabel="COBA LAGI"
          onAction={() => void refetch()}
        />
        <Link
          to="/"
          className="inline-block border-2 border-white bg-[#0A0B0F] text-white px-4 py-2 text-xs font-black uppercase tracking-wider hover:bg-white hover:text-[#0A0B0F]"
        >
          Kembali ke Home
        </Link>
      </div>
    );
  }

  const firstTrack = data.tracks[0] ?? null;

  const moveTrackOrder = (fromIndex: number, toIndex: number): void => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= data.tracks.length ||
      toIndex >= data.tracks.length
    ) {
      return;
    }
    const nextIds = data.tracks.map((t) => t.id);
    const [moved] = nextIds.splice(fromIndex, 1);
    if (!moved) {
      return;
    }
    nextIds.splice(toIndex, 0, moved);
    reorderTracks.mutate({ playlistId: data.id, trackIds: nextIds });
  };

  const handleSaveEdit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setEditError(null);
    try {
      const validTitle = assertValidPlaylistTitle(editTitle);
      const validDesc = assertValidPlaylistDescription(editDesc);
      await updatePlaylist.mutateAsync({
        playlistId: data.id,
        payload: { title: validTitle, description: validDesc },
      });
      setIsEditing(false);
    } catch (err) {
      if (err instanceof DomainValidationError || err instanceof Error) {
        setEditError(err.message);
      } else {
        setEditError('Gagal memperbarui playlist.');
      }
    }
  };

  const handleDeletePlaylist = async (): Promise<void> => {
    setDeleteError(null);
    try {
      await deletePlaylist.mutateAsync(data.id);
      await navigate({ to: '/library' });
    } catch (err) {
      setDeleteError(
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : 'Gagal menghapus playlist.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <DiagonalCard className="p-6 md:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <SkewBadge variant="yellow">PLAYLIST ({data.tracks.length} TREK)</SkewBadge>
          <h1 className="text-3xl font-black italic uppercase">{data.title}</h1>
          {data.description ? (
            <p className="text-sm text-[#94A3B8]">{data.description}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {firstTrack ? (
            <button
              type="button"
              onClick={() => {
                selectTrack(firstTrack);
                void playTrack(firstTrack, data.tracks);
              }}
              className="border-2 border-white px-5 py-3 text-xs font-black uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              style={{
                backgroundColor: 'var(--voktra-accent)',
                color: 'var(--voktra-on-accent)',
              }}
            >
              PILIH TREK PERTAMA
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setEditTitle(data.title);
              setEditDesc(data.description ?? '');
              setEditError(null);
              setIsEditing((prev) => !prev);
            }}
            aria-label="Edit playlist"
            className="border-2 border-white bg-[#0A0B0F] text-white p-3 cursor-pointer hover:bg-white hover:text-[#0A0B0F]"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={deletePlaylist.isPending}
                onClick={() => void handleDeletePlaylist()}
                className="border-2 border-white bg-[#FF1E38] text-[#0A0B0F] px-3 py-2 text-xs font-black uppercase cursor-pointer disabled:cursor-not-allowed"
              >
                {deletePlaylist.isPending ? 'MENGHAPUS...' : 'Konfirmasi Hapus'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="border-2 border-white bg-[#0A0B0F] text-white px-3 py-2 text-xs font-bold uppercase cursor-pointer"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setConfirmDelete(true);
              }}
              aria-label="Hapus playlist"
              className="border-2 border-white bg-[#0A0B0F] text-white p-3 cursor-pointer hover:bg-[#FF1E38] hover:text-[#0A0B0F]"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </DiagonalCard>

      {deleteError ? (
        <StatusBanner
          title="GAGAL MENGHAPUS PLAYLIST"
          message={deleteError}
          tone="error"
        />
      ) : null}

      {isEditing ? (
        <DiagonalCard className="p-6">
          <form onSubmit={(e) => void handleSaveEdit(e)} noValidate className="space-y-3">
            <h2 className="text-sm font-black uppercase">Edit Detail Playlist</h2>
            {editError ? (
              <div
                role="alert"
                className="border-2 border-white bg-[#FF1E38] text-[#0A0B0F] px-3 py-2 text-xs font-bold"
              >
                {editError}
              </div>
            ) : null}
            <input
              type="text"
              aria-label="Judul playlist"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              aria-label="Deskripsi playlist"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full border-2 border-white bg-[#0A0B0F] text-white px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="border-2 border-white px-4 py-2 text-xs font-black uppercase cursor-pointer"
                style={{
                  backgroundColor: 'var(--voktra-accent)',
                  color: 'var(--voktra-on-accent)',
                }}
              >
                Simpan Perubahan
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="border-2 border-white bg-[#0A0B0F] text-white px-4 py-2 text-xs font-bold uppercase cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </DiagonalCard>
      ) : null}

      <section aria-label="Daftar lagu playlist" className="space-y-3">
        <div className="flex items-center justify-between border-b-2 border-white pb-2">
          <h2 className="text-lg font-black uppercase tracking-wider">Tracks</h2>
          <span className="text-xs font-bold text-[#94A3B8]">
            Seret atau gunakan tombol panah untuk ubah urutan
          </span>
        </div>

        {data.tracks.length === 0 ? (
          <DiagonalCard className="p-6">
            <p className="text-sm text-[#94A3B8]">Playlist ini belum memiliki trek.</p>
          </DiagonalCard>
        ) : (
          <ul className="space-y-2" aria-label="Urutan trek playlist">
            {data.tracks.map((track, index) => {
              const isSelected = (currentTrack?.id ?? selectedTrack?.id) === track.id;
              const isDropTarget = dropTargetIndex === index;
              return (
                <li
                  key={track.id}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDropTargetIndex(index);
                  }}
                  onDragLeave={() => setDropTargetIndex(null)}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (dragIndex !== null) {
                      moveTrackOrder(dragIndex, index);
                    }
                    setDragIndex(null);
                    setDropTargetIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDropTargetIndex(null);
                  }}
                  className="border-2 px-3 py-2.5 flex items-center justify-between gap-3"
                  style={{
                    borderColor: isDropTarget ? '#00E5FF' : '#FFFFFF',
                    backgroundColor: isSelected ? 'var(--voktra-accent)' : '#161922',
                    color: isSelected ? 'var(--voktra-on-accent)' : '#FFFFFF',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <GripVertical
                      className="w-4 h-4 shrink-0 cursor-grab"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-black w-6 shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        selectTrack(track);
                        void playTrack(track, data.tracks);
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-sm font-black uppercase truncate">
                        {track.title}
                      </p>
                      <p
                        className="text-xs truncate"
                        style={{
                          color: isSelected ? 'var(--voktra-on-accent)' : '#94A3B8',
                        }}
                      >
                        {track.artist.name} ({formatDurationMs(track.durationMs)})
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveTrackOrder(index, index - 1)}
                      aria-label={`Pindah ${track.title} ke atas`}
                      className="border-2 border-white bg-[#0A0B0F] text-white p-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === data.tracks.length - 1}
                      onClick={() => moveTrackOrder(index, index + 1)}
                      aria-label={`Pindah ${track.title} ke bawah`}
                      className="border-2 border-white bg-[#0A0B0F] text-white p-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <LikeButton track={track} likedRepository={libraryRepository} />
                    <button
                      type="button"
                      onClick={() =>
                        removeTrack.mutate({ playlistId: data.id, trackId: track.id })
                      }
                      aria-label={`Hapus ${track.title} dari playlist`}
                      className="border-2 border-white bg-[#0A0B0F] text-white p-1.5 cursor-pointer hover:bg-[#FF1E38] hover:text-[#0A0B0F]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
