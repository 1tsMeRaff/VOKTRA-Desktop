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
