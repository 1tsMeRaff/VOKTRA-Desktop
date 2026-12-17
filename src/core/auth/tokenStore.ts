import type { ITokenStore } from '../contracts/auth.contracts';

export class InMemoryTokenStore implements ITokenStore {
  private accessToken: string | null = null;

  getAccessToken(): string | null {
    return this.accessToken;
  }

  setAccessToken(token: string): void {
    this.accessToken = token;
  }

  clear(): void {
    this.accessToken = null;
  }
}
