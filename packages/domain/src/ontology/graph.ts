import { assertOntologyInvariant, findCycle, type OntologyGraph } from './index';

export function validateGraph(graph: OntologyGraph): { ok: boolean; cycle: readonly string[] | null } {
  assertOntologyInvariant(graph);
  return { ok: true, cycle: findCycle(graph) };
}
