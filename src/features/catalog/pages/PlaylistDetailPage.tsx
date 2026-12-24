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
import {
  getExternalProviderName,
  isExternalCatalogId,
} from '../../../core/catalog/catalogProviders';
import type { ICatalogDetailRepository } from '../../../core/contracts/catalog.contracts';
import type { ILibraryRepository } from '../../../core/contracts/library.contracts';
import { appContainer } from '../../../core/di/container';
import { ApiDomainError, DomainValidationError } from '../../../core/domain/errors';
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
  const isExternalPlaylist = isExternalCatalogId(playlistId);
  const externalProviderName = getExternalProviderName(playlistId) ?? 'Eksternal';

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
    const isNotFound =
      error instanceof ApiDomainError &&
      (error.status === 404 || error.code === 'NOT_FOUND');
    return (
      <div className="space-y-4">
        <StatusBanner
          headingLevel="h1"
          title="Playlist Tidak Ditemukan"
          message={error?.message ?? 'Data playlist tidak tersedia.'}
          tone="error"
          actionLabel={isNotFound ? undefined : 'Coba Lagi'}
          onAction={isNotFound ? undefined : () => void refetch()}
        />
        <Link
          to="/"
          className="inline-flex items-center min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-2 text-xs font-semibold hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
        >
          Kembali ke Beranda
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
    <div className="space-y-8">
      <SurfaceCard className="p-5 min-[600px]:p-6 md:p-8 flex flex-col min-[600px]:flex-row min-[600px]:items-center justify-between gap-5 min-[600px]:gap-6">
        <div className="flex flex-col min-[600px]:flex-row min-[600px]:items-center gap-4 min-[600px]:gap-6 flex-1 min-w-0">
          <ArtworkFrame
            src={data.coverUrl}
            fallbackSrcs={data.coverFallbackUrls}
            alt={data.title}
            sizeClass="w-28 h-28 md:w-36 md:h-36"
            roundedClass="rounded-[8px]"
            width={144}
            height={144}
            priority
          />
          <div className="space-y-2">
            <StatusPill variant={isExternalPlaylist ? 'accent' : 'neutral'}>
              {isExternalPlaylist ? `${externalProviderName} Playlist` : 'Playlist'} · {data.tracks.length} Trek
            </StatusPill>
            <h1 className="text-[clamp(1.5rem,3vw,2.375rem)] font-bold tracking-[-0.025em] leading-tight text-[#FFFFFF]">
              {data.title}
            </h1>
            {data.description ? (
              <p className="text-sm text-[#B3B3B3]">{data.description}</p>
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
              className="inline-flex items-center gap-2 min-h-11 rounded-full px-6 py-2.5 text-xs font-bold cursor-pointer transition-transform voktra-motion-fast hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
                className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#B3B3B3] cursor-pointer transition-colors voktra-motion-fast hover:text-[#FFFFFF] hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
              </button>

              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deletePlaylist.isPending}
                    onClick={() => void handleDeletePlaylist()}
                    className="inline-flex items-center min-h-11 rounded-full bg-[#FB7185] text-[#000000] px-4 py-2 text-xs font-bold cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                  >
                    {deletePlaylist.isPending ? 'Menghapus...' : 'Konfirmasi Hapus'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="inline-flex items-center min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-4 py-2 text-xs font-semibold cursor-pointer hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
                  className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#B3B3B3] cursor-pointer transition-colors voktra-motion-fast hover:text-[#FB7185] hover:border-[#FB7185] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
            <h2 className="text-sm font-semibold text-[#FFFFFF]">Edit Detail Playlist</h2>
            {editError ? (
              <div
                role="alert"
                className="rounded-[8px] border border-[#FB7185] bg-[#FB7185]/15 text-[#FFFFFF] px-3.5 py-2 text-xs font-medium"
              >
                {editError}
              </div>
            ) : null}
            <div>
              <label
                htmlFor="edit-playlist-title"
                className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
              >
                Judul Playlist
              </label>
              <input
                id="edit-playlist-title"
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Judul playlist"
                className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] placeholder:text-[#B3B3B3] px-3.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              />
            </div>
            <div>
              <label
                htmlFor="edit-playlist-desc"
                className="block text-xs font-semibold text-[#B3B3B3] mb-1.5"
              >
                Deskripsi Playlist (Opsional)
              </label>
              <input
                id="edit-playlist-desc"
                type="text"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Deskripsi playlist (opsional)"
                className="w-full min-h-11 rounded-[8px] border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] placeholder:text-[#B3B3B3] px-3.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex items-center min-h-11 rounded-full px-5 py-2 text-xs font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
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
                className="inline-flex items-center min-h-11 rounded-full border border-[#7C7C7C] bg-[#121212] text-[#FFFFFF] px-5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#181818] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
              >
                Batal
              </button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      <section aria-label="Daftar lagu playlist" className="space-y-3">
        <SectionHeader
          title="Daftar Trek"
          subtitle={
            isExternalPlaylist
              ? `Playlist publik ${externalProviderName} (read-only)`
              : data.tracks.length > 1
                ? 'Seret atau gunakan tombol panah untuk ubah urutan'
                : undefined
          }
        />

        {data.tracks.length === 0 ? (
          <SurfaceCard className="p-6">
            <p className="text-sm text-[#B3B3B3]">Playlist ini belum memiliki trek.</p>
          </SurfaceCard>
        ) : (
          <ul
            className="divide-y divide-[#292929] border-t border-b border-[#292929]"
            aria-label="Urutan trek playlist"
          >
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
                  className={`px-3 py-2 flex flex-wrap min-[600px]:flex-nowrap items-center justify-between gap-3 transition-colors voktra-motion-fast ${
                    isSelected
                      ? 'bg-[#181818]'
                      : 'hover:bg-[#181818]/70'
                  }`}
                  style={
                    isDropTarget
                      ? { boxShadow: 'inset 0 0 0 1px var(--voktra-accent-on-dark)' }
                      : undefined
                  }
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {!isExternalPlaylist ? (
                      <GripVertical
                        className="w-4 h-4 shrink-0 cursor-grab text-[#B3B3B3]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span
                      className="text-xs font-semibold tabular-nums w-5 shrink-0 text-right"
                      style={{
                        color: isSelected ? 'var(--voktra-accent-on-dark)' : '#B3B3B3',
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
                      className="flex-1 min-w-0 min-h-11 rounded-[4px] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                    >
                      <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                        {track.title}
                      </p>
                      <p className="text-xs font-normal text-[#B3B3B3] truncate tabular-nums">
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
                          className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-full border border-[#7C7C7C] bg-[#000000] text-[#B3B3B3] cursor-pointer hover:text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                        >
                          <ArrowUp className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={index === data.tracks.length - 1}
                          onClick={() => moveTrackOrder(index, index + 1)}
                          aria-label={`Pindah ${track.title} ke bawah`}
                          className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-full border border-[#7C7C7C] bg-[#000000] text-[#B3B3B3] cursor-pointer hover:text-[#FFFFFF] hover:bg-[#181818] disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                        >
                          <ArrowDown className="w-4 h-4" aria-hidden="true" />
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
                        className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-full border border-[#7C7C7C] bg-[#000000] text-[#B3B3B3] cursor-pointer transition-colors voktra-motion-fast hover:text-[#FB7185] hover:border-[#FB7185] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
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
