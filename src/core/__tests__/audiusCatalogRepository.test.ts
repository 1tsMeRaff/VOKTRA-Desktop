import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudiusCatalogRepository } from '../catalog/audiusCatalogRepository';
import {
  parseAudiusTracksResponse,
  pickAudiusArtworkMirrors,
  safeParseList,
} from '../catalog/audiusDtoParsers';
import { getAppModeBadge, loadAppEnv } from '../config/env';
import { ApiDomainError, NetworkError } from '../domain/errors';
import { MockLibraryRepository } from '../library/mockLibraryRepository';

function createAudiusTrackDto(overrides: Record<string, unknown> = {}) {
  return {
    id: 'D7KyD',
    title: 'Midnight Signal',
    genre: 'Electronic',
    duration: 215.4,
    play_count: 4200,
    permalink: '/kurogane/midnight-signal',
    release_date: '2026-07-10T00:00:00Z',
    artwork: {
      '150x150': 'https://cdn.audius.test/150.jpg',
      '480x480': 'https://cdn.audius.test/480.jpg',
      '1000x1000': 'https://cdn.audius.test/1000.jpg',
    },
    user: {
      id: 'usr99',
      name: 'Kurogane',
      handle: 'kurogane',
      profile_picture: {
        '480x480': 'https://cdn.audius.test/avatar-480.jpg',
      },
    },
    ...overrides,
  };
}

function createAudiusPlaylistDto(overrides: Record<string, unknown> = {}) {
  return {
    id: 'pls88',
    playlist_name: 'Tokyo Late Night',
    description: 'Curated electronic live streams',
    track_count: 1,
    created_at: '2026-08-01T00:00:00Z',
    artwork: {
      '1000x1000': 'https://cdn.audius.test/pls-1000.jpg',
    },
    user: {
      id: 'usr99',
      name: 'Kurogane',
      handle: 'kurogane',
    },
    tracks: [createAudiusTrackDto()],
    ...overrides,
  };
}

describe('AudiusCatalogRepository & DTO Parsers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps trending tracks, duration * 1000, artwork priority, stream URL, and uses public fetch without credentials', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              createAudiusTrackDto(),
              createAudiusTrackDto({
                id: 'X99Z',
                title: 'Fallback Artwork',
                duration: 60,
                artwork: {
                  '1000x1000': 'https://cdn.audius.test/only-1000.jpg',
                },
              }),
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [createAudiusPlaylistDto()],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const repo = new AudiusCatalogRepository({
      baseUrl: 'https://api.audius.co/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const feed = await repo.getHomeFeed();
    expect(feed.featured?.id).toBe('audius:D7KyD');
    expect(feed.featured?.durationMs).toBe(215_400);
    expect(feed.featured?.coverUrl).toBe('https://cdn.audius.test/480.jpg');
    expect(feed.featured?.audioUrl).toBe('https://api.audius.co/v1/tracks/D7KyD/stream');
    expect(feed.featured?.provider).toBe('audius');
    expect(feed.featured?.attribution?.source).toBe('Audius');
    expect(feed.trendingTracks[1]?.coverUrl).toBe('https://cdn.audius.test/only-1000.jpg');
    expect(feed.playlists[0]?.id).toBe('audius:pls88');

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBeUndefined();
    expect((init.headers as Record<string, string>)?.Authorization).toBeUndefined();

    // Second call hits 5-minute TTL cache without extra fetch
    const cached = await repo.getHomeFeed();
    expect(cached.featured?.id).toBe('audius:D7KyD');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('searches catalog, strips audius: prefix for detail endpoints, and forwards AbortSignal', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [createAudiusTrackDto()] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ data: [createAudiusTrackDto().user] }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [createAudiusPlaylistDto()] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [createAudiusPlaylistDto()] }), { status: 200 }),
      );

    const repo = new AudiusCatalogRepository({
      baseUrl: 'https://api.audius.co/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const empty = await repo.searchCatalog('   ');
    expect(empty.tracks).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();

    const search = await repo.searchCatalog('midnight');
    expect(search.tracks).toHaveLength(1);
    expect(search.artists[0]?.id).toBe('audius:usr99');
    expect(search.playlists[0]?.id).toBe('audius:pls88');

    const playlist = await repo.getPlaylistById('audius:pls88');
    expect(playlist.id).toBe('audius:pls88');
    expect(playlist.tracks).toHaveLength(1);
    expect(String(fetchMock.mock.calls[3]?.[0])).toContain('/playlists/pls88?');

    const controller = new AbortController();
    controller.abort();
    await expect(repo.searchCatalog('abort-me', controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
  });

  it('maps timeout, HTTP 404, and malformed responses to NetworkError / ApiDomainError', async () => {
    const slowFetch = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );

    const timeoutRepo = new AudiusCatalogRepository({
      fetchImpl: slowFetch as unknown as typeof fetch,
      timeoutMs: 15,
    });

    await expect(timeoutRepo.getHomeFeed()).rejects.toMatchObject({
      name: 'NetworkError',
      code: 'TIMEOUT',
    });

    const errorFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('Not found', { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ wrong: [] }), { status: 200 }));

    const errorRepo = new AudiusCatalogRepository({
      fetchImpl: errorFetch as unknown as typeof fetch,
    });

    await expect(errorRepo.getPlaylistById('audius:missing')).rejects.toBeInstanceOf(
      ApiDomainError,
    );
    await expect(errorRepo.getHomeFeed()).rejects.toBeInstanceOf(NetworkError);
  });
});

describe('MockLibraryRepository — Dynamic Audius Track Snapshot', () => {
  it('supports liking and adding audius:<id> tracks to playlists via snapshot registration', async () => {
    const repo = new MockLibraryRepository();
    const audiusTrack = {
      id: 'audius:D7KyD',
      title: 'Midnight Signal',
      genre: 'Electronic',
      durationMs: 215_400,
      audioUrl: 'https://api.audius.co/v1/tracks/D7KyD/stream',
      audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
      coverUrl: 'https://cdn.audius.test/480.jpg',
      playCount: 4200,
      isLiked: false,
      artist: { id: 'audius:usr99', name: 'Kurogane', imageUrl: null },
      album: { id: 'audius:D7KyD', title: 'Electronic', coverUrl: null, releaseYear: 2026 },
      provider: 'audius' as const,
      attribution: { source: 'Audius' },
    };

    repo.registerTrackSnapshot(audiusTrack);
    const likedResult = await repo.toggleLikeTrack(audiusTrack.id, true);
    expect(likedResult.isLiked).toBe(true);

    const likedTracks = await repo.getLikedTracks();
    expect(likedTracks.some((t) => t.id === 'audius:D7KyD' && t.title === 'Midnight Signal')).toBe(
      true,
    );

    const created = await repo.createPlaylist({ title: 'Audius Favorites' });
    const detail = await repo.addTrackToPlaylist(created.id, audiusTrack.id);
    expect(detail.tracks.some((t) => t.id === 'audius:D7KyD')).toBe(true);
  });

  it('starts empty when seedDemoData is false (no cdn.voktra.demo tracks)', async () => {
    const emptyRepo = new MockLibraryRepository({ seedDemoData: false });
    expect(await emptyRepo.getLikedTracks()).toHaveLength(0);
    expect(await emptyRepo.getUserPlaylists()).toHaveLength(0);
  });
});

describe('Remediation Regressions — Album Fallback, Tolerant List Parsing, Mirrors & Mode Badge', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('falls back from /playlists/:id 404 to /tracks/:id single-track AlbumDetail', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('Not found', { status: 404 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: createAudiusTrackDto({ id: 'TRK99', title: 'Solo Cut' }) }), {
          status: 200,
        }),
      );

    const repo = new AudiusCatalogRepository({
      baseUrl: 'https://api.audius.co/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const album = await repo.getAlbumById('audius:TRK99');
    expect(album.tracks).toHaveLength(1);
    expect(album.tracks[0]?.title).toBe('Solo Cut');
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/playlists/TRK99?');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/tracks/TRK99?');
  });

  it('prefers is_album === true entries for HomeFeed newReleases and Search albums', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [createAudiusTrackDto()] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              createAudiusPlaylistDto({ id: 'pl1', playlist_name: 'Regular Playlist', is_album: false }),
              createAudiusPlaylistDto({ id: 'alb1', playlist_name: 'True Album', is_album: true }),
            ],
          }),
          { status: 200 },
        ),
      );

    const repo = new AudiusCatalogRepository({
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    const feed = await repo.getHomeFeed();
    expect(feed.newReleases).toHaveLength(1);
    expect(feed.newReleases[0]?.id).toBe('audius:alb1');
    expect(feed.newReleases[0]?.title).toBe('True Album');
  });

  it('skips malformed items in safeParseList and list parsers without throwing', () => {
    const parsed = safeParseList([1, 'bad', 2], (item) => {
      if (typeof item !== 'number') {
        throw new NetworkError('MALFORMED_RESPONSE', 'not a number');
      }
      return item * 10;
    });
    expect(parsed).toEqual([10, 20]);

    const tracks = parseAudiusTracksResponse(
      { data: [createAudiusTrackDto({ id: 'good1' }), { broken: true }, createAudiusTrackDto({ id: 'good2' })] },
      'https://api.audius.co/v1',
    );
    expect(tracks.map((t) => t.id)).toEqual(['audius:good1', 'audius:good2']);

    expect(() =>
      parseAudiusTracksResponse({ data: 'not-an-array' }, 'https://api.audius.co/v1'),
    ).toThrow(NetworkError);
  });

  it('derives HTTPS mirror fallback artwork URLs from artwork.mirrors', () => {
    const mirrors = pickAudiusArtworkMirrors(
      {
        '480x480': 'https://node-a.audius.test/content/cid123/480x480.jpg',
        '1000x1000': 'https://node-a.audius.test/content/cid123/1000x1000.jpg',
        mirrors: ['https://node-b.audius.test', 'http://insecure.test'],
      },
      'https://node-a.audius.test/content/cid123/480x480.jpg',
    );
    expect(mirrors).toContain('https://node-b.audius.test/content/cid123/480x480.jpg');
    expect(mirrors).toContain('https://node-a.audius.test/content/cid123/1000x1000.jpg');
    expect(mirrors.some((url) => url.startsWith('http://'))).toBe(false);
  });

  it('maps AppModeBadge cleanly for audius, remote, and mock modes', () => {
    expect(getAppModeBadge(loadAppEnv({ VITE_CATALOG_MODE: 'audius', VITE_USE_MOCK_API: 'true' })).label).toBe('Audius Live');
    expect(getAppModeBadge(loadAppEnv({ VITE_CATALOG_MODE: 'remote', VITE_USE_MOCK_API: 'false', VITE_API_BASE_URL: 'https://api.voktra.app' })).label).toBe('Connected API');
    expect(getAppModeBadge(loadAppEnv({ VITE_CATALOG_MODE: 'mock', VITE_USE_MOCK_API: 'true' })).label).toBe('Mock Mode');
  });

  it('supports browseTracks with genre, time, underground, limit, and offset', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: Array.from({ length: 24 }, (_, idx) =>
              createAudiusTrackDto({ id: `t-${idx}` }),
            ),
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ data: [createAudiusTrackDto({ id: 'ug-1' })] }),
          { status: 200 },
        ),
      );

    const repo = new AudiusCatalogRepository({
      baseUrl: 'https://api.audius.co/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const page = await repo.browseTracks({
      genre: 'indie',
      time: 'month',
      limit: 24,
      offset: 24,
    });
    expect(page.items).toHaveLength(24);
    expect(page.hasMore).toBe(true);
    expect(page.nextOffset).toBe(48);

    const trendingUrl = String(fetchMock.mock.calls[0]?.[0]);
    expect(trendingUrl).toContain('/tracks/trending?');
    expect(trendingUrl).toContain('genre=Alternative');
    expect(trendingUrl).toContain('time=month');
    expect(trendingUrl).toContain('limit=24');
    expect(trendingUrl).toContain('offset=24');

    const underground = await repo.browseTracks({
      underground: true,
      limit: 12,
      offset: 0,
    });
    expect(underground.items).toHaveLength(1);
    expect(underground.hasMore).toBe(false);
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain(
      '/tracks/trending/underground?',
    );
  });

  it('filters out stream-gated or non-streamable Audius tracks from lists', () => {
    const tracks = parseAudiusTracksResponse(
      {
        data: [
          createAudiusTrackDto({
            id: 'gated-1',
            is_stream_gated: true,
            access: { stream: false, download: false },
          }),
          createAudiusTrackDto({
            id: 'unstreamable-1',
            is_streamable: false,
          }),
          createAudiusTrackDto({
            id: 'playable-1',
            is_streamable: true,
            is_stream_gated: false,
            access: { stream: true, download: true },
          }),
        ],
      },
      'https://api.audius.co/v1',
    );
    expect(tracks.map((t) => t.id)).toEqual(['audius:playable-1']);
  });

  it('uses limit=24 for getHomeFeed, offset/limit for searchCatalog, and limit=30 for artist tracks', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [createAudiusTrackDto()] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [createAudiusTrackDto()] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: createAudiusTrackDto().user }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [createAudiusTrackDto()] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }));

    const repo = new AudiusCatalogRepository({
      baseUrl: 'https://api.audius.co/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    await repo.getHomeFeed();
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/tracks/trending?limit=24');

    await repo.searchCatalog('pulse', undefined, { limit: 24, offset: 24 });
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain('limit=24&offset=24');

    await repo.getArtistById('audius:usr99');
    expect(String(fetchMock.mock.calls[6]?.[0])).toContain('/users/usr99/tracks?limit=30');
  });

  it('preserves searchCatalog tracksHasMore and tracksNextOffset when stream-gated tracks are filtered', async () => {
    const rawBatch = [
      createAudiusTrackDto({ id: 'gated-0', is_stream_gated: true, access: { stream: false } }),
      ...Array.from({ length: 23 }, (_, idx) =>
        createAudiusTrackDto({ id: `ok-${idx}` }),
      ),
    ];
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: rawBatch }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }));

    const repo = new AudiusCatalogRepository({
      baseUrl: 'https://api.audius.co/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const res = await repo.searchCatalog('pulse', undefined, { limit: 24, offset: 0 });
    expect(res.tracks).toHaveLength(23);
    expect(res.tracksHasMore).toBe(true);
    expect(res.tracksNextOffset).toBe(24);
  });
});
