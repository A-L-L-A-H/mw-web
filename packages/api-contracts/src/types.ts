import type { z } from 'zod';
import type * as schemas from './schemas';

// ============================================================================
// Exported types from schemas
// ============================================================================

export type UUID = z.infer<typeof schemas.uuidSchema>;
export type Locale = z.infer<typeof schemas.localeSchema>;
export type Status = z.infer<typeof schemas.statusSchema>;
export type PaginationParams = z.infer<typeof schemas.paginationSchema>;

// Concept types
export type ConceptCreate = z.infer<typeof schemas.conceptCreateSchema>;
export type ConceptUpdate = z.infer<typeof schemas.conceptUpdateSchema>;
export type ConceptListQuery = z.infer<typeof schemas.conceptListQuerySchema>;
export type ConceptResponse = z.infer<typeof schemas.conceptResponseSchema>;
export type ConceptPage = z.infer<typeof schemas.conceptPageSchema>;

// Ontology types
export type OntologyCreate = z.infer<typeof schemas.ontologyCreateSchema>;
export type OntologyUpdate = z.infer<typeof schemas.ontologyUpdateSchema>;
export type OntologyListQuery = z.infer<typeof schemas.ontologyListQuerySchema>;
export type OntologyResponse = z.infer<typeof schemas.ontologyResponseSchema>;
export type OntologyPage = z.infer<typeof schemas.ontologyPageSchema>;
export type GraphNode = z.infer<typeof schemas.graphNodeSchema>;
export type GraphEdge = z.infer<typeof schemas.graphEdgeSchema>;
export type GraphResponse = z.infer<typeof schemas.graphResponseSchema>;
export type GraphQuery = z.infer<typeof schemas.graphQuerySchema>;

// Research types
export type ResearchType = z.infer<typeof schemas.researchTypeSchema>;
export type ResearchStatus = z.infer<typeof schemas.researchStatusSchema>;
export type ResearchCreate = z.infer<typeof schemas.researchCreateSchema>;
export type ResearchUpdate = z.infer<typeof schemas.researchUpdateSchema>;
export type ResearchListQuery = z.infer<typeof schemas.researchListQuerySchema>;
export type ResearchResponse = z.infer<typeof schemas.researchResponseSchema>;
export type ResearchPage = z.infer<typeof schemas.researchPageSchema>;

// Document types
export type DocumentFormat = z.infer<typeof schemas.documentFormatSchema>;
export type DocumentStatus = z.infer<typeof schemas.documentStatusSchema>;
export type WorkflowAction = z.infer<typeof schemas.workflowActionSchema>;
export type DocumentCreate = z.infer<typeof schemas.documentCreateSchema>;
export type DocumentUpdate = z.infer<typeof schemas.documentUpdateSchema>;
export type DocumentListQuery = z.infer<typeof schemas.documentListQuerySchema>;
export type DocumentResponse = z.infer<typeof schemas.documentResponseSchema>;
export type DocumentPage = z.infer<typeof schemas.documentPageSchema>;
export type WorkflowActionRequest = z.infer<typeof schemas.workflowActionRequestSchema>;
export type ScheduleRequest = z.infer<typeof schemas.scheduleRequestSchema>;
export type RollbackRequest = z.infer<typeof schemas.rollbackRequestSchema>;

export type DocumentRevision = z.infer<typeof schemas.documentRevisionSchema>;
export type DocumentRevisionCreate = z.infer<typeof schemas.documentRevisionCreateSchema>;
export type DocumentRevisionListQuery = z.infer<typeof schemas.documentRevisionListQuerySchema>;

// Auth types
export type SignupRequest = z.infer<typeof schemas.signupRequestSchema>;
export type LoginRequest = z.infer<typeof schemas.loginRequestSchema>;
export type RefreshRequest = z.infer<typeof schemas.refreshRequestSchema>;
export type AuthResponse = z.infer<typeof schemas.authResponseSchema>;
export type MeResponse = z.infer<typeof schemas.meResponseSchema>;
export type ErrorResponse = z.infer<typeof schemas.errorResponseSchema>;

// Health types
export type HealthResponse = z.infer<typeof schemas.healthResponseSchema>;

// Collection types (legacy)
export type CollectionListQuery = z.infer<typeof schemas.collectionListQuerySchema>;
export type CollectionItem = z.infer<typeof schemas.collectionItemSchema>;
export type CollectionPage = z.infer<typeof schemas.collectionPageSchema>;

// ============================================================================
// API endpoint parameter types
// ============================================================================

export interface ConceptParams {
  publicId: UUID;
}

export interface OntologyParams {
  publicId: UUID;
}

export interface ResearchParams {
  publicId: UUID;
}

export interface DocumentParams {
  publicId: UUID;
}

export interface OAuthParams {
  provider: 'google' | 'github';
}

// ============================================================================
// API response wrapper
// ============================================================================

export interface ApiResponse<T> {
  data: T;
  meta?: {
    timestamp: string;
    requestId: string;
  };
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}