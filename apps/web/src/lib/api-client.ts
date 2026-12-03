import { createApiClient } from '@allah-com/api-client';

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? '';
const internalUrl = process.env.API_URL_INTERNAL ?? '';

export const apiClient = createApiClient({
  baseUrl: baseUrl || (typeof window !== 'undefined' ? window.location.origin : internalUrl || 'http://127.0.0.1:8787'),
  onUnauthorized: () => {
    if (typeof window !== 'undefined') {
      window.location.assign('/auth/login');
    }
  },
});
