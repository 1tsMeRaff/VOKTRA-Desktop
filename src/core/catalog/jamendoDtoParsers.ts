import type {
  AlbumBrief,
  AlbumDetail,
  ArtistBrief,
  ArtistDetail,
  PlaylistDetail,
  PlaylistSummary,
  Track,
} from '../contracts/catalog.contracts';
import {
  ApiDomainError,
  DomainValidationError,
  NetworkError,
} from '../domain/errors';
import { safeParseList } from './audiusDtoParsers';
import { JAMENDO_ID_PREFIX } from './catalogProviders';
import { decodeHtmlEntities } from './decodeHtmlEntities';

export interface JamendoTrackContext {
  readonly artistId?: string;
  readonly artistName?: string;
  readonly artistImageUrl?: string | null;
  readonly albumId?: string;
  readonly albumTitle?: string;
  readonly albumCoverUrl?: string | null;
  readonly releaseDate?: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  throw new NetworkError(
    'MALFORMED_RESPONSE',
    `Field Jamendo "${fieldName}" tidak valid atau kosong.`,
  );
}

function readOptionalUrl(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function parseReleaseYear(rawDate: unknown): number | null {
  if (typeof rawDate !== 'string' || rawDate.trim().length === 0) {
    return null;
  }
  const parsed = new Date(rawDate);
  const year = parsed.getUTCFullYear();
  return Number.isFinite(year) && year > 1900 ? year : null;
}

const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const URL_PATTERN = /https?:\/\/|www\./i;
const SPAM_PLAYLIST_PATTERN = /\b(snaptik|vidmate|vaytienonline|slot|casino|poker|judi|betting|apk\s*download)\b/i;

function isSafeCuratorName(value: string): boolean {
  return !EMAIL_PATTERN.test(value) && !URL_PATTERN.test(value);
}

export function isDisplayableJamendoPlaylist(raw: unknown): boolean {
  if (!isRecord(raw)) {
    return false;
  }
  const name = typeof raw.name === 'string' ? decodeHtmlEntities(raw.name.trim()) : '';
  if (name.length === 0 || EMAIL_PATTERN.test(name) || URL_PATTERN.test(name) || SPAM_PLAYLIST_PATTERN.test(name)) {
    return false;
  }
  const userName = typeof raw.user_name === 'string' ? decodeHtmlEntities(raw.user_name.trim()) : '';
  if (userName.length > 0 && !isSafeCuratorName(userName)) {
    return false;
  }
  if (Array.isArray(raw.tracks) && raw.tracks.length === 0) {
    return false;
  }
  return true;
}

function extractGenre(raw: Record<string, unknown>): string | null {
  const musicInfo = isRecord(raw.musicinfo) ? raw.musicinfo : null;
  const tags = musicInfo && isRecord(musicInfo.tags) ? musicInfo.tags : null;
  const genres = tags && Array.isArray(tags.genres) ? tags.genres : null;
  const firstGenre = genres?.find(
    (entry): entry is string =>
      typeof entry === 'string' && entry.trim().length > 0,
  );
  if (!firstGenre) {
    return null;
  }
  const trimmed = decodeHtmlEntities(firstGenre.trim());
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function extractPlayCount(raw: Record<string, unknown>): number {
  const stats = isRecord(raw.stats) ? raw.stats : null;
  if (stats && typeof stats.rate_listened_total === 'number' && Number.isFinite(stats.rate_listened_total)) {
    return Math.max(0, Math.round(stats.rate_listened_total));
  }
  return 0;
}

export function toJamendoId(rawId: string | number): string {
  const normalized = String(rawId).trim();
  if (normalized.length === 0) {
    throw new DomainValidationError('id', 'ID Jamendo tidak boleh kosong.');
  }
  return normalized.startsWith(JAMENDO_ID_PREFIX)
    ? normalized
    : `${JAMENDO_ID_PREFIX}${normalized}`;
}

export function stripJamendoPrefix(id: string): string {
  const trimmed = id.trim();
  const stripped = trimmed.startsWith(JAMENDO_ID_PREFIX)
    ? trimmed.slice(JAMENDO_ID_PREFIX.length).trim()
    : trimmed;
  if (stripped.length === 0) {
    throw new DomainValidationError('id', 'ID Jamendo tidak valid.');
  }
  return stripped;
}

export function unwrapJamendoResults(raw: unknown): readonly unknown[] {
  if (!isRecord(raw) || !isRecord(raw.headers) || !Array.isArray(raw.results)) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'Respons Jamendo tidak memiliki struktur headers/results yang valid.',
    );
  }
  const status = raw.headers.status;
  if (status === 'failed') {
    const errorMessage =
      typeof raw.headers.error_message === 'string' && raw.headers.error_message.trim().length > 0
        ? raw.headers.error_message.trim()
        : 'Jamendo API mengembalikan status failed.';
    throw new ApiDomainError('JAMENDO_API_ERROR', errorMessage, 502);
  }
  return raw.results;
}

const JAMENDO_STORAGE_HOST_PATTERN = /^(prod-\d+\.)?storage\.jamendo\.com$/i;

function normalizeJamendoAudioUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol === 'https:' &&
      JAMENDO_STORAGE_HOST_PATTERN.test(parsed.hostname)
    ) {
      parsed.hostname = 'mp3l.jamendo.com';
      return parsed.toString();
    }
  } catch {
    return rawUrl;
  }
  return rawUrl;
}

export function parseJamendoTrack(
  raw: unknown,
  context: JamendoTrackContext = {},
): Track {
  if (!isRecord(raw)) {
    throw new NetworkError('MALFORMED_RESPONSE', 'Data track Jamendo tidak valid.');
  }

  const rawId = requireNonEmptyString(raw.id, 'track.id');
  const title = decodeHtmlEntities(requireNonEmptyString(raw.name, 'track.name'));
  const rawAudioUrl = readOptionalUrl(raw.audio);
  if (!rawAudioUrl) {
    throw new NetworkError(
      'MALFORMED_RESPONSE',
      'URL stream audio Jamendo tidak tersedia atau tidak valid.',
    );
  }
  const audioUrl = normalizeJamendoAudioUrl(rawAudioUrl);

  const rawDuration =
    typeof raw.duration === 'number'
      ? raw.duration
      : typeof raw.duration === 'string'
        ? Number(raw.duration)
        : 0;
  const durationMs = Number.isFinite(rawDuration)
    ? Math.max(0, Math.round(rawDuration * 1000))
    : 0;

  const coverUrl =
    readOptionalUrl(raw.album_image) ??
    readOptionalUrl(raw.image) ??
    context.albumCoverUrl ??
    null;

  const artistId =
    raw.artist_id !== undefined && String(raw.artist_id).trim().length > 0
      ? toJamendoId(String(raw.artist_id))
      : context.artistId
        ? toJamendoId(context.artistId)
        : 'jamendo:unknown';
  const artistName =
    typeof raw.artist_name === 'string' && raw.artist_name.trim().length > 0
      ? decodeHtmlEntities(raw.artist_name.trim())
      : context.artistName && context.artistName.trim().length > 0
        ? decodeHtmlEntities(context.artistName.trim())
        : 'Jamendo Artist';

  const albumId =
    raw.album_id !== undefined && String(raw.album_id).trim().length > 0
      ? toJamendoId(String(raw.album_id))
      : context.albumId
        ? toJamendoId(context.albumId)
        : toJamendoId(rawId);
  const albumTitle =
    typeof raw.album_name === 'string' && raw.album_name.trim().length > 0
      ? decodeHtmlEntities(raw.album_name.trim())
      : context.albumTitle && context.albumTitle.trim().length > 0
        ? decodeHtmlEntities(context.albumTitle.trim())
        : title;

  const shareUrl =
    readOptionalUrl(raw.shareurl) ?? 'https://www.jamendo.com';

  return {
    id: toJamendoId(rawId),
    title,
    genre: extractGenre(raw),
    durationMs,
    audioUrl,
    audioUrlExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    coverUrl,
    playCount: extractPlayCount(raw),
    isLiked: false,
    artist: {
      id: artistId,
      name: artistName,
      imageUrl: readOptionalUrl(raw.image) ?? context.artistImageUrl ?? null,
    },
    album: {
      id: albumId,
      title: albumTitle,
      coverUrl,
      releaseYear: parseReleaseYear(raw.releasedate ?? context.releaseDate),
    },
    provider: 'jamendo',
    attribution: {
      source: 'Jamendo',
      sourceUrl: shareUrl,
    },
  };
}

export function parseJamendoArtistBrief(raw: unknown): ArtistBrief {
  if (!isRecord(raw)) {
    throw new NetworkError('MALFORMED_RESPONSE', 'Data artis Jamendo tidak valid.');
  }
  const rawId = requireNonEmptyString(raw.id, 'artist.id');
  const name = decodeHtmlEntities(requireNonEmptyString(raw.name, 'artist.name'));
  return {
    id: toJamendoId(rawId),
    name,
    imageUrl: readOptionalUrl(raw.image),
  };
}

export function parseJamendoAlbumBrief(raw: unknown): AlbumBrief {
  if (!isRecord(raw)) {
    throw new NetworkError('MALFORMED_RESPONSE', 'Data album Jamendo tidak valid.');
  }
  const rawId = requireNonEmptyString(raw.id, 'album.id');
  const title = decodeHtmlEntities(requireNonEmptyString(raw.name, 'album.name'));
  return {
    id: toJamendoId(rawId),
    title,
    coverUrl: readOptionalUrl(raw.image),
    releaseYear: parseReleaseYear(raw.releasedate),
  };
}

export function parseJamendoPlaylistSummary(raw: unknown): PlaylistSummary {
  if (!isRecord(raw)) {
    throw new NetworkError('MALFORMED_RESPONSE', 'Data playlist Jamendo tidak valid.');
  }
  const rawId = requireNonEmptyString(raw.id, 'playlist.id');
  const title = decodeHtmlEntities(requireNonEmptyString(raw.name, 'playlist.name'));
  const createdAt =
    typeof raw.creationdate === 'string' && raw.creationdate.trim().length > 0
      ? raw.creationdate.trim()
      : new Date().toISOString();
  const trackCountKnown = Array.isArray(raw.tracks);
  const tracksCount = Array.isArray(raw.tracks) ? raw.tracks.length : 0;
  const rawUserName =
    typeof raw.user_name === 'string' && raw.user_name.trim().length > 0
      ? decodeHtmlEntities(raw.user_name.trim())
      : '';

  return {
    id: toJamendoId(rawId),
    title,
    description:
      rawUserName.length > 0 && isSafeCuratorName(rawUserName)
        ? `Kurasi oleh ${rawUserName} di Jamendo`
        : null,
    coverUrl: readOptionalUrl(raw.image),
    trackCount: tracksCount,
    trackCountKnown,
    createdAt,
  };
}

export function parseJamendoTracksResponse(raw: unknown): {
  readonly items: readonly Track[];
  readonly rawCount: number;
} {
  const results = unwrapJamendoResults(raw);
  return {
    items: safeParseList(results, (item) => parseJamendoTrack(item)),
    rawCount: results.length,
  };
}

export function parseJamendoArtistsResponse(raw: unknown): readonly ArtistBrief[] {
  return safeParseList(unwrapJamendoResults(raw), parseJamendoArtistBrief);
}

export function parseJamendoAlbumsResponse(raw: unknown): readonly AlbumBrief[] {
  return safeParseList(unwrapJamendoResults(raw), parseJamendoAlbumBrief);
}

export function parseJamendoPlaylistsResponse(
  raw: unknown,
): readonly PlaylistSummary[] {
  return safeParseList(
    unwrapJamendoResults(raw).filter(isDisplayableJamendoPlaylist),
    parseJamendoPlaylistSummary,
  );
}

export function parseJamendoAlbumDetailResponse(
  albumRaw: unknown,
  albumTracksRaw: unknown,
): AlbumDetail {
  const albumResults = unwrapJamendoResults(albumRaw);
  const albumRecord = albumResults[0];
  if (!isRecord(albumRecord)) {
    throw new ApiDomainError('NOT_FOUND', 'Album Jamendo tidak ditemukan.', 404);
  }
  const brief = parseJamendoAlbumBrief(albumRecord);
  const artistName =
    typeof albumRecord.artist_name === 'string' && albumRecord.artist_name.trim().length > 0
      ? decodeHtmlEntities(albumRecord.artist_name.trim())
      : 'Jamendo Artist';
  const artistId =
    albumRecord.artist_id !== undefined && String(albumRecord.artist_id).trim().length > 0
      ? toJamendoId(String(albumRecord.artist_id))
      : 'jamendo:unknown';
  const releaseDate =
    typeof albumRecord.releasedate === 'string' && albumRecord.releasedate.trim().length > 0
      ? albumRecord.releasedate.trim()
      : null;

  const trackWrapper = unwrapJamendoResults(albumTracksRaw)[0];
  const nestedTracks =
    isRecord(trackWrapper) && Array.isArray(trackWrapper.tracks)
      ? trackWrapper.tracks
      : [];
  const tracks = safeParseList(nestedTracks, (item) =>
    parseJamendoTrack(item, {
      artistId,
      artistName,
      albumId: brief.id,
      albumTitle: brief.title,
      albumCoverUrl: brief.coverUrl,
      releaseDate,
    }),
  );

  return {
    ...brief,
    artist: { id: artistId, name: artistName, imageUrl: null },
    releaseDate,
    tracks,
  };
}

export function parseJamendoArtistDetailResponse(
  artistRaw: unknown,
  artistTracksRaw: unknown,
  albumsRaw: unknown,
): ArtistDetail {
  const artistRecord = unwrapJamendoResults(artistRaw)[0];
  if (!isRecord(artistRecord)) {
    throw new ApiDomainError('NOT_FOUND', 'Artis Jamendo tidak ditemukan.', 404);
  }
  const artist = parseJamendoArtistBrief(artistRecord);
  const trackResults = unwrapJamendoResults(artistTracksRaw);
  const trackWrapper = trackResults[0];
  const nestedTracks =
    isRecord(trackWrapper) && Array.isArray(trackWrapper.tracks)
      ? trackWrapper.tracks
      : trackResults;
  const topTracks = safeParseList(nestedTracks, (item) =>
    parseJamendoTrack(item, {
      artistId: artist.id,
      artistName: artist.name,
      artistImageUrl: artist.imageUrl,
    }),
  );
  const albums = albumsRaw ? parseJamendoAlbumsResponse(albumsRaw) : [];

  return {
    ...artist,
    bio: null,
    topTracks,
    albums,
  };
}

export function parseJamendoPlaylistDetailResponse(
  playlistRaw: unknown,
  playlistTracksRaw: unknown,
): PlaylistDetail {
  const playlistRecord = unwrapJamendoResults(playlistRaw)[0];
  if (!isRecord(playlistRecord)) {
    throw new ApiDomainError('NOT_FOUND', 'Playlist Jamendo tidak ditemukan.', 404);
  }
  const summary = parseJamendoPlaylistSummary(playlistRecord);
  const trackWrapper = unwrapJamendoResults(playlistTracksRaw)[0];
  const nestedTracks =
    isRecord(trackWrapper) && Array.isArray(trackWrapper.tracks)
      ? trackWrapper.tracks
      : [];
  const tracks = safeParseList(nestedTracks, (item) => parseJamendoTrack(item));

  return {
    ...summary,
    coverUrl: summary.coverUrl ?? tracks[0]?.coverUrl ?? null,
    trackCount: tracks.length,
    trackCountKnown: true,
    tracks,
  };
}
