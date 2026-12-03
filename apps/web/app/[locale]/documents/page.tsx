'use client';

import { useDocumentsApi } from '@allah-com/api-client';
import { apiClient } from '../../../src/lib/api-client';

export default function DocumentsPage() {
  const { useDocuments } = useDocumentsApi(apiClient);
  const { data, isLoading, error } = useDocuments({ limit: 50 });

  if (isLoading) return <p>Loading documents…</p>;
  if (error) return <p role="alert">Failed to load documents.</p>;

  return (
    <section>
      <h1>Documents</h1>
      <ul>
        {(data?.items ?? []).map((item) => (
          <li key={item.publicId}>{item.title ?? item.publicId}</li>
        ))}
      </ul>
    </section>
  );
}
