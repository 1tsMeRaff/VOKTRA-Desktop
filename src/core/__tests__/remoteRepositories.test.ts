import { afterEach, describe, expect, it, vi } from 'vitest';
import { RemoteCatalogRepository } from '../catalog/remoteCatalogRepository';
import { NetworkError } from '../domain/errors';
import { RemoteLibraryRepository } from '../library/remoteLibraryRepository';
import type { HttpClient } from '../network/httpClient';

function createSampleTrackDto(id = 'trk-001') {
  return {
    id,
    title: 'Neon Velvet Overdrive',
    genre: 'Synthwave',
    duration_ms: 214_000,
    audio_url: 'https://cdn.voktra.test/trk-001.mp3',
    audio_url_expires_at: '2026-12-31T23:59:59.000Z',
    cover_url: null,
    play_count: 1024,
    is_liked: true,
    artist: {
      id: 'art-001',
      name: 'Kurogane',
      image_url: null,
    },
    album: {
      id: 'alb-001',
      title: 'Shibuya Frequency',
      cover_url: null,
      release_year: 2026,
    },
  };
}

function createSamplePlaylistDto(id = 'pls-001') {
  return {
    id,
    title: 'Midnight Metro Run',
    description: 'Night drive',
    cover_url: null,
    track_count: 1,
    created_at: '2026-12-01T00:00:00.000Z',
  };
}

function createStubHttpClient(overrides?: Partial<HttpClient>): HttpClient {
  return {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  } as unknown as HttpClient;
}

describe('RemoteCatalogRepository & RemoteLibraryRepository DTO Guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps valid HomeFeed and SearchResults payloads cleanly', async () => {
    const httpClient = createStubHttpClient({
      get: vi
        .fn()
        .mockResolvedValueOnce({
          featured: createSampleTrackDto(),
          trending_tracks: [createSampleTrackDto()],
          new_releases: [createSampleTrackDto().album],
          recent_signals: [createSampleTrackDto()],
          playlists: [createSamplePlaylistDto()],
        })
        .mockResolvedValueOnce({
          query: 'neon',
          tracks: [createSampleTrackDto()],
          albums: [createSampleTrackDto().album],
          artists: [createSampleTrackDto().artist],
          playlists: [createSamplePlaylistDto()],
        }),
    });

    const repo = new RemoteCatalogRepository(httpClient);
    const feed = await repo.getHomeFeed();
    expect(feed.featured?.id).toBe('trk-001');
    expect(feed.trendingTracks).toHaveLength(1);
    expect(feed.playlists[0]?.title).toBe('Midnight Metro Run');

    const search = await repo.searchCatalog('neon');
    expect(search.query).toBe('neon');
    expect(search.artists[0]?.name).toBe('Kurogane');
  });

  it('throws NetworkError MALFORMED_RESPONSE when catalog payload is null or invalid', async () => {
    const httpClient = createStubHttpClient({
      get: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          featured: null,
          trending_tracks: [{ id: 'bad' }],
          new_releases: [],
          recent_signals: [],
          playlists: [],
        }),
    });

    const repo = new RemoteCatalogRepository(httpClient);

    await expect(repo.getHomeFeed()).rejects.toMatchObject({
      name: 'NetworkError',
      code: 'MALFORMED_RESPONSE',
    });

    await expect(repo.getHomeFeed()).rejects.toBeInstanceOf(NetworkError);
  });

  it('maps valid RemoteLibraryRepository payloads and rejects malformed responses', async () => {
    const httpClient = createStubHttpClient({
      get: vi
        .fn()
        .mockResolvedValueOnce([createSampleTrackDto()])
        .mockResolvedValueOnce({ not: 'an-array' }),
      post: vi.fn().mockResolvedValueOnce(createSamplePlaylistDto('pls-new')),
      patch: vi.fn().mockResolvedValueOnce({
        ...createSamplePlaylistDto('pls-new'),
        tracks: [createSampleTrackDto()],
      }),
    });

    const repo = new RemoteLibraryRepository(httpClient);

    const liked = await repo.getLikedTracks();
    expect(liked).toHaveLength(1);
    expect(liked[0]?.artist.name).toBe('Kurogane');

    await expect(repo.getUserPlaylists()).rejects.toMatchObject({
      name: 'NetworkError',
      code: 'MALFORMED_RESPONSE',
    });

    const created = await repo.createPlaylist({
      title: 'Night Drive',
      description: 'Synth',
    });
    expect(created.id).toBe('pls-new');

    const reordered = await repo.reorderPlaylistTracks('pls-new', ['trk-001']);
    expect(reordered.tracks).toHaveLength(1);
  });

  it('sends track_snapshot when liking or adding a cached Audius track', async () => {
    const postSpy = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce({
        ...createSamplePlaylistDto('pls-1'),
        tracks: [createSampleTrackDto('audius:trk-9')],
      });
    const httpClient = createStubHttpClient({ post: postSpy });
    const repo = new RemoteLibraryRepository(httpClient);

    repo.registerTrackSnapshot({
      id: 'audius:trk-9',
      title: 'Live Signal',
      genre: 'Electronic',
      durationMs: 180000,
      audioUrl: 'https://creator.audius.co/tracks/9/stream',
      audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
      coverUrl: 'https://creator.audius.co/cover-9.jpg',
      playCount: 10,
      isLiked: false,
      artist: { id: 'audius:a9', name: 'Artist 9', imageUrl: null },
      album: {
        id: 'audius:al9',
        title: 'Album 9',
        coverUrl: 'https://creator.audius.co/cover-9.jpg',
        releaseYear: 2026,
      },
    });

    await repo.toggleLikeTrack('audius:trk-9', true);
    expect(postSpy).toHaveBeenNthCalledWith(
      1,
      '/tracks/audius%3Atrk-9/like',
      expect.objectContaining({
        track_snapshot: expect.objectContaining({
          id: 'audius:trk-9',
          title: 'Live Signal',
          audio_url: 'https://creator.audius.co/tracks/9/stream',
        }),
      }),
    );

    await repo.addTrackToPlaylist('pls-1', 'audius:trk-9');
    expect(postSpy).toHaveBeenNthCalledWith(
      2,
      '/playlists/pls-1/tracks',
      expect.objectContaining({
        track_id: 'audius:trk-9',
        track_snapshot: expect.objectContaining({ id: 'audius:trk-9' }),
      }),
    );
  });
});
