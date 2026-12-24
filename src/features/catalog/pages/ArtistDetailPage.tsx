import { Link, useParams } from '@tanstack/react-router';
import type { StoreApi, UseBoundStore } from 'zustand';
import type { ICatalogDetailRepository } from '../../../core/contracts/catalog.contracts';
import type { ILikedTracksRepository } from '../../../core/contracts/library.contracts';
import { ApiDomainError } from '../../../core/domain/errors';
import {
  ArtworkFrame,
  SectionHeader,
  StatusBanner,
  SurfaceCard,
} from '../../../core/theme/uiPrimitives';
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
    const isNotFound =
      error instanceof ApiDomainError &&
      (error.status === 404 || error.code === 'NOT_FOUND');
    return (
      <div className="space-y-4">
        <StatusBanner
          headingLevel="h1"
          title="Artis Tidak Ditemukan"
          message={error?.message ?? 'Data artis tidak tersedia.'}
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

  return (
    <div className="space-y-8">
      <SurfaceCard className="p-6 md:p-8 flex flex-wrap items-center gap-6">
        <ArtworkFrame
          src={data.imageUrl}
          fallbackSrcs={data.imageFallbackUrls}
          alt={data.name}
          sizeClass="w-24 h-24 md:w-32 md:h-32"
          roundedClass="rounded-full"
          width={128}
          height={128}
          priority
        />
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-[clamp(1.5rem,3vw,2.375rem)] font-bold tracking-[-0.025em] leading-tight text-[#FFFFFF]">
            {data.name}
          </h1>
          {data.bio ? <p className="text-sm text-[#B3B3B3]">{data.bio}</p> : null}
        </div>
      </SurfaceCard>

      <section aria-label="Lagu populer artis" className="space-y-3">
        <SectionHeader
          title="Trek Teratas"
          subtitle={`${data.topTracks.length} trek`}
        />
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
        <SectionHeader title={`Diskografi (${data.albums.length})`} />
        <div className="grid grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.albums.map((album) => (
            <Link
              key={album.id}
              to="/albums/$albumId"
              params={{ albumId: album.id }}
              className="block rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
            >
              <SurfaceCard interactive className="p-4 flex items-center gap-3.5">
                <ArtworkFrame
                  src={album.coverUrl}
                  fallbackSrcs={album.coverFallbackUrls}
                  alt={album.title}
                  sizeClass="w-12 h-12"
                  roundedClass="rounded-[4px]"
                  width={48}
                  height={48}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#FFFFFF] truncate">
                    {album.title}
                  </p>
                  <p className="text-xs text-[#B3B3B3] tabular-nums mt-0.5">
                    {album.releaseYear ?? '-'}
                  </p>
                </div>
              </SurfaceCard>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
