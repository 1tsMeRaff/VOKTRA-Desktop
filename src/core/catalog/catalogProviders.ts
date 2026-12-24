export const AUDIUS_ID_PREFIX = 'audius:';
export const JAMENDO_ID_PREFIX = 'jamendo:';

export type ExternalCatalogProviderName = 'Audius' | 'Jamendo';

export function getExternalProviderName(
  id: string,
): ExternalCatalogProviderName | null {
  if (id.startsWith(AUDIUS_ID_PREFIX)) {
    return 'Audius';
  }
  if (id.startsWith(JAMENDO_ID_PREFIX)) {
    return 'Jamendo';
  }
  return null;
}

export function isExternalCatalogId(id: string): boolean {
  return getExternalProviderName(id) !== null;
}
