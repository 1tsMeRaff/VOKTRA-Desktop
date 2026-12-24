import { getExternalProviderName } from '../catalog/catalogProviders';
import type {
  AlbumBrief,
  AlbumDetail,
  ArtistBrief,
  ArtistDetail,
  HomeFeedData,
  PlaylistDetail,
  PlaylistSummary,
  SearchResults,
  Track,
  TrackAttribution,
  TrackProvider,
} from '../contracts/catalog.contracts';
import { NetworkError } from '../domain/errors';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function malformed(message: string): never {
  throw new NetworkError('MALFORMED_RESPONSE', message);
}

function readNonEmptyString(
  obj: Record<string, unknown>,
  key: string,
  context: string,
): string {
  const value = obj[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    malformed(`Field ${context}.${key} harus berupa string non-kosong.`);
  }
  return value;
}

function readString(
  obj: Record<string, unknown>,
  key: string,
  context: string,
): string {
  const value = obj[key];
  if (typeof value !== 'string') {
    malformed(`Field ${context}.${key} harus berupa string.`);
  }
  return value;
}

function readNullableString(
  obj: Record<string, unknown>,
  key: string,
  context: string,
): string | null {
  const value = obj[key];
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'string') {
    malformed(`Field ${context}.${key} harus berupa string atau null.`);
  }
  return value;
}

function readFiniteNumber(
  obj: Record<string, unknown>,
  key: string,
  context: string,
): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    malformed(`Field ${context}.${key} harus berupa angka valid.`);
  }
  return value;
}

function readNullableNumber(
  obj: Record<string, unknown>,
  key: string,
  context: string,
): number | null {
  const value = obj[key];
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    malformed(`Field ${context}.${key} harus berupa angka valid atau null.`);
  }
  return value;
}

function readBoolean(
  obj: Record<string, unknown>,
  key: string,
  context: string,
): boolean {
  const value = obj[key];
  if (typeof value !== 'boolean') {
    malformed(`Field ${context}.${key} harus berupa boolean.`);
  }
  return value;
}

function readArray<T>(
  value: unknown,
  context: string,
  itemParser: (item: unknown) => T,
): readonly T[] {
  if (!Array.isArray(value)) {
    malformed(`Payload ${context} harus berupa array.`);
  }
  return value.map(itemParser);
}

export function parseArtistBriefDto(raw: unknown): ArtistBrief {
  if (!isRecord(raw)) {
    malformed('Payload artist dari server tidak valid.');
  }
  return {
    id: readNonEmptyString(raw, 'id', 'artist'),
    name: readNonEmptyString(raw, 'name', 'artist'),
    imageUrl: readNullableString(raw, 'image_url', 'artist'),
  };
}

export function parseAlbumBriefDto(raw: unknown): AlbumBrief {
  if (!isRecord(raw)) {
    malformed('Payload album dari server tidak valid.');
  }
  return {
    id: readNonEmptyString(raw, 'id', 'album'),
    title: readNonEmptyString(raw, 'title', 'album'),
    coverUrl: readNullableString(raw, 'cover_url', 'album'),
    releaseYear: readNullableNumber(raw, 'release_year', 'album'),
  };
}

const VALID_PROVIDERS = new Set<TrackProvider>(['audius', 'jamendo', 'mock', 'remote']);

function parseOptionalProvider(rawProvider: unknown, id: string): TrackProvider | undefined {
  if (typeof rawProvider === 'string' && VALID_PROVIDERS.has(rawProvider as TrackProvider)) {
    return rawProvider as TrackProvider;
  }
  const externalName = getExternalProviderName(id);
  if (externalName === 'Audius') {
    return 'audius';
  }
  if (externalName === 'Jamendo') {
    return 'jamendo';
  }
  return undefined;
}

function parseOptionalAttribution(rawAttribution: unknown, id: string): TrackAttribution | undefined {
  if (isRecord(rawAttribution) && typeof rawAttribution.source === 'string' && rawAttribution.source.trim().length > 0) {
    const sourceUrl =
      typeof rawAttribution.source_url === 'string' && /^https?:\/\//i.test(rawAttribution.source_url)
        ? rawAttribution.source_url
        : undefined;
    return {
      source: rawAttribution.source.trim(),
      ...(sourceUrl ? { sourceUrl } : {}),
    };
  }
  const externalName = getExternalProviderName(id);
  return externalName ? { source: externalName } : undefined;
}

export function parseTrackDto(raw: unknown): Track {
  if (!isRecord(raw)) {
    malformed('Payload track dari server tidak valid.');
  }
  const id = readNonEmptyString(raw, 'id', 'track');
  const provider = parseOptionalProvider(raw.provider, id);
  const attribution = parseOptionalAttribution(raw.attribution, id);
  return {
    id,
    title: readNonEmptyString(raw, 'title', 'track'),
    genre: readNullableString(raw, 'genre', 'track'),
    durationMs: readFiniteNumber(raw, 'duration_ms', 'track'),
    audioUrl: readNonEmptyString(raw, 'audio_url', 'track'),
    audioUrlExpiresAt: readString(raw, 'audio_url_expires_at', 'track'),
    coverUrl: readNullableString(raw, 'cover_url', 'track'),
    playCount: readFiniteNumber(raw, 'play_count', 'track'),
    isLiked: readBoolean(raw, 'is_liked', 'track'),
    artist: parseArtistBriefDto(raw.artist),
    album: parseAlbumBriefDto(raw.album),
    ...(provider ? { provider } : {}),
    ...(attribution ? { attribution } : {}),
  };
}

export function parseTrackListDto(raw: unknown): readonly Track[] {
  return readArray(raw, 'tracks', parseTrackDto);
}

export function parsePlaylistSummaryDto(raw: unknown): PlaylistSummary {
  if (!isRecord(raw)) {
    malformed('Payload playlist dari server tidak valid.');
  }
  return {
    id: readNonEmptyString(raw, 'id', 'playlist'),
    title: readNonEmptyString(raw, 'title', 'playlist'),
    description: readNullableString(raw, 'description', 'playlist'),
    coverUrl: readNullableString(raw, 'cover_url', 'playlist'),
    trackCount: readFiniteNumber(raw, 'track_count', 'playlist'),
    createdAt: readString(raw, 'created_at', 'playlist'),
  };
}

export function parsePlaylistSummaryListDto(raw: unknown): readonly PlaylistSummary[] {
  return readArray(raw, 'playlists', parsePlaylistSummaryDto);
}

export function parsePlaylistDetailDto(raw: unknown): PlaylistDetail {
  if (!isRecord(raw)) {
    malformed('Payload detail playlist dari server tidak valid.');
  }
  return {
    ...parsePlaylistSummaryDto(raw),
    tracks: parseTrackListDto(raw.tracks),
  };
}

export function parseHomeFeedDto(raw: unknown): HomeFeedData {
  if (!isRecord(raw)) {
    malformed('Payload home feed dari server tidak valid.');
  }
  const featured =
    raw.featured === null || raw.featured === undefined
      ? null
      : parseTrackDto(raw.featured);

  return {
    featured,
    trendingTracks: readArray(raw.trending_tracks, 'homeFeed.trending_tracks', parseTrackDto),
    newReleases: readArray(raw.new_releases, 'homeFeed.new_releases', parseAlbumBriefDto),
    recentSignals: readArray(raw.recent_signals, 'homeFeed.recent_signals', parseTrackDto),
    playlists: readArray(raw.playlists, 'homeFeed.playlists', parsePlaylistSummaryDto),
  };
}

export function parseSearchResultsDto(raw: unknown): SearchResults {
  if (!isRecord(raw)) {
    malformed('Payload hasil pencarian dari server tidak valid.');
  }
  return {
    query: readString(raw, 'query', 'search'),
    tracks: readArray(raw.tracks, 'search.tracks', parseTrackDto),
    albums: readArray(raw.albums, 'search.albums', parseAlbumBriefDto),
    artists: readArray(raw.artists, 'search.artists', parseArtistBriefDto),
    playlists: readArray(raw.playlists, 'search.playlists', parsePlaylistSummaryDto),
  };
}

export function parseAlbumDetailDto(raw: unknown): AlbumDetail {
  if (!isRecord(raw)) {
    malformed('Payload detail album dari server tidak valid.');
  }
  return {
    ...parseAlbumBriefDto(raw),
    artist: parseArtistBriefDto(raw.artist),
    releaseDate: readNullableString(raw, 'release_date', 'albumDetail'),
    tracks: readArray(raw.tracks, 'albumDetail.tracks', parseTrackDto),
  };
}

export function parseArtistDetailDto(raw: unknown): ArtistDetail {
  if (!isRecord(raw)) {
    malformed('Payload detail artis dari server tidak valid.');
  }
  return {
    ...parseArtistBriefDto(raw),
    bio: readNullableString(raw, 'bio', 'artistDetail'),
    topTracks: readArray(raw.top_tracks, 'artistDetail.top_tracks', parseTrackDto),
    albums: readArray(raw.albums, 'artistDetail.albums', parseAlbumBriefDto),
  };
}
