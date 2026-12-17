export interface ApiErrorPayload {
  readonly code: string;
  readonly message: string;
  readonly details?: unknown;
}

export interface ApiMeta {
  readonly page?: number;
  readonly limit?: number;
  readonly total?: number;
}

export interface ApiResponse<T> {
  readonly success: boolean;
  readonly data: T | null;
  readonly meta: ApiMeta | null;
  readonly error: ApiErrorPayload | null;
}
