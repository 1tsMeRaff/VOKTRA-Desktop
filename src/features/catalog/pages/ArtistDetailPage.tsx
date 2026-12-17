import { Link, useParams } from '@tanstack/react-router';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ICatalogDetailRepository } from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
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
import { useArtistDetail } from '../hooks/useCatalogDetail';
import { DetailLoadingSkeleton, DetailTrackList } from './AlbumDetailPage';

interface ArtistDetailPageProps {
  readonly shellStore: UseBoundStore<StoreApi<ShellState>>;
  readonly playerStore?: UseBoundStore<StoreApi<PlayerState>>;
  readonly detailRepository?: ICatalogDetailRepository;
  readonly likedRepository?: ILikedTracksRepository;
}

export function ArtistDetailPage({
  shellStore,
  playerStore = usePlayerStore,
  detailRepository,
  likedRepository,
}: ArtistDetailPageProps) {
  const params = useParams({ strict: false }) as { artistId?: string };
  const artistId = params.artistId ?? '';
  const { data, isLoading, isError, error, refetch } = useArtistDetail(
    artistId,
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
          title="ARTIS TIDAK DITEMUKAN"
          message={error?.message ?? 'Data artis tidak tersedia.'}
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

  return (
    <div className="space-y-6">
      <DiagonalCard className="p-6 md:p-8 space-y-3">
        <SkewBadge variant="accent">ARTIST PROFILE</SkewBadge>
        <h1 className="text-3xl font-black italic uppercase">{data.name}</h1>
        {data.bio ? <p className="text-sm text-[#94A3B8] max-w-2xl">{data.bio}</p> : null}
      </DiagonalCard>

      <section aria-label="Lagu populer artis" className="space-y-3">
        <h2 className="text-lg font-black uppercase tracking-wider border-b-2 border-white pb-2">
          Top Tracks
        </h2>
        <DetailTrackList
          tracks={data.topTracks}
          selectedTrackId={currentTrack?.id ?? selectedTrack?.id}
          likedRepository={likedRepository}
          onSelectTrack={(track) => {
            selectTrack(track);
            void playTrack(track, data.topTracks);
          }}
        />
      </section>

      <section aria-label="Diskografi album" className="space-y-3">
        <h2 className="text-lg font-black uppercase tracking-wider border-b-2 border-white pb-2">
          Discography ({data.albums.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.albums.map((album) => (
            <Link
              key={album.id}
              to="/albums/$albumId"
              params={{ albumId: album.id }}
              className="border-2 border-white bg-[#161922] p-4 block hover:bg-white hover:text-[#0A0B0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <SkewBadge variant="neutral">{album.releaseYear ?? '-'}</SkewBadge>
              <p className="mt-2 text-base font-black uppercase">{album.title}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
