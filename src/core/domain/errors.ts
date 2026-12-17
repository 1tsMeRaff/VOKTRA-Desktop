export class DomainError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class DomainValidationError extends DomainError {
  readonly field: string;

  constructor(field: string, message: string, code = 'VALIDATION_ERROR') {
    super(code, message);
    this.field = field;
  }
}

export class AuthError extends DomainError {
  readonly status: number;

  constructor(message: string, code = 'UNAUTHORIZED', status = 401) {
    super(code, message);
    this.status = status;
  }
}

export class NetworkError extends DomainError {
  readonly status?: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status?: number, details?: unknown) {
    super(code, message);
    this.status = status;
    this.details = details;
  }
}

export class ApiDomainError extends DomainError {
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status: number, details?: unknown) {
    super(code, message);
    this.status = status;
    this.details = details;
  }
}
