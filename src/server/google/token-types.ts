import 'server-only';

export type GoogleTokenSet = {
  accessToken: string | null;
  refreshToken: string;
  tokenType: string | null;
  scope: string;
  expiresAtMs: number | null;
  ownerEmail: string | null;
};

export type StoredGoogleToken = GoogleTokenSet & {
  version: 1;
  obtainedAtMs: number;
};

export class GoogleTokenStoreError extends Error {
  constructor(code: string) {
    super(code);
    this.name = 'GoogleTokenStoreError';
  }
}
