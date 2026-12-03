import { z } from 'zod';
import * as schemas from './schemas';
import { extendZodWithOpenApi, OpenApiGeneratorV31, OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();

// Register only the top-level schemas actually referenced in paths
// Avoid registering base schemas (uuidSchema, localeSchema, etc.) which cause metadata issues
const topLevelSchemas = [
  ['HealthResponseSchema', schemas.healthResponseSchema],
  ['SignupRequestSchema', schemas.signupRequestSchema],
  ['LoginRequestSchema', schemas.loginRequestSchema],
  ['RefreshRequestSchema', schemas.refreshRequestSchema],
  ['AuthResponseSchema', schemas.authResponseSchema],
  ['MeResponseSchema', schemas.meResponseSchema],
  ['ErrorResponseSchema', schemas.errorResponseSchema],
  ['ConceptCreateSchema', schemas.conceptCreateSchema],
  ['ConceptUpdateSchema', schemas.conceptUpdateSchema],
  ['ConceptResponseSchema', schemas.conceptResponseSchema],
  ['ConceptPageSchema', schemas.conceptPageSchema],
  ['OntologyCreateSchema', schemas.ontologyCreateSchema],
  ['OntologyUpdateSchema', schemas.ontologyUpdateSchema],
  ['OntologyResponseSchema', schemas.ontologyResponseSchema],
  ['OntologyPageSchema', schemas.ontologyPageSchema],
  ['GraphResponseSchema', schemas.graphResponseSchema],
  ['ResearchCreateSchema', schemas.researchCreateSchema],
  ['ResearchUpdateSchema', schemas.researchUpdateSchema],
  ['ResearchResponseSchema', schemas.researchResponseSchema],
  ['ResearchPageSchema', schemas.researchPageSchema],
  ['DocumentCreateSchema', schemas.documentCreateSchema],
  ['DocumentUpdateSchema', schemas.documentUpdateSchema],
  ['DocumentResponseSchema', schemas.documentResponseSchema],
  ['DocumentPageSchema', schemas.documentPageSchema],
  ['WorkflowActionRequestSchema', schemas.workflowActionRequestSchema],
  ['ScheduleRequestSchema', schemas.scheduleRequestSchema],
  ['RollbackRequestSchema', schemas.rollbackRequestSchema],
  ['CollectionPageSchema', schemas.collectionPageSchema],
] as const;

for (const [name, schema] of topLevelSchemas) {
  registry.register(name, schema);
}
const generator = new OpenApiGeneratorV31(registry.definitions);

export function generateOpenApiSpec(): object {
  const components = generator.generateComponents();

  return {
    openapi: '3.1.0',
    info: {
      title: 'A-L-L-A-H / mw-web API',
      version: '0.1.0',
      description: 'API for ontology, research, document management and authentication',
      contact: {
        name: 'A-L-L-A-H Team',
      },
    },
    servers: [
      {
        url: 'http://localhost:8787',
        description: 'Development server',
      },
      {
        url: 'https://api.example.com',
        description: 'Production server',
      },
    ],
    components,
    paths: {
      '/health': {
        get: {
          summary: 'Health check',
          operationId: 'healthCheck',
          tags: ['System'],
          responses: {
            '200': {
              description: 'Service is healthy',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HealthResponseSchema' },
                },
              },
            },
          },
        },
      },
      '/v1/auth/signup': {
        post: {
          summary: 'Register new user',
          operationId: 'signup',
          tags: ['Auth'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SignupRequestSchema' },
              },
            },
          },
          responses: {
            '201': {
              description: 'User created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponseSchema' },
                },
              },
            },
            '400': {
              description: 'Validation error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponseSchema' },
                },
              },
            },
            '409': {
              description: 'User already exists',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponseSchema' },
                },
              },
            },
          },
        },
      },
      '/v1/auth/login': {
        post: {
          summary: 'Login with email/password',
          operationId: 'login',
          tags: ['Auth'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginRequestSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Login successful',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponseSchema' },
                },
              },
            },
            '401': {
              description: 'Invalid credentials',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponseSchema' },
                },
              },
            },
          },
        },
      },
      '/v1/auth/logout': {
        post: {
          summary: 'Logout current session',
          operationId: 'logout',
          tags: ['Auth'],
          responses: {
            '200': {
              description: 'Logged out',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
                },
              },
            },
          },
        },
      },
      '/v1/auth/me': {
        get: {
          summary: 'Get current session',
          operationId: 'getMe',
          tags: ['Auth'],
          security: [{ cookieAuth: [] }],
          responses: {
            '200': {
              description: 'Current session',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/MeResponseSchema' },
                },
              },
            },
            '401': {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponseSchema' },
                },
              },
            },
          },
        },
      },
      '/v1/auth/refresh': {
        post: {
          summary: 'Refresh session token',
          operationId: 'refreshSession',
          tags: ['Auth'],
          requestBody: {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RefreshRequestSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Token refreshed',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponseSchema' },
                },
              },
            },
            '401': {
              description: 'Invalid or expired session',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponseSchema' },
                },
              },
            },
          },
        },
      },
      '/v1/concepts': {
        get: {
          summary: 'List concepts',
          operationId: 'listConcepts',
          tags: ['Concepts'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200, default: 50 } },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            { name: 'locale', in: 'query', schema: { type: 'string', enum: ['id', 'en', 'ar'] } },
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['draft', 'published', 'archived'] } },
            { name: 'ontologyId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Paginated list of concepts',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ConceptPageSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden' },
          },
        },
        post: {
          summary: 'Create concept',
          operationId: 'createConcept',
          tags: ['Concepts'],
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ConceptCreateSchema' },
              },
            },
          },
          responses: {
            '201': {
              description: 'Concept created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ConceptResponseSchema' },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires ontology.concept.create permission' },
            '409': { description: 'Conflict - duplicate publicId or slug' },
          },
        },
      },
      '/v1/concepts/{publicId}': {
        get: {
          summary: 'Get concept by publicId',
          operationId: 'getConcept',
          tags: ['Concepts'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Concept found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ConceptResponseSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Not found' },
          },
        },
        patch: {
          summary: 'Update concept',
          operationId: 'updateConcept',
          tags: ['Concepts'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ConceptUpdateSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Concept updated',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ConceptResponseSchema' },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires ontology.concept.update permission' },
            '404': { description: 'Not found' },
          },
        },
        delete: {
          summary: 'Delete concept',
          operationId: 'deleteConcept',
          tags: ['Concepts'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Concept deleted',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires ontology.concept.delete permission' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/v1/ontologies': {
        get: {
          summary: 'List ontologies',
          operationId: 'listOntologies',
          tags: ['Ontologies'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200, default: 50 } },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            { name: 'locale', in: 'query', schema: { type: 'string', enum: ['id', 'en', 'ar'] } },
          ],
          responses: {
            '200': {
              description: 'Paginated list of ontologies',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/OntologyPageSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden' },
          },
        },
        post: {
          summary: 'Create ontology',
          operationId: 'createOntology',
          tags: ['Ontologies'],
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OntologyCreateSchema' },
              },
            },
          },
          responses: {
            '201': {
              description: 'Ontology created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/OntologyResponseSchema' },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires ontology.create permission' },
          },
        },
      },
      '/v1/ontologies/{publicId}': {
        get: {
          summary: 'Get ontology by publicId',
          operationId: 'getOntology',
          tags: ['Ontologies'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Ontology found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/OntologyResponseSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Not found' },
          },
        },
        patch: {
          summary: 'Update ontology',
          operationId: 'updateOntology',
          tags: ['Ontologies'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/OntologyUpdateSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Ontology updated',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/OntologyResponseSchema' },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires ontology.update permission' },
            '404': { description: 'Not found' },
          },
        },
        delete: {
          summary: 'Delete ontology',
          operationId: 'deleteOntology',
          tags: ['Ontologies'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Ontology deleted',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires ontology.delete permission' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/v1/ontologies/{publicId}/graph': {
        get: {
          summary: 'Get ontology graph for visualization',
          operationId: 'getOntologyGraph',
          tags: ['Ontologies'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'depth', in: 'query', schema: { type: 'integer', minimum: 0, maximum: 5, default: 2 } },
          ],
          responses: {
            '200': {
              description: 'Graph data for visualization',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/GraphResponseSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/v1/research': {
        get: {
          summary: 'List research items',
          operationId: 'listResearch',
          tags: ['Research'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200, default: 50 } },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            { name: 'locale', in: 'query', schema: { type: 'string', enum: ['id', 'en', 'ar'] } },
            { name: 'type', in: 'query', schema: { type: 'string', enum: ['claim', 'interpretation', 'hypothesis', 'conclusion'] } },
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['proposed', 'testing', 'supported', 'rejected', 'draft', 'published', 'archived'] } },
          ],
          responses: {
            '200': {
              description: 'Paginated list of research items',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ResearchPageSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden' },
          },
        },
        post: {
          summary: 'Create research item',
          operationId: 'createResearch',
          tags: ['Research'],
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ResearchCreateSchema' },
              },
            },
          },
          responses: {
            '201': {
              description: 'Research item created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ResearchResponseSchema' },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires research.create permission' },
          },
        },
      },
      '/v1/research/{publicId}': {
        get: {
          summary: 'Get research item by publicId',
          operationId: 'getResearch',
          tags: ['Research'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Research item found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ResearchResponseSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Not found' },
          },
        },
        patch: {
          summary: 'Update research item',
          operationId: 'updateResearch',
          tags: ['Research'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ResearchUpdateSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Research item updated',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ResearchResponseSchema' },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires research.update permission' },
            '404': { description: 'Not found' },
          },
        },
        delete: {
          summary: 'Delete research item',
          operationId: 'deleteResearch',
          tags: ['Research'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Research item deleted',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires research.delete permission' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/v1/documents': {
        get: {
          summary: 'List documents',
          operationId: 'listDocuments',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200, default: 50 } },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            { name: 'locale', in: 'query', schema: { type: 'string', enum: ['id', 'en', 'ar'] } },
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['draft', 'review', 'published', 'archived'] } },
            { name: 'authorPublicId', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            '200': {
              description: 'Paginated list of documents',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DocumentPageSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden' },
          },
        },
        post: {
          summary: 'Create document',
          operationId: 'createDocument',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/DocumentCreateSchema' },
              },
            },
          },
          responses: {
            '201': {
              description: 'Document created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DocumentResponseSchema' },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires document.create permission' },
          },
        },
      },
      '/v1/documents/{publicId}': {
        get: {
          summary: 'Get document by publicId',
          operationId: 'getDocument',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Document found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DocumentResponseSchema' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Not found' },
          },
        },
        patch: {
          summary: 'Update document',
          operationId: 'updateDocument',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/DocumentUpdateSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Document updated',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DocumentResponseSchema' },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires document.update permission' },
            '404': { description: 'Not found' },
          },
        },
        delete: {
          summary: 'Delete document',
          operationId: 'deleteDocument',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': {
              description: 'Document deleted',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires document.delete permission' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/v1/documents/{publicId}/workflow': {
        post: {
          summary: 'Execute workflow action on document',
          operationId: 'documentWorkflow',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/WorkflowActionRequestSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Workflow action queued',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { action: { type: 'string' }, documentId: { type: 'string', format: 'uuid' }, status: { type: 'string' } } },
                },
              },
            },
            '400': { description: 'Validation error' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires document.workflow permission' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/v1/documents/{publicId}/schedule': {
        post: {
          summary: 'Schedule document publishing',
          operationId: 'scheduleDocument',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ScheduleRequestSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Document scheduled',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { scheduled: { type: 'boolean' }, documentId: { type: 'string', format: 'uuid' }, publishAt: { type: 'string', format: 'date-time' }, action: { type: 'string' } } },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires EDITOR or ADMIN role' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/v1/documents/{publicId}/rollback': {
        post: {
          summary: 'Rollback document to revision',
          operationId: 'rollbackDocument',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RollbackRequestSchema' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Document rolled back',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { rolledBack: { type: 'boolean' }, documentId: { type: 'string', format: 'uuid' }, targetVersion: { type: 'integer' } } },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires EDITOR or ADMIN role' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/v1/documents/{publicId}/export': {
        get: {
          summary: 'Export document',
          operationId: 'exportDocument',
          tags: ['Documents'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'publicId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'format', in: 'query', schema: { type: 'string', enum: ['pdf', 'md', 'html', 'epub'] } },
          ],
          responses: {
            '200': {
              description: 'Document export',
              content: {
                'application/json': {
                  schema: { type: 'object', properties: { format: { type: 'string' }, documentId: { type: 'string', format: 'uuid' }, content: { type: 'string' } } },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Not found' },
          },
        },
      },
      // Legacy routes
      '/api/collections/{collection}': {
        get: {
          summary: 'List collection items (legacy)',
          operationId: 'listCollection',
          tags: ['Legacy'],
          security: [{ cookieAuth: [] }],
          parameters: [
            { name: 'collection', in: 'path', required: true, schema: { type: 'string', enum: ['concepts', 'ontologies', 'sources', 'research_claims', 'member_profiles'] } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200, default: 50 } },
            { name: 'locale', in: 'query', schema: { type: 'string', enum: ['id', 'en', 'ar'] } },
          ],
          responses: {
            '200': {
              description: 'Paginated collection items',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CollectionPageSchema' },
                },
              },
            },
            '400': { description: 'Unsupported locale' },
            '404': { description: 'Unknown collection' },
          },
        },
      },
      '/api/concepts': {
        post: {
          summary: 'Create concept (legacy)',
          operationId: 'createConceptLegacy',
          tags: ['Legacy'],
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', additionalProperties: true },
              },
            },
          },
          responses: {
            '201': { description: 'Concept created' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - requires ontology.concept.create permission' },
          },
        },
      },
    },
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'allah-com_session',
      },
    },
    security: [{ cookieAuth: [] }],
  };
}

export function writeOpenApiSpec(outputPath: string): void {
  const spec = generateOpenApiSpec();
  const json = JSON.stringify(spec, null, 2);
  // In a real implementation, this would write to file
  console.log('OpenAPI spec generated. To write to file, use:');
  console.log(`echo '${json}' > ${outputPath}`);
}

// CLI entry point
if (import.meta.main) {
  const spec = generateOpenApiSpec();
  console.log(JSON.stringify(spec, null, 2));
}