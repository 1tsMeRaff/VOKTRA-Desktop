import { Link, useParams } from '@tanstack/react-router';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ICatalogDetailRepository } from '../../../core/contracts/catalog.contracts';
import {
  DiagonalCard,
  SkewBadge,
  StatusBanner,
} from '../../../core/theme/personaPrimitives';
import {
  usePlayerStore,
  type PlayerState,
} from '../../player/store/usePlayerStore';
import type { ShellState } from '../../shell/store/useShellStore';
import { usePlaylistDetail } from '../hooks/useCatalogDetail';
import { DetailLoadingSkeleton, DetailTrackList } from './AlbumDetailPage';

interface PlaylistDetailPageProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly detailRepository?: ICatalogDetailRepository;
}

export function PlaylistDetailPage({
  shellStore,
  playerStore = usePlayerStore,
  detailRepository,
}: PlaylistDetailPageProps) {
  const params = useParams({ strict: false }) as { playlistId?: string };
  const playlistId = params.playlistId ?? '';
  const { data, isLoading, isError, error, refetch } = usePlaylistDetail(
    playlistId,
    detailRepository,
  );
  const selectedTrack = shellStore((state) => state.selectedTrack);
  const selectTrack = shellStore((state) => state.selectTrack);
  const currentTrack = playerStore((state) => state.currentTrack);
  const playTrack = playerStore((state) => state.playTrack);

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
      </DiagonalCard>

      <section aria-label="Daftar lagu playlist" className="space-y-3">
        <h2 className="text-lg font-black uppercase tracking-wider border-b-2 border-white pb-2">
          Tracks
        </h2>
        <DetailTrackList
          tracks={data.tracks}
          selectedTrackId={currentTrack?.id ?? selectedTrack?.id}
          onSelectTrack={(track) => {
            selectTrack(track);
            void playTrack(track, data.tracks);
          }}
        />
      </section>
    </div>
  );
}
