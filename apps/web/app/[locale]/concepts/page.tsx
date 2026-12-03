'use client';

import { useConceptsApi } from '@allah-com/api-client';
import { apiClient } from '../../../src/lib/api-client';

export default function ConceptsPage() {
  const { useConcepts } = useConceptsApi(apiClient);
  const { data, isLoading, error } = useConcepts({ limit: 50 });

  if (isLoading) return <p>Loading concepts…</p>;
  if (error) return <p role="alert">Failed to load concepts.</p>;

  return (
    <section>
      <h1>Concepts</h1>
      <ul>
        {(data?.items ?? []).map((item) => (
          <li key={item.publicId}>{item.slug ?? item.publicId}</li>
        ))}
      </ul>
    </section>
  );
}
