import { Link, useNavigate, useParams } from '@tanstack/react-router';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ICatalogDetailRepository } from '../../../core/contracts/catalog.contracts';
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
  SectionHeader,
  StatusBanner,
  StatusPill,
  SurfaceCard,
} from '../../../core/theme/uiPrimitives';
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
import { usePlaylistDetail } from '../hooks/useCatalogDetail';
import { DetailLoadingSkeleton } from './AlbumDetailPage';

interface PlaylistDetailPageProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly catalogDetailRepository?: ICatalogDetailRepository;
  readonly libraryRepository?: ILibraryRepository;
}

export function PlaylistDetailPage({
  shellStore,
  playerStore = usePlayerStore,
  catalogDetailRepository = appContainer.catalogDetailRepository,
  libraryRepository = appContainer.libraryRepository,
}: PlaylistDetailPageProps) {
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { playlistId?: string };
  const playlistId = params.playlistId ?? '';
  const isExternalPlaylist = playlistId.startsWith('audius:');

  const localQuery = useLibraryPlaylistDetail(
    isExternalPlaylist ? '' : playlistId,
    libraryRepository,
  );
  const externalQuery = usePlaylistDetail(
    isExternalPlaylist ? playlistId : '',
    catalogDetailRepository,
  );
  const { data, isLoading, isError, error, refetch } = isExternalPlaylist
    ? externalQuery
    : localQuery;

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
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  if (isLoading) {
    return <DetailLoadingSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <StatusBanner
          title="Playlist Tidak Ditemukan"
          message={error?.message ?? 'Data playlist tidak tersedia.'}
          tone="error"
          actionLabel="Coba Lagi"
          onAction={() => void refetch()}
        />
        <Link
          to="/"
          className="inline-block rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-4 py-2 text-xs font-medium hover:bg-white/[0.08]"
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
      <SurfaceCard className="p-6 md:p-8 flex flex-wrap items-center justify-between gap-6 rounded-[16px]">
        <div className="flex flex-wrap items-center gap-6 max-w-2xl">
          <ArtworkFrame
            src={data.coverUrl}
            fallbackSrcs={data.coverFallbackUrls}
            alt={data.title}
            sizeClass="w-28 h-28 md:w-36 md:h-36"
            roundedClass="rounded-[12px]"
            className="shadow-xl"
          />
          <div className="space-y-2">
            <StatusPill variant={isExternalPlaylist ? 'accent' : 'amber'}>
              {isExternalPlaylist ? 'Audius Playlist' : 'Playlist'} · {data.tracks.length} Trek
            </StatusPill>
            <h1 className="text-2xl md:text-4xl font-semibold tracking-[-0.025em] text-[#F4F4F5]">
              {data.title}
            </h1>
            {data.description ? (
              <p className="text-sm text-[#A1A1AA]">{data.description}</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {firstTrack ? (
            <button
              type="button"
              onClick={() => {
                selectTrack(firstTrack);
                void playTrack(firstTrack, data.tracks);
              }}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F4F5]"
              style={{
                backgroundColor: 'var(--voktra-accent)',
                color: 'var(--voktra-on-accent)',
              }}
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Putar Playlist</span>
            </button>
          ) : null}

          {!isExternalPlaylist ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditTitle(data.title);
                  setEditDesc(data.description ?? '');
                  setEditError(null);
                  setIsEditing((prev) => !prev);
                }}
                aria-label="Edit playlist"
                className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#A1A1AA] p-2.5 cursor-pointer transition-colors hover:text-[#F4F4F5] hover:border-white/[0.2]"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
              </button>

              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deletePlaylist.isPending}
                    onClick={() => void handleDeletePlaylist()}
                    className="rounded-full bg-[#FB7185] text-[#09090B] px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                  >
                    {deletePlaylist.isPending ? 'Menghapus...' : 'Konfirmasi Hapus'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2 text-xs font-medium cursor-pointer"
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
                  className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#A1A1AA] p-2.5 cursor-pointer transition-colors hover:text-[#FB7185] hover:border-[#FB7185]/30"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </>
          ) : null}
        </div>
      </SurfaceCard>

      {removeError ? (
        <StatusBanner
          title="Gagal Menghapus Trek"
          message={removeError}
          tone="error"
          actionLabel="Tutup"
          onAction={() => setRemoveError(null)}
        />
      ) : null}

      {deleteError ? (
        <StatusBanner
          title="Gagal Menghapus Playlist"
          message={deleteError}
          tone="error"
        />
      ) : null}

      {!isExternalPlaylist && isEditing ? (
        <SurfaceCard className="p-6">
          <form onSubmit={(e) => void handleSaveEdit(e)} noValidate className="space-y-3">
            <h2 className="text-sm font-semibold text-[#F4F4F5]">Edit Detail Playlist</h2>
            {editError ? (
              <div
                role="alert"
                className="rounded-[8px] border border-[#FB7185]/40 bg-[#FB7185]/15 text-[#F4F4F5] px-3.5 py-2 text-xs font-medium"
              >
                {editError}
              </div>
            ) : null}
            <input
              type="text"
              aria-label="Judul playlist"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-[8px] border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2 text-sm focus:border-white/[0.25] focus:outline-none"
            />
            <input
              type="text"
              aria-label="Deskripsi playlist"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full rounded-[8px] border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-3.5 py-2 text-sm focus:border-white/[0.25] focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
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
                className="rounded-full border border-white/[0.1] bg-[#18181D] text-[#F4F4F5] px-4 py-2 text-xs font-medium cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <section aria-label="Daftar lagu playlist" className="space-y-3">
        <SectionHeader
          title="Tracks"
          subtitle={
            isExternalPlaylist
              ? 'Playlist publik Audius (read-only)'
              : 'Seret atau gunakan tombol panah untuk ubah urutan'
          }
        />

        {data.tracks.length === 0 ? (
          <SurfaceCard className="p-6">
            <p className="text-sm text-[#A1A1AA]">Playlist ini belum memiliki trek.</p>
          </SurfaceCard>
        ) : (
          <ul className="space-y-1" aria-label="Urutan trek playlist">
            {data.tracks.map((track, index) => {
              const isSelected = (currentTrack?.id ?? selectedTrack?.id) === track.id;
              const isDropTarget = !isExternalPlaylist && dropTargetIndex === index;
              return (
                <li
                  key={track.id}
                  draggable={!isExternalPlaylist}
                  onDragStart={() => {
                    if (!isExternalPlaylist) {
                      setDragIndex(index);
                    }
                  }}
                  onDragOver={(event) => {
                    if (isExternalPlaylist) {
                      return;
                    }
                    event.preventDefault();
                    setDropTargetIndex(index);
                  }}
                  onDragLeave={() => {
                    if (!isExternalPlaylist) {
                      setDropTargetIndex(null);
                    }
                  }}
                  onDrop={(event) => {
                    if (isExternalPlaylist) {
                      return;
                    }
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
                  className={`rounded-[8px] border px-3 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-white/[0.16] bg-white/[0.08]'
                      : 'border-transparent hover:bg-white/[0.04]'
                  }`}
                  style={
                    isDropTarget
                      ? { borderColor: 'var(--voktra-accent)' }
                      : undefined
                  }
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {!isExternalPlaylist ? (
                      <GripVertical
                        className="w-4 h-4 shrink-0 cursor-grab text-[#A1A1AA]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span
                      className="text-xs font-medium tabular-nums w-5 shrink-0 text-right"
                      style={{
                        color: isSelected ? 'var(--voktra-accent)' : '#A1A1AA',
                      }}
                    >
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
                      <p className="text-sm font-medium text-[#F4F4F5] truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#A1A1AA] truncate tabular-nums">
                        {track.artist.name} · {formatDurationMs(track.durationMs)}
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isExternalPlaylist ? (
                      <>
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveTrackOrder(index, index - 1)}
                          aria-label={`Pindah ${track.title} ke atas`}
                          className="rounded-md border border-white/[0.08] bg-[#18181D] text-[#A1A1AA] p-1.5 cursor-pointer hover:text-[#F4F4F5] disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={index === data.tracks.length - 1}
                          onClick={() => moveTrackOrder(index, index + 1)}
                          aria-label={`Pindah ${track.title} ke bawah`}
                          className="rounded-md border border-white/[0.08] bg-[#18181D] text-[#A1A1AA] p-1.5 cursor-pointer hover:text-[#F4F4F5] disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </>
                    ) : null}
                    <LikeButton track={track} likedRepository={libraryRepository} />
                    {!isExternalPlaylist ? (
                      <button
                        type="button"
                        onClick={() => {
                          setRemoveError(null);
                          removeTrack.mutate(
                            { playlistId: data.id, trackId: track.id },
                            {
                              onError: (err) => {
                                setRemoveError(
                                  err.message.trim().length > 0
                                    ? err.message
                                    : 'Gagal menghapus trek dari playlist.',
                                );
                              },
                            },
                          );
                        }}
                        aria-label={`Hapus ${track.title} dari playlist`}
                        className="rounded-md border border-white/[0.08] bg-[#18181D] text-[#A1A1AA] p-1.5 cursor-pointer transition-colors hover:text-[#FB7185] hover:border-[#FB7185]/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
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
