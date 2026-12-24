import { afterEach, describe, expect, it, vi } from 'vitest';
import { JamendoCatalogRepository } from '../catalog/jamendoCatalogRepository';
import {
  parseJamendoTrack,
  parseJamendoTracksResponse,
} from '../catalog/jamendoDtoParsers';
import { ApiDomainError, NetworkError } from '../domain/errors';
import { MockLibraryRepository } from '../library/mockLibraryRepository';

function createJamendoTrackDto(overrides: Record<string, unknown> = {}) {
  return {
    id: '123456',
    name: 'Cobalt Drift',
    duration: 204,
    artist_id: '789',
    artist_name: 'Nadia Synth',
    album_id: '456',
    album_name: 'Midnight Drive',
    album_image: 'https://usercontent.jamendo.test/album-500.jpg',
    image: 'https://usercontent.jamendo.test/track-500.jpg',
    audio: 'https://prod-1.storage.jamendo.test/?trackid=123456&format=mp32',
    shareurl: 'https://www.jamendo.com/track/123456/cobalt-drift',
    releasedate: '2026-06-15',
    musicinfo: {
      tags: {
        genres: ['electronic', 'ambient'],
      },
    },
    stats: {
      rate_listened_total: 980,
    },
    ...overrides,
  };
}

function createJamendoResponse(
  results: readonly unknown[],
  status: 'success' | 'failed' = 'success',
  errorMessage = '',
) {
  return new Response(
    JSON.stringify({
      headers: {
        status,
        error_message: errorMessage,
        results_count: results.length,
      },
      results,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

describe('JamendoCatalogRepository & DTO Parsers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps track DTOs, duration * 1000, mp32 stream, and uses isolated public fetch', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createJamendoResponse([
          createJamendoTrackDto(),
          { id: 'bad', name: 'Missing Audio' },
        ]),
      )
      .mockResolvedValueOnce(
        createJamendoResponse([
          {
            id: '456',
            name: 'Midnight Drive',
            image: 'https://usercontent.jamendo.test/album-500.jpg',
            releasedate: '2026-06-15',
          },
        ]),
      )
      .mockResolvedValueOnce(
        createJamendoResponse([
          {
            id: 'pl-1',
            name: 'Late Night CC',
            user_name: 'Curator',
            creationdate: '2026-07-01',
          },
        ]),
      );

    const repo = new JamendoCatalogRepository({
      clientId: 'pub-client-id',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const feed = await repo.getHomeFeed();
    expect(feed.trendingTracks).toHaveLength(1);
    const track = feed.featured!;
    expect(track.id).toBe('jamendo:123456');
    expect(track.durationMs).toBe(204_000);
    expect(track.genre).toBe('Electronic');
    expect(track.provider).toBe('jamendo');
    expect(track.attribution?.source).toBe('Jamendo');
    expect(track.coverUrl).toBe('https://usercontent.jamendo.test/album-500.jpg');
    expect(feed.playlists[0]?.id).toBe('jamendo:pl-1');
    expect(feed.newReleases[0]?.id).toBe('jamendo:456');

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('client_id=pub-client-id');
    expect(url).toContain('audioformat=mp32');
    expect(url).toContain('imagesize=500');
    expect(url).toContain('include=musicinfo+stats');
    expect(init.credentials).toBeUndefined();
    expect((init.headers as Record<string, string>)?.Authorization).toBeUndefined();
  });

  it('browses tracks with genre fuzzytags, timeframe order, pagination, and returns empty for underground', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      createJamendoResponse(
        Array.from({ length: 24 }, (_, idx) =>
          createJamendoTrackDto({ id: String(1000 + idx) }),
        ),
      ),
    );

    const repo = new JamendoCatalogRepository({
      clientId: 'pub-client-id',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const underground = await repo.browseTracks({ underground: true });
    expect(underground).toEqual({ items: [], hasMore: false, nextOffset: null });
    expect(fetchMock).not.toHaveBeenCalled();

    const page = await repo.browseTracks({
      genre: 'lofi',
      time: 'allTime',
      limit: 24,
      offset: 24,
    });
    expect(page.items).toHaveLength(24);
    expect(page.hasMore).toBe(true);
    expect(page.nextOffset).toBe(48);

    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(url).toContain('order=popularity_total');
    expect(url).toContain('fuzzytags=lofi%2Bchillout');
    expect(url).toContain('limit=24');
    expect(url).toContain('offset=24');
  });

  it('routes detail endpoints with nested parent context fallback', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createJamendoResponse([
          {
            id: '456',
            name: 'Parent Album',
            artist_id: '789',
            artist_name: 'Parent Artist',
            image: 'https://usercontent.jamendo.test/parent-alb.jpg',
            releasedate: '2026-01-10',
          },
        ]),
      )
      .mockResolvedValueOnce(
        createJamendoResponse([
          {
            id: '456',
            tracks: [
              {
                id: '9001',
                name: 'Nested Track',
                duration: 150,
                audio: 'https://prod-1.storage.jamendo.test/?trackid=9001',
              },
            ],
          },
        ]),
      );

    const repo = new JamendoCatalogRepository({
      clientId: 'pub-client-id',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const album = await repo.getAlbumById('jamendo:456');
    expect(album.id).toBe('jamendo:456');
    expect(album.tracks[0]?.artist.name).toBe('Parent Artist');
    expect(album.tracks[0]?.album.title).toBe('Parent Album');
    expect(album.tracks[0]?.coverUrl).toBe('https://usercontent.jamendo.test/parent-alb.jpg');
  });

  it('handles AbortSignal, timeout, API failed status, and malformed payloads safely', async () => {
    const slowFetch = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );

    const timeoutRepo = new JamendoCatalogRepository({
      clientId: 'pub-client-id',
      fetchImpl: slowFetch as unknown as typeof fetch,
      timeoutMs: 15,
    });

    await expect(timeoutRepo.browseTracks()).rejects.toMatchObject({
      name: 'NetworkError',
      code: 'TIMEOUT',
    });

    const controller = new AbortController();
    controller.abort();
    await expect(
      timeoutRepo.searchCatalog('synth', controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' });

    const errorFetch = vi
      .fn()
      .mockResolvedValueOnce(createJamendoResponse([], 'failed', 'invalid client_id'))
      .mockResolvedValueOnce(new Response('Not found', { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ nope: true }), { status: 200 }));

    const errorRepo = new JamendoCatalogRepository({
      clientId: 'bad-id',
      fetchImpl: errorFetch as unknown as typeof fetch,
    });

    await expect(errorRepo.browseTracks()).rejects.toBeInstanceOf(ApiDomainError);
    await expect(errorRepo.getPlaylistById('jamendo:missing')).rejects.toBeInstanceOf(
      ApiDomainError,
    );
    await expect(errorRepo.browseTracks()).rejects.toBeInstanceOf(NetworkError);

    expect(() => parseJamendoTrack(null)).toThrow(NetworkError);
    const parsed = parseJamendoTracksResponse({
      headers: { status: 'success' },
      results: [createJamendoTrackDto(), { broken: true }],
    });
    expect(parsed.items).toHaveLength(1);
    expect(parsed.rawCount).toBe(2);
  });

  it('supports jamendo:<id> fallback in MockLibraryRepository', async () => {
    const library = new MockLibraryRepository({ seedDemoData: false });
    const result = await library.toggleLikeTrack('jamendo:555', true);
    expect(result).toEqual({ trackId: 'jamendo:555', isLiked: true });

    const liked = await library.getLikedTracks();
    expect(liked[0]?.id).toBe('jamendo:555');
    expect(liked[0]?.provider).toBe('jamendo');
    expect(liked[0]?.attribution?.source).toBe('Jamendo');
  });

  it('fetches artist top tracks via /tracks/?artist_id (including singles and stats), rewrites storage audio host to mp3l.jamendo.com for CORS Range 206, and returns tracksHasMore on searchCatalog', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createJamendoResponse([{ id: '789', name: 'Nadia Synth', image: 'https://usercontent.jamendo.test/a.jpg' }]),
      )
      .mockResolvedValueOnce(
        createJamendoResponse([
          createJamendoTrackDto({
            audio: 'https://prod-1.storage.jamendo.com/?trackid=123456&format=mp32&from=abc',
          }),
        ]),
      )
      .mockResolvedValueOnce(createJamendoResponse([]))
      .mockResolvedValueOnce(
        createJamendoResponse(
          Array.from({ length: 24 }, (_, idx) =>
            idx === 0 ? { id: 'bad', name: 'No audio' } : createJamendoTrackDto({ id: String(2000 + idx) }),
          ),
        ),
      )
      .mockResolvedValueOnce(createJamendoResponse([]))
      .mockResolvedValueOnce(createJamendoResponse([]))
      .mockResolvedValueOnce(createJamendoResponse([]));

    const repo = new JamendoCatalogRepository({
      clientId: 'pub-client-id',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const artist = await repo.getArtistById('jamendo:789');
    const artistTracksUrl = String(fetchMock.mock.calls[1]?.[0]);
    expect(artistTracksUrl).toContain('/tracks/?');
    expect(artistTracksUrl).toContain('artist_id=789');
    expect(artistTracksUrl).toContain('order=popularity_total');
    expect(artistTracksUrl).toContain('include=musicinfo+stats');
    expect(artistTracksUrl).not.toContain('track_type=all');
    expect(artist.topTracks[0]?.audioUrl).toBe(
      'https://mp3l.jamendo.com/?trackid=123456&format=mp32&from=abc',
    );
    expect(artist.topTracks[0]?.playCount).toBe(980);

    const search = await repo.searchCatalog('cobalt', undefined, { limit: 24, offset: 0 });
    expect(search.tracks).toHaveLength(23);
    expect(search.tracksHasMore).toBe(true);
    expect(search.tracksNextOffset).toBe(24);
    expect(String(fetchMock.mock.calls[3]?.[0])).toContain('include=musicinfo+stats');
  });

  it('decodes HTML entities safely, filters email/spam Jamendo playlists, and marks unknown track counts', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createJamendoResponse([
          createJamendoTrackDto({
            name: 'Sun &amp; Rain &#39;Live&#39;',
            artist_name: 'Bessonn&amp;sa',
            album_name: '&quot;Echoes&quot;',
          }),
        ]),
      )
      .mockResolvedValueOnce(createJamendoResponse([]))
      .mockResolvedValueOnce(
        createJamendoResponse([
          { id: 's1', name: 'VayTienOnline', user_name: 'spam@example.com' },
          { id: 's2', name: 'Clean Mix', user_name: 'curator@hotmail.com' },
          { id: 's3', name: 'Empty List', user_name: 'SafeCurator', tracks: [] },
          { id: 'ok1', name: 'Night &amp; Jazz', user_name: 'Safe&amp;Sound' },
        ]),
      );

    const repo = new JamendoCatalogRepository({
      clientId: 'pub-client-id',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const feed = await repo.getHomeFeed();
    expect(feed.trendingTracks[0]?.title).toBe("Sun & Rain 'Live'");
    expect(feed.trendingTracks[0]?.artist.name).toBe('Bessonn&sa');
    expect(feed.trendingTracks[0]?.album.title).toBe('"Echoes"');
    expect(feed.playlists).toHaveLength(1);
    expect(feed.playlists[0]?.id).toBe('jamendo:ok1');
    expect(feed.playlists[0]?.title).toBe('Night & Jazz');
    expect(feed.playlists[0]?.description).toBe('Kurasi oleh Safe&Sound di Jamendo');
    expect(feed.playlists[0]?.trackCountKnown).toBe(false);
  });
});
