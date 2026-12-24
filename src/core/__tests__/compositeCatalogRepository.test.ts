import { describe, expect, it, vi } from 'vitest';
import {
  CompositeCatalogRepository,
  interleaveUnique,
} from '../catalog/compositeCatalogRepository';
import { getAppModeBadge, loadAppEnv } from '../config/env';
import type {
  AlbumDetail,
  ArtistDetail,
  IFullCatalogRepository,
  PlaylistDetail,
  Track,
} from '../contracts/catalog.contracts';

function makeTrack(id: string, provider: 'audius' | 'jamendo'): Track {
  return {
    id,
    title: `Track ${id}`,
    genre: 'Electronic',
    durationMs: 180_000,
    audioUrl: `https://${provider}.test/stream/${id}.mp3`,
    audioUrlExpiresAt: '2026-12-31T00:00:00.000Z',
    coverUrl: null,
    playCount: 10,
    isLiked: false,
    artist: { id: `${provider}:art`, name: `${provider} artist`, imageUrl: null },
    album: { id: `${provider}:alb`, title: `${provider} album`, coverUrl: null, releaseYear: 2026 },
    provider,
    attribution: { source: provider === 'audius' ? 'Audius' : 'Jamendo' },
  };
}

function makeStubRepo(prefix: 'audius' | 'jamendo', tracks: readonly Track[]): IFullCatalogRepository {
  return {
    getHomeFeed: vi.fn().mockResolvedValue({
      featured: tracks[0] ?? null,
      trendingTracks: tracks,
      newReleases: [{ id: `${prefix}:alb1`, title: `${prefix} Alb 1`, coverUrl: null, releaseYear: 2026 }],
      recentSignals: tracks.slice(0, 2),
      playlists: [{ id: `${prefix}:pl1`, title: `${prefix} Pl 1`, description: null, coverUrl: null, trackCount: 2, createdAt: '2026-01-01' }],
    }),
    browseTracks: vi.fn().mockResolvedValue({
      items: tracks,
      hasMore: true,
      nextOffset: tracks.length,
    }),
    searchCatalog: vi.fn().mockResolvedValue({
      query: 'test',
      tracks,
      albums: [{ id: `${prefix}:alb1`, title: `${prefix} Alb 1`, coverUrl: null, releaseYear: 2026 }],
      artists: [{ id: `${prefix}:art1`, name: `${prefix} Art 1`, imageUrl: null }],
      playlists: [{ id: `${prefix}:pl1`, title: `${prefix} Pl 1`, description: null, coverUrl: null, trackCount: 2, createdAt: '2026-01-01' }],
    }),
    getAlbumById: vi.fn().mockResolvedValue({
      id: `${prefix}:alb1`,
      title: `${prefix} Album`,
      coverUrl: null,
      releaseYear: 2026,
      artist: { id: `${prefix}:art1`, name: `${prefix} Artist`, imageUrl: null },
      releaseDate: null,
      tracks,
    } satisfies AlbumDetail),
    getArtistById: vi.fn().mockResolvedValue({
      id: `${prefix}:art1`,
      name: `${prefix} Artist`,
      imageUrl: null,
      bio: null,
      topTracks: tracks,
      albums: [],
    } satisfies ArtistDetail),
    getPlaylistById: vi.fn().mockResolvedValue({
      id: `${prefix}:pl1`,
      title: `${prefix} Playlist`,
      description: null,
      coverUrl: null,
      trackCount: tracks.length,
      createdAt: '2026-01-01',
      tracks,
    } satisfies PlaylistDetail),
  };
}

describe('CompositeCatalogRepository', () => {
  it('interleaves and deduplicates items round-robin across providers', () => {
    const merged = interleaveUnique([
      [{ id: 'a1' }, { id: 'a2' }, { id: 'dup' }],
      [{ id: 'j1' }, { id: 'dup' }, { id: 'j2' }],
    ]);
    expect(merged.map((item) => item.id)).toEqual(['a1', 'j1', 'a2', 'dup', 'j2']);
  });

  it('merges home feed, browseTracks, and searchCatalog with round-robin interleaving', async () => {
    const audius = makeStubRepo('audius', [makeTrack('audius:1', 'audius'), makeTrack('audius:2', 'audius')]);
    const jamendo = makeStubRepo('jamendo', [makeTrack('jamendo:1', 'jamendo'), makeTrack('jamendo:2', 'jamendo')]);
    const composite = new CompositeCatalogRepository([
      { idPrefix: 'audius:', repository: audius },
      { idPrefix: 'jamendo:', repository: jamendo },
    ]);

    const feed = await composite.getHomeFeed();
    expect(feed.trendingTracks.map((t) => t.id)).toEqual([
      'audius:1',
      'jamendo:1',
      'audius:2',
      'jamendo:2',
    ]);

    const page = await composite.browseTracks({ limit: 24, offset: 0 });
    expect(page.items.map((t) => t.id)).toEqual([
      'audius:1',
      'jamendo:1',
      'audius:2',
      'jamendo:2',
    ]);
    expect(audius.browseTracks).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 12, offset: 0 }),
    );
    expect(jamendo.browseTracks).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 12, offset: 0 }),
    );

    await composite.browseTracks({ underground: true, limit: 24, offset: 24 });
    expect(audius.browseTracks).toHaveBeenLastCalledWith(
      expect.objectContaining({ underground: true, limit: 24, offset: 24 }),
    );

    const search = await composite.searchCatalog('test', undefined, { limit: 24, offset: 0 });
    expect(search.tracks.map((t) => t.id)).toEqual([
      'audius:1',
      'jamendo:1',
      'audius:2',
      'jamendo:2',
    ]);
  });

  it('survives partial provider failures and throws when all providers fail', async () => {
    const audius = makeStubRepo('audius', [makeTrack('audius:1', 'audius')]);
    const failingJamendo = makeStubRepo('jamendo', []);
    vi.mocked(failingJamendo.getHomeFeed).mockRejectedValueOnce(new Error('Jamendo down'));
    vi.mocked(failingJamendo.browseTracks!).mockRejectedValueOnce(new Error('Jamendo browse down'));
    vi.mocked(failingJamendo.searchCatalog).mockRejectedValueOnce(new Error('Jamendo search down'));

    const composite = new CompositeCatalogRepository([
      { idPrefix: 'audius:', repository: audius },
      { idPrefix: 'jamendo:', repository: failingJamendo },
    ]);

    expect((await composite.getHomeFeed()).trendingTracks.map((t) => t.id)).toEqual(['audius:1']);
    expect((await composite.browseTracks()).items.map((t) => t.id)).toEqual(['audius:1']);
    expect((await composite.searchCatalog('test')).tracks.map((t) => t.id)).toEqual(['audius:1']);

    vi.mocked(audius.getHomeFeed).mockRejectedValueOnce(new Error('Audius down'));
    vi.mocked(failingJamendo.getHomeFeed).mockRejectedValueOnce(new Error('Jamendo down'));
    await expect(composite.getHomeFeed()).rejects.toThrow('Audius down');
  });

  it('routes album, artist, and playlist detail calls by ID prefix', async () => {
    const audius = makeStubRepo('audius', [makeTrack('audius:1', 'audius')]);
    const jamendo = makeStubRepo('jamendo', [makeTrack('jamendo:1', 'jamendo')]);
    const composite = new CompositeCatalogRepository([
      { idPrefix: 'audius:', repository: audius },
      { idPrefix: 'jamendo:', repository: jamendo },
    ]);

    expect((await composite.getAlbumById('jamendo:alb1')).title).toBe('jamendo Album');
    expect((await composite.getArtistById('audius:art1')).name).toBe('audius Artist');
    expect((await composite.getPlaylistById('jamendo:pl1')).title).toBe('jamendo Playlist');
    expect(jamendo.getAlbumById).toHaveBeenCalledWith('jamendo:alb1', undefined);
    expect(audius.getArtistById).toHaveBeenCalledWith('audius:art1', undefined);
    expect(jamendo.getPlaylistById).toHaveBeenCalledWith('jamendo:pl1', undefined);
  });

  it('reports Multi-Provider badge when Jamendo Client ID is configured', () => {
    expect(
      getAppModeBadge(
        loadAppEnv({
          VITE_CATALOG_MODE: 'audius',
          VITE_JAMENDO_CLIENT_ID: 'demo-client-id',
          VITE_USE_MOCK_API: 'true',
        }),
      ).label,
    ).toBe('Audius + Jamendo Live');

    expect(
      getAppModeBadge(
        loadAppEnv({
          VITE_CATALOG_MODE: 'audius',
          VITE_JAMENDO_CLIENT_ID: '',
          VITE_USE_MOCK_API: 'true',
        }),
      ).label,
    ).toBe('Audius Live');
  });

  it('scales getHomeFeed trendingNextOffset by provider count and propagates search tracksHasMore', async () => {
    const audius = makeStubRepo('audius', [makeTrack('audius:1', 'audius')]);
    const jamendo = makeStubRepo('jamendo', [makeTrack('jamendo:1', 'jamendo')]);
    vi.mocked(audius.getHomeFeed).mockResolvedValueOnce({
      featured: makeTrack('audius:1', 'audius'),
      trendingTracks: [makeTrack('audius:1', 'audius')],
      trendingHasMore: true,
      trendingNextOffset: 24,
      newReleases: [],
      recentSignals: [],
      playlists: [],
    });
    vi.mocked(jamendo.getHomeFeed).mockResolvedValueOnce({
      featured: makeTrack('jamendo:1', 'jamendo'),
      trendingTracks: [makeTrack('jamendo:1', 'jamendo')],
      trendingHasMore: true,
      trendingNextOffset: 24,
      newReleases: [],
      recentSignals: [],
      playlists: [],
    });
    vi.mocked(audius.searchCatalog).mockResolvedValueOnce({
      query: 'synth',
      tracks: [makeTrack('audius:1', 'audius')],
      tracksHasMore: true,
      tracksNextOffset: 12,
      albums: [],
      artists: [],
      playlists: [],
    });
    vi.mocked(jamendo.searchCatalog).mockResolvedValueOnce({
      query: 'synth',
      tracks: [],
      tracksHasMore: false,
      tracksNextOffset: null,
      albums: [],
      artists: [],
      playlists: [],
    });

    const composite = new CompositeCatalogRepository([
      { idPrefix: 'audius:', repository: audius },
      { idPrefix: 'jamendo:', repository: jamendo },
    ]);

    const feed = await composite.getHomeFeed();
    expect(feed.trendingHasMore).toBe(true);
    expect(feed.trendingNextOffset).toBe(48);

    const search = await composite.searchCatalog('synth', undefined, { limit: 24, offset: 0 });
    expect(search.tracksHasMore).toBe(true);
    expect(search.tracksNextOffset).toBe(24);
  });
});
