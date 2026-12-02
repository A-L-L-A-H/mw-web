import type { PersistencePort } from '@allah-com/ports';
import { assertOntologyInvariant, findCycle, type OntologyGraph } from '@allah-com/domain';

export class OntologyService {
  constructor(private readonly persistence: PersistencePort) {}

  async validateStoredGraph(): Promise<{ readonly terms: number; readonly hasCycle: boolean }> {
    const page = await this.persistence.repositories.ontologies.list({ limit: 1000 });
    const graph = { terms: page.items, relations: [] } as OntologyGraph;
    assertOntologyInvariant(graph);
    return { terms: graph.terms.length, hasCycle: findCycle(graph) !== null };
  }
}
