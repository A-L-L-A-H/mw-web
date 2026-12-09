'use client';

import { useConceptsApi } from '@allah-com/api-client';
import { Alert, Card } from '@moonwitness/ui';
import { apiClient } from '../../../src/lib/api-client';

export default function ConceptsPage() {
  const { useConcepts } = useConceptsApi(apiClient);
  const { data, isLoading, error } = useConcepts({ limit: 50 });

  if (isLoading) return (
    <section id="main"><h1>Concepts</h1><p>Loading concepts…</p></section>
  );
  if (error) return (
    <section id="main"><h1>Concepts</h1><Alert variant="destructive" role="alert">Failed to load concepts.</Alert></section>
  );

  return (
    <section id="main">
      <h1>Concepts</h1>
      {(data?.items ?? []).map((item) => (
        <Card key={item.publicId}>
          {item.slug ?? item.publicId}
        </Card>
      ))}
    </section>
  );
}
