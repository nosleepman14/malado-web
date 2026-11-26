export function getPublicApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
  return raw.replace(/\/+$/, '');
}

export function getServerApiBaseUrl(): string {
  const raw =
    process.env.INTERNAL_API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:3000/api/v1';
  return raw.replace(/\/+$/, '');
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3001';
  return raw.replace(/\/+$/, '');
}

export function isWelcomeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_WELCOME_ENABLED !== 'false';
}
