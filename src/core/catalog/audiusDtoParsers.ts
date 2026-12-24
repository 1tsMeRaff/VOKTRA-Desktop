import type {
  AlbumBrief,
  AlbumDetail,
  ArtistBrief,
  ArtistDetail,
  PlaylistDetail,
  PlaylistSummary,
  Track,
} from '../contracts/catalog.contracts';
import { DomainValidationError, NetworkError } from '../domain/errors';
import { decodeHtmlEntities } from './decodeHtmlEntities';

export const AUDIUS_ID_PREFIX = 'audius:';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      `Field Audius "${fieldName}" tidak valid atau kosong.`,
    );
  }
  return value.trim();
}

export function safeParseList<T>(
  items: readonly unknown[],
  parser: (item: unknown) => T,
): T[] {
  const results: T[] = [];
  for (const item of items) {
    try {
      results.push(parser(item));
    } catch (error) {
      if (
        error instanceof NetworkError ||
        error instanceof DomainValidationError
      ) {
        continue;
      }
      throw error;
    }
  }
  return results;
}

export function isAudiusAlbumRecord(raw: unknown): boolean {
  return isRecord(raw) && raw.is_album === true;
}

export function isAudiusTrackPlayable(raw: unknown): boolean {
  if (!isRecord(raw)) {
    return false;
  }
  if (raw.is_streamable === false || raw.is_stream_gated === true) {
    return false;
  }
  if (isRecord(raw.access) && raw.access.stream === false) {
    return false;
  }
  return true;
}

export function toAudiusId(rawId: string): string {
  const trimmed = rawId.trim();
  if (trimmed.length === 0) {
    throw new DomainValidationError('id', 'ID Audius tidak boleh kosong.');
  }
  return trimmed.startsWith(AUDIUS_ID_PREFIX)
    ? trimmed
    : `${AUDIUS_ID_PREFIX}${trimmed}`;
}

export function stripAudiusPrefix(id: string): string {
  const trimmed = id.trim();
  const stripped = trimmed.startsWith(AUDIUS_ID_PREFIX)
    ? trimmed.slice(AUDIUS_ID_PREFIX.length).trim()
    : trimmed;
  if (stripped.length === 0) {
    throw new DomainValidationError('id', 'ID Audius tidak valid.');
  }
  return stripped;
}

export function pickAudiusArtworkUrl(rawArtwork: unknown): string | null {
  if (!isRecord(rawArtwork)) {
    return null;
  }
  const candidates = [
    rawArtwork['480x480'],
    rawArtwork['1000x1000'],
    rawArtwork['150x150'],
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
}

export function pickAudiusArtworkMirrors(
  rawArtwork: unknown,
  primaryUrl: string | null,
): readonly string[] {
  if (!isRecord(rawArtwork) || !primaryUrl) {
    return [];
  }
  const fallbacks = new Set<string>();

  if (Array.isArray(rawArtwork.mirrors)) {
    try {
      const parsedPrimary = new URL(primaryUrl);
      const pathWithSearch = `${parsedPrimary.pathname}${parsedPrimary.search}`;
      for (const rawMirror of rawArtwork.mirrors) {
        if (typeof rawMirror !== 'string' || rawMirror.trim().length === 0) {
          continue;
        }
        const mirrorOrigin = rawMirror.trim().replace(/\/+$/, '');
        if (!mirrorOrigin.startsWith('https://')) {
          continue;
        }
        const candidate = `${mirrorOrigin}${pathWithSearch}`;
        if (candidate !== primaryUrl) {
          fallbacks.add(candidate);
        }
      }
    } catch {
      // Ignore malformed primary URL when deriving mirror candidates.
    }
  }

  for (const sizeKey of ['1000x1000', '150x150'] as const) {
    const candidate = rawArtwork[sizeKey];
    if (
      typeof candidate === 'string' &&
      candidate.trim().startsWith('https://') &&
      candidate.trim() !== primaryUrl
    ) {
      fallbacks.add(candidate.trim());
    }
  }

  return [...fallbacks];
}

function parseReleaseYear(rawDate: unknown): number | null {
  if (typeof rawDate !== 'string' || rawDate.trim().length === 0) {
    return null;
  }
  const parsed = new Date(rawDate);
  const year = parsed.getUTCFullYear();
  return Number.isFinite(year) && year > 1900 ? year : null;
}

export function unwrapAudiusData(raw: unknown): unknown {
  if (!isRecord(raw) || raw.data === undefined) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Respons Audius tidak memiliki properti "data" yang valid.',
    );
  }
  return raw.data;
}

function unwrapSingleRecord(raw: unknown, entityLabel: string): Record<string, unknown> {
  const data = unwrapAudiusData(raw);
  const target = Array.isArray(data) ? data[0] : data;
  if (!isRecord(target)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      `Data ${entityLabel} Audius tidak valid.`,
    );
  }
  return target;
}

export function parseAudiusArtistBrief(raw: unknown): ArtistBrief {
  if (!isRecord(raw)) {
    throw new NetworkError('MALFORMED_RESPONSE', 'Data user Audius tidak valid.');
  }
  const rawId = requireNonEmptyString(raw.id, 'user.id');
  const rawName =
    typeof raw.name === 'string' && raw.name.trim().length > 0
      ? decodeHtmlEntities(raw.name.trim())
      : decodeHtmlEntities(requireNonEmptyString(raw.handle, 'user.handle'));
  const imageUrl = pickAudiusArtworkUrl(raw.profile_picture);

  return {
    id: toAudiusId(rawId),
    name: rawName,
    imageUrl,
    imageFallbackUrls: pickAudiusArtworkMirrors(raw.profile_picture, imageUrl),
  };
}

export function parseAudiusTrack(raw: unknown, audiusApiBaseUrl: string): Track {
  if (!isRecord(raw)) {
    throw new NetworkError('MALFORMED_RESPONSE', 'Data track Audius tidak valid.');
  }

  const rawId = requireNonEmptyString(raw.id, 'track.id');
  const title = decodeHtmlEntities(requireNonEmptyString(raw.title, 'track.title'));
  const artist = parseAudiusArtistBrief(raw.user);
  const coverUrl = pickAudiusArtworkUrl(raw.artwork);
  const coverFallbackUrls = pickAudiusArtworkMirrors(raw.artwork, coverUrl);
  const genre =
    typeof raw.genre === 'string' && raw.genre.trim().length > 0
      ? decodeHtmlEntities(raw.genre.trim())
      : null;

  const durationSec =
    typeof raw.duration === 'number' && Number.isFinite(raw.duration)
      ? raw.duration
      : 0;
  const durationMs = Math.max(0, Math.round(durationSec * 1000));

  const playCount =
    typeof raw.play_count === 'number' && Number.isFinite(raw.play_count)
      ? Math.max(0, Math.round(raw.play_count))
      : 0;

  const normalizedBase = audiusApiBaseUrl.replace(/\/+$/, '');
  const audioUrl = `${normalizedBase}/tracks/${encodeURIComponent(rawId)}/stream`;
  const audioUrlExpiresAt = new Date(Date.now() + 3_600_000).toISOString();

  const albumTitle =
    typeof raw.album_name === 'string' && raw.album_name.trim().length > 0
      ? decodeHtmlEntities(raw.album_name.trim())
      : genre ?? 'Audius Single';

  const permalink =
    typeof raw.permalink === 'string' && raw.permalink.startsWith('/')
      ? `https://audius.co${raw.permalink}`
      : 'https://audius.co';

  return {
    id: toAudiusId(rawId),
    title,
    genre,
    durationMs,
    audioUrl,
    audioUrlExpiresAt,
    coverUrl,
    coverFallbackUrls,
    playCount,
    isLiked: false,
    artist,
    album: {
      id: toAudiusId(rawId),
      title: albumTitle,
      coverUrl,
      coverFallbackUrls,
      releaseYear: parseReleaseYear(raw.release_date),
    },
    provider: 'audius',
    attribution: {
      source: 'Audius',
      sourceUrl: permalink,
    },
  };
}

export function parseAudiusPlaylistSummary(raw: unknown): PlaylistSummary {
  if (!isRecord(raw)) {
    throw new NetworkError('MALFORMED_RESPONSE', 'Data playlist Audius tidak valid.');
  }

  const rawId = requireNonEmptyString(raw.id, 'playlist.id');
  const title =
    typeof raw.playlist_name === 'string' && raw.playlist_name.trim().length > 0
      ? decodeHtmlEntities(raw.playlist_name.trim())
      : decodeHtmlEntities(requireNonEmptyString(raw.title, 'playlist.playlist_name'));

  const description =
    typeof raw.description === 'string' && raw.description.trim().length > 0
      ? decodeHtmlEntities(raw.description.trim())
      : null;

  const tracksLength = Array.isArray(raw.tracks)
    ? raw.tracks.length
    : Array.isArray(raw.playlist_contents)
      ? raw.playlist_contents.length
      : 0;
  const trackCount =
    typeof raw.track_count === 'number' && Number.isFinite(raw.track_count)
      ? Math.max(0, Math.round(raw.track_count))
      : tracksLength;

  const createdAt =
    typeof raw.created_at === 'string' && raw.created_at.trim().length > 0
      ? raw.created_at.trim()
      : new Date().toISOString();

  const coverUrl = pickAudiusArtworkUrl(raw.artwork);
  const coverFallbackUrls = pickAudiusArtworkMirrors(raw.artwork, coverUrl);

  return {
    id: toAudiusId(rawId),
    title,
    description,
    coverUrl,
    coverFallbackUrls,
    trackCount,
    createdAt,
  };
}

export function parseAudiusAlbumBrief(raw: unknown): AlbumBrief {
  const summary = parseAudiusPlaylistSummary(raw);
  const releaseYear = isRecord(raw)
    ? parseReleaseYear(raw.release_date ?? raw.created_at)
    : null;

  return {
    id: summary.id,
    title: summary.title,
    coverUrl: summary.coverUrl,
    coverFallbackUrls: summary.coverFallbackUrls,
    releaseYear,
  };
}

export function parseAudiusTracksResponse(
  raw: unknown,
  audiusApiBaseUrl: string,
): readonly Track[] {
  const data = unwrapAudiusData(raw);
  if (!Array.isArray(data)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Daftar track Audius harus berupa array.',
    );
  }
  return safeParseList(
    data.filter(isAudiusTrackPlayable),
    (item) => parseAudiusTrack(item, audiusApiBaseUrl),
  );
}

export function parseAudiusUsersResponse(raw: unknown): readonly ArtistBrief[] {
  const data = unwrapAudiusData(raw);
  if (!Array.isArray(data)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Daftar artis Audius harus berupa array.',
    );
  }
  return safeParseList(data, parseAudiusArtistBrief);
}

export function parseAudiusPlaylistsResponse(raw: unknown): readonly PlaylistSummary[] {
  const data = unwrapAudiusData(raw);
  if (!Array.isArray(data)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Daftar playlist Audius harus berupa array.',
    );
  }
  return safeParseList(data, parseAudiusPlaylistSummary);
}

export function parseAudiusAlbumsResponse(raw: unknown): readonly AlbumBrief[] {
  const data = unwrapAudiusData(raw);
  if (!Array.isArray(data)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Daftar album Audius harus berupa array.',
    );
  }
  return safeParseList(data, parseAudiusAlbumBrief);
}

export function parseAudiusPlaylistDetailResponse(
  raw: unknown,
  audiusApiBaseUrl: string,
): PlaylistDetail {
  const record = unwrapSingleRecord(raw, 'playlist');
  const summary = parseAudiusPlaylistSummary(record);
  const rawTracks = Array.isArray(record.tracks) ? record.tracks : [];
  const tracks = safeParseList(rawTracks.filter(isAudiusTrackPlayable), (item) =>
    parseAudiusTrack(item, audiusApiBaseUrl),
  );

  return {
    ...summary,
    trackCount: tracks.length > 0 ? tracks.length : summary.trackCount,
    tracks,
  };
}

export function parseAudiusAlbumDetailResponse(
  raw: unknown,
  audiusApiBaseUrl: string,
): AlbumDetail {
  const record = unwrapSingleRecord(raw, 'album');
  const brief = parseAudiusAlbumBrief(record);
  const artist = isRecord(record.user)
    ? parseAudiusArtistBrief(record.user)
    : { id: 'audius:unknown', name: 'Audius Artist', imageUrl: null };

  const rawTracks = Array.isArray(record.tracks) ? record.tracks : [];
  const tracks = safeParseList(rawTracks.filter(isAudiusTrackPlayable), (item) =>
    parseAudiusTrack(item, audiusApiBaseUrl),
  );
  const releaseDate =
    typeof record.release_date === 'string' && record.release_date.trim().length > 0
      ? record.release_date.trim()
      : typeof record.created_at === 'string' && record.created_at.trim().length > 0
        ? record.created_at.trim()
        : null;

  return {
    ...brief,
    artist,
    releaseDate,
    tracks,
  };
}

export function parseAudiusSingleTrackAlbumDetailResponse(
  raw: unknown,
  audiusApiBaseUrl: string,
): AlbumDetail {
  const record = unwrapSingleRecord(raw, 'track');
  const track = parseAudiusTrack(record, audiusApiBaseUrl);
  const releaseDate =
    typeof record.release_date === 'string' && record.release_date.trim().length > 0
      ? record.release_date.trim()
      : null;

  return {
    id: track.album.id,
    title: track.album.title,
    coverUrl: track.album.coverUrl,
    coverFallbackUrls: track.album.coverFallbackUrls,
    releaseYear: track.album.releaseYear,
    artist: track.artist,
    releaseDate,
    tracks: [track],
  };
}

export function parseAudiusArtistDetailResponse(
  userRaw: unknown,
  tracksRaw: unknown,
  playlistsRaw: unknown,
  audiusApiBaseUrl: string,
): ArtistDetail {
  const userRecord = unwrapSingleRecord(userRaw, 'artist');
  const artist = parseAudiusArtistBrief(userRecord);
  const bio =
    typeof userRecord.bio === 'string' && userRecord.bio.trim().length > 0
      ? decodeHtmlEntities(userRecord.bio.trim())
      : null;

  const topTracks = parseAudiusTracksResponse(tracksRaw, audiusApiBaseUrl);
  const albums = playlistsRaw ? parseAudiusAlbumsResponse(playlistsRaw) : [];

  return {
    ...artist,
    bio,
    topTracks,
    albums,
  };
}
