import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

// ============================================================================
// Base schemas
// ============================================================================

export const uuidSchema = z.string().uuid();
export const localeSchema = z.enum(['id', 'en', 'ar']);
export const statusSchema = z.enum(['draft', 'published', 'archived']);
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
});

// ============================================================================
// Concept schemas
// ============================================================================

export const conceptCreateSchema = z.object({
  publicId: uuidSchema.optional(),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  locale: localeSchema,
  status: statusSchema.default('draft'),
  labels: z.record(z.string()).default({}),
  summary: z.record(z.string()).optional(),
  ontologyId: uuidSchema.optional(),
});

export const conceptUpdateSchema = conceptCreateSchema.partial().omit({ publicId: true });

export const conceptListQuerySchema = paginationSchema.extend({
  locale: localeSchema.optional(),
  status: statusSchema.optional(),
  ontologyId: uuidSchema.optional(),
});

export const conceptResponseSchema = conceptCreateSchema.extend({
  publicId: uuidSchema,
  providerId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const conceptPageSchema = z.object({
  items: z.array(conceptResponseSchema),
  nextCursor: z.string().nullable(),
});

// ============================================================================
// Ontology schemas
// ============================================================================

export const ontologyCreateSchema = z.object({
  publicId: uuidSchema.optional(),
  locale: localeSchema,
  title: z.string().min(1).max(500),
  description: z.string().optional(),
});

export const ontologyUpdateSchema = ontologyCreateSchema.partial().omit({ publicId: true });

export const ontologyListQuerySchema = paginationSchema.extend({
  locale: localeSchema.optional(),
});

export const ontologyResponseSchema = ontologyCreateSchema.extend({
  publicId: uuidSchema,
  providerId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const ontologyPageSchema = z.object({
  items: z.array(ontologyResponseSchema),
  nextCursor: z.string().nullable(),
});

// Graph schemas
export const graphNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(['ontology', 'taxonomy', 'concept', 'relationship']),
  data: z.record(z.unknown()),
});

export const graphEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  type: z.string(),
  label: z.string().optional(),
});

export const graphResponseSchema = z.object({
  nodes: z.array(graphNodeSchema),
  edges: z.array(graphEdgeSchema),
});

export const graphQuerySchema = z.object({
  depth: z.coerce.number().int().min(0).max(5).default(2),
});

// ============================================================================
// Research schemas
// ============================================================================

export const researchTypeSchema = z.enum(['claim', 'interpretation', 'hypothesis', 'conclusion']);
export const researchStatusSchema = z.enum(['proposed', 'testing', 'supported', 'rejected', 'draft', 'published', 'archived']);

export const researchCreateSchema = z.object({
  publicId: uuidSchema.optional(),
  locale: localeSchema,
  type: researchTypeSchema,
  statement: z.string().min(1),
  status: researchStatusSchema.default('proposed'),
  sourceId: uuidSchema.optional(),
  claimId: uuidSchema.optional(),
  projectId: uuidSchema.optional(),
});

export const researchUpdateSchema = researchCreateSchema.partial().omit({ publicId: true });

export const researchListQuerySchema = paginationSchema.extend({
  locale: localeSchema.optional(),
  type: researchTypeSchema.optional(),
  status: researchStatusSchema.optional(),
});

export const researchResponseSchema = researchCreateSchema.extend({
  publicId: uuidSchema,
  providerId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const researchPageSchema = z.object({
  items: z.array(researchResponseSchema),
  nextCursor: z.string().nullable(),
});

// ============================================================================
// Document schemas
// ============================================================================

export const documentFormatSchema = z.enum(['markdown', 'html', 'plain']);
export const documentStatusSchema = z.enum(['draft', 'review', 'published', 'archived']);
export const workflowActionSchema = z.enum(['submit_review', 'approve', 'reject', 'schedule', 'publish', 'archive']);

export const documentCreateSchema = z.object({
  publicId: uuidSchema.optional(),
  locale: localeSchema,
  title: z.string().min(1).max(500),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  content: z.any(), // TipTap JSON
  format: documentFormatSchema.default('markdown'),
  status: documentStatusSchema.default('draft'),
  authorPublicId: z.string().optional(),
  publishedAt: z.string().datetime().optional(),
  tags: z.array(z.string()).optional(),
});

export const documentUpdateSchema = documentCreateSchema.partial().omit({ publicId: true });

export const documentListQuerySchema = paginationSchema.extend({
  locale: localeSchema.optional(),
  status: documentStatusSchema.optional(),
  authorPublicId: z.string().optional(),
});

export const documentResponseSchema = documentCreateSchema.extend({
  publicId: uuidSchema,
  providerId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const documentPageSchema = z.object({
  items: z.array(documentResponseSchema),
  nextCursor: z.string().nullable(),
});

export const workflowActionRequestSchema = z.object({
  action: workflowActionSchema,
  scheduledAt: z.string().datetime().optional(),
  reviewNote: z.string().min(1).max(1000).optional(),
  reviewAssignee: z.string().optional(),
});

export const scheduleRequestSchema = z.object({
  publishAt: z.string().datetime(),
  action: z.enum(['publish', 'unpublish', 'archive']),
});

export const rollbackRequestSchema = z.object({
  targetVersion: z.number().int().min(1),
});

// Revision schemas
export const documentRevisionSchema = z.object({
  publicId: uuidSchema,
  documentPublicId: uuidSchema,
  version: z.number().int().min(1),
  previousState: z.record(z.unknown()).nullable(),
  newState: z.record(z.unknown()),
  rationale: z.string().nullable(),
  actorPublicId: z.string(),
  createdAt: z.string().datetime(),
});

export const documentRevisionCreateSchema = z.object({
  previousState: z.record(z.unknown()).optional().nullable(),
  newState: z.record(z.unknown()),
  rationale: z.string().optional(),
});

export const documentRevisionListQuerySchema = paginationSchema.extend({
  documentPublicId: uuidSchema.optional(),
});

// ============================================================================
// Auth schemas
// ============================================================================

export const signupRequestSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(200).optional(),
  password: z.string().min(8).max(128),
  locale: localeSchema.default('id'),
});

export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const refreshRequestSchema = z.object({
  refreshToken: z.string().optional(),
});

export const authResponseSchema = z.object({
  userId: z.string(),
  email: z.string().email().optional(),
  expiresAt: z.string().datetime(),
});

export const meResponseSchema = z.object({
  userId: z.string(),
  expiresAt: z.string().datetime(),
  roles: z.array(z.string()).default([]),
});

export const errorResponseSchema = z.object({
  error: z.string(),
  code: z.string().optional(),
});

// ============================================================================
// Health schema
// ============================================================================

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string(),
  version: z.string(),
  timestamp: z.string().datetime(),
  persistence: z.object({
    status: z.enum(['ok', 'degraded', 'unconfigured']),
    provider: z.string(),
    latencyMs: z.number().optional(),
  }),
});

// ============================================================================
// Collection list schema (legacy)
// ============================================================================

export const collectionListQuerySchema = paginationSchema.extend({
  locale: localeSchema.optional(),
});

export const collectionItemSchema = z.record(z.unknown());
export const collectionPageSchema = z.object({
  items: z.array(collectionItemSchema),
  nextCursor: z.string().nullable(),
});