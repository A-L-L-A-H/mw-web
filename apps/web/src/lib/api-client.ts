import { createApiClient } from '@allah-com/api-client';

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8787';

export const apiClient = createApiClient({
  baseUrl,
  onUnauthorized: () => {
    if (typeof window !== 'undefined') {
      window.location.assign('/auth/login');
    }
  },
});
