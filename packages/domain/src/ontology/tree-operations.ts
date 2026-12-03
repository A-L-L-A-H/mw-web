import type { PublicId } from '../shared/public-id';
import type { TaxonomyNode } from './entities';

/** Nested tree JSON used for taxonomy import */
export interface TaxonomyImportNode {
  readonly name: string;
  readonly description?: string;
  readonly children?: readonly TaxonomyImportNode[];
}

export interface TaxonomyImportDocument {
  readonly ontologyId: PublicId;
  readonly roots: readonly TaxonomyImportNode[];
}

/** Nested tree JSON produced by export */
export interface TaxonomyExportNode {
  readonly publicId: PublicId;
  readonly name: string;
  readonly description: string;
  readonly sortOrder: number;
  readonly children: readonly TaxonomyExportNode[];
}

export interface TaxonomyExport {
  readonly ontologyId: PublicId;
  readonly exportedAt: string;
  readonly roots: readonly TaxonomyExportNode[];
}

/** One create operation in pre-order, parent before children */
export interface TaxonomyImportPlanEntry {
  readonly key: string;
  readonly parentKey: string | null;
  readonly name: string;
  readonly description: string;
  readonly sortOrder: number;
}

function sortByOrder(nodes: readonly TaxonomyNode[]): TaxonomyNode[] {
  return [...nodes].sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Collects all descendants of a node (any depth) from a flat node list. */
export function collectDescendants(nodes: readonly TaxonomyNode[], nodeId: PublicId): TaxonomyNode[] {
  const result: TaxonomyNode[] = [];
  const queue: PublicId[] = [nodeId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const node of nodes) {
      if (node.parentId === current) {
        result.push(node);
        queue.push(node.publicId);
      }
    }
  }
  return result;
}

/** True when nodeId sits below ancestorId in the tree. */
export function isDescendantOf(nodes: readonly TaxonomyNode[], nodeId: PublicId, ancestorId: PublicId): boolean {
  let current: TaxonomyNode | undefined = nodes.find((n) => n.publicId === nodeId);
  while (current?.parentId) {
    if (current.parentId === ancestorId) return true;
    const parentId: PublicId = current.parentId;
    current = nodes.find((n) => n.publicId === parentId);
  }
  return false;
}

/** Throws if the move would orphan the node, self-parent it, or create a cycle. */
export function validateMove(nodes: readonly TaxonomyNode[], nodeId: PublicId, newParentId: PublicId | null): void {
  const node = nodes.find((n) => n.publicId === nodeId);
  if (!node) throw new Error(`Taxonomy node ${nodeId} not found`);
  if (newParentId === null) return;
  if (newParentId === nodeId) throw new Error('Cannot move node: a node cannot be its own parent');
  if (!nodes.some((n) => n.publicId === newParentId)) throw new Error(`Taxonomy parent ${newParentId} not found`);
  if (isDescendantOf(nodes, newParentId, nodeId)) throw new Error('Cannot move node: would create cycle');
}

/** Pure move: returns a new node list with parent and sort order updated. */
export function applyMove(
  nodes: readonly TaxonomyNode[],
  nodeId: PublicId,
  newParentId: PublicId | null,
  index: number,
): TaxonomyNode[] {
  validateMove(nodes, nodeId, newParentId);
  return nodes.map((n) => (n.publicId === nodeId ? { ...n, parentId: newParentId, sortOrder: index } : n));
}

/** Pure reorder: assigns sortOrder by the given child order. */
export function applyReorder(
  nodes: readonly TaxonomyNode[],
  parentId: PublicId,
  orderedChildIds: readonly PublicId[],
): TaxonomyNode[] {
  const childIds = new Set(nodes.filter((n) => n.parentId === parentId).map((n) => n.publicId));
  for (const id of orderedChildIds) {
    if (!childIds.has(id)) throw new Error(`Node ${id} is not a child of ${parentId}`);
  }
  const orderIndex = new Map<PublicId, number>(orderedChildIds.map((id, i) => [id, i]));
  return nodes.map((n) => {
    const index = orderIndex.get(n.publicId);
    return index === undefined ? n : { ...n, sortOrder: index };
  });
}

function buildExportNodes(nodes: readonly TaxonomyNode[], parentId: PublicId): TaxonomyExportNode[] {
  return sortByOrder(nodes.filter((n) => n.parentId === parentId)).map((n) => ({
    publicId: n.publicId,
    name: n.name,
    description: n.description,
    sortOrder: n.sortOrder,
    children: buildExportNodes(nodes, n.publicId),
  }));
}

/** Builds a nested export document for a whole ontology or one subtree. */
export function exportTaxonomy(
  nodes: readonly TaxonomyNode[],
  ontologyId: PublicId,
  rootId: PublicId | null = null,
  now: Date = new Date(),
): TaxonomyExport {
  const roots = rootId
    ? nodes.filter((n) => n.publicId === rootId)
    : sortByOrder(nodes.filter((n) => n.parentId === null));
  return {
    ontologyId,
    exportedAt: now.toISOString(),
    roots: roots.map((n) => ({
      publicId: n.publicId,
      name: n.name,
      description: n.description,
      sortOrder: n.sortOrder,
      children: buildExportNodes(nodes, n.publicId),
    })),
  };
}

/**
 * Flattens a nested import document into an ordered creation plan.
 * Entries are emitted pre-order so callers can create parents before children;
 * keys are stable path keys local to the import.
 */
export function importTaxonomy(document: TaxonomyImportDocument): readonly TaxonomyImportPlanEntry[] {
  const plan: TaxonomyImportPlanEntry[] = [];
  const walk = (nodes: readonly TaxonomyImportNode[], parentKey: string | null, pathPrefix: string): void => {
    nodes.forEach((node, index) => {
      if (!node.name.trim()) throw new Error('import node requires a name');
      const key = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      plan.push({ key, parentKey, name: node.name, description: node.description ?? '', sortOrder: index });
      if (node.children && node.children.length > 0) walk(node.children, key, key);
    });
  };
  walk(document.roots, null, '');
  return plan;
}
