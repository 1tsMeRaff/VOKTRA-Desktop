import type {
  CatalogGenre,
  CatalogTimeRange,
} from '../contracts/catalog.contracts';

export interface CatalogGenreOption {
  readonly id: CatalogGenre;
  readonly label: string;
}

export interface CatalogTimeRangeOption {
  readonly id: CatalogTimeRange;
  readonly label: string;
}

export const CATALOG_GENRES: readonly CatalogGenreOption[] = [
  { id: 'all', label: 'Semua Genre' },
  { id: 'electronic', label: 'Electronic' },
  { id: 'pop', label: 'Pop' },
  { id: 'rock', label: 'Rock' },
  { id: 'hiphop', label: 'Hip-Hop/Rap' },
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'jazz', label: 'Jazz' },
  { id: 'acoustic', label: 'Acoustic' },
  { id: 'classical', label: 'Classical' },
  { id: 'soundtrack', label: 'Soundtrack' },
  { id: 'indie', label: 'Indie' },
];

export const CATALOG_TIME_RANGES: readonly CatalogTimeRangeOption[] = [
  { id: 'week', label: 'Minggu Ini' },
  { id: 'month', label: 'Bulan Ini' },
  { id: 'allTime', label: 'Sepanjang Masa' },
];

const VALID_GENRE_IDS = new Set<string>(CATALOG_GENRES.map((genre) => genre.id));

const AUDIUS_GENRE_MAP: Record<Exclude<CatalogGenre, 'all'>, string> = {
  electronic: 'Electronic',
  pop: 'Pop',
  rock: 'Rock',
  hiphop: 'Hip-Hop/Rap',
  lofi: 'Lo-Fi',
  jazz: 'Jazz',
  acoustic: 'Acoustic',
  classical: 'Classical',
  soundtrack: 'Soundtrack',
  indie: 'Alternative',
};

const JAMENDO_TAG_MAP: Record<Exclude<CatalogGenre, 'all'>, string> = {
  electronic: 'electronic',
  pop: 'pop',
  rock: 'rock',
  hiphop: 'hiphop',
  lofi: 'lofi+chillout',
  jazz: 'jazz',
  acoustic: 'acoustic',
  classical: 'classical',
  soundtrack: 'soundtrack',
  indie: 'indie',
};

const JAMENDO_ORDER_MAP: Record<
  CatalogTimeRange,
  'popularity_week' | 'popularity_month' | 'popularity_total'
> = {
  week: 'popularity_week',
  month: 'popularity_month',
  allTime: 'popularity_total',
};

export function normalizeCatalogGenre(raw: unknown): CatalogGenre {
  if (typeof raw === 'string' && VALID_GENRE_IDS.has(raw.trim().toLowerCase())) {
    return raw.trim().toLowerCase() as CatalogGenre;
  }
  return 'all';
}

export function mapGenreToAudius(genre?: CatalogGenre): string | null {
  if (!genre || genre === 'all') {
    return null;
  }
  return AUDIUS_GENRE_MAP[genre] ?? null;
}

export function mapGenreToJamendoFuzzyTag(genre?: CatalogGenre): string | null {
  if (!genre || genre === 'all') {
    return null;
  }
  return JAMENDO_TAG_MAP[genre] ?? null;
}

export function mapTimeRangeToJamendoOrder(
  time?: CatalogTimeRange,
): 'popularity_week' | 'popularity_month' | 'popularity_total' {
  if (!time) {
    return 'popularity_week';
  }
  return JAMENDO_ORDER_MAP[time] ?? 'popularity_week';
}

export function getGenreLabel(genre: CatalogGenre): string {
  return (
    CATALOG_GENRES.find((item) => item.id === genre)?.label ?? 'Semua Genre'
  );
}
