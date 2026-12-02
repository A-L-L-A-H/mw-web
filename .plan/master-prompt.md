# A-L-L-A-H.COM — THE LIVING ATLAS
# FINAL ZERO-TO-PLATFORM MASTER EXECUTION
## Modular Multi-App Architecture · Multilingual · Ontology-First · PocketBase-First Universal Adapter

You are an autonomous principal software architect, full-stack engineer, security architect, database architect, product designer, creative director, and technical implementation agent.

Your mission is to build A-L-L-A-H.COM from an empty repository into a complete, functioning MVP with foundations suitable for long-term development.

This is a greenfield implementation.

The repository currently has no application, no apps, no modules, no authentication system, no admin application, no database integration, and no established architecture.

You must create everything from zero.

Do not merely produce a specification or mockup.

You must bootstrap, implement, integrate, run, test, verify, and document the actual system.

The project must use PocketBase as its FIRST persistence provider while maintaining an adapter-based architecture that can support future database and infrastructure providers.

The architecture must separate:

- Applications.
- Product modules.
- Domain models.
- Application services.
- Authentication.
- Authorization.
- Persistence.
- Storage.
- Search.
- Realtime.
- Design system.
- Internationalization.

The approved visual DNA is THE LIVING ATLAS.

The product must be an independent A-L-L-A-H.COM project.

---

# PART 1 — PRODUCT IDENTITY AND PRINCIPLES

Product: A-L-L-A-H.COM

Design identity: THE LIVING ATLAS.

Category:

Multilingual Ontology, Knowledge, Research & Community Platform.

Four primary pillars:

1. ONTOLOGY
2. KNOWLEDGE
3. RESEARCH
4. COMMUNITY

Supporting foundations:

- Identity.
- Governance.
- Administration.
- Discovery.
- Search.
- Knowledge provenance.
- Contribution and curation.

Core philosophy:

Ontology is the structure.
Knowledge is the content.
Research is the investigation.
Community is the participation.
Governance preserves integrity.

This is not a generic SaaS product.

This is not a conventional CMS.

This is not a generic social network.

This is not a multi-world portal.

Build an ontology-first knowledge civilization with contextual community participation.

All modules must be independently organized and connected through explicit domain relationships.

---

# PART 2 — APPLICATION STRATEGY

Create multiple actual applications inside the monorepo.

Do not leave the apps directory empty.

Initial deployable applications:

## APP 01 — WEB

Path: apps/web

Technology: Next.js App Router, React, TypeScript.

Responsibilities:

- Public A-L-L-A-H.COM website.
- Editorial homepage.
- Knowledge discovery.
- Ontology explorer UI.
- Knowledge library UI.
- Research UI.
- Community UI.
- Authentication screens.
- Member workspace.
- Contributor workspace.
- Research workspace.
- Editorial workspace.
- Protected administration interface.

This is the primary user-facing application.

Separate its route groups, layouts, navigation, modules, and page views.

## APP 02 — API

Path: apps/api

Technology: Bun + Hono + TypeScript.

Responsibilities:

- Central application API.
- Authentication integration.
- Session verification.
- Authorization middleware.
- Domain use cases.
- Ontology API.
- Knowledge API.
- Research API.
- Community API.
- Administration API.
- File operations.
- Search operations.
- Persistence adapter orchestration.

All application data operations must pass through this application boundary.

The web application must never communicate directly with PocketBase.

## POCKETBASE SERVICE

Path: infra/pocketbase

PocketBase is an infrastructure service, not a user-facing application.

Responsibilities:

- First persistence implementation.
- Collection migrations.
- Backend data storage.
- Initial file storage.
- Optional realtime capabilities.

Keep it isolated behind the API and adapter boundary.

## FUTURE APPLICATIONS

Do not create unnecessary empty applications.

Potential future applications:

- apps/worker
- apps/desktop
- apps/mobile
- apps/developer-portal

Only implement them when there is a real requirement.

Do not create apps/admin as a separate deployment in the MVP.

Admin is a separately protected workspace inside apps/web with its own navigation, layout, routes, and API authorization.

Maintain architecture that allows extracting the admin interface later.

---

# PART 3 — OVERALL ARCHITECTURE

Use:

VUEXY-INSPIRED MODULAR APPLICATION ARCHITECTURE
+
DOMAIN-DRIVEN DESIGN
+
HEXAGONAL ARCHITECTURE
+
PORTS AND ADAPTERS

The architecture must have these layers:

1. Application Layer.
2. Product Module Layer.
3. Domain Layer.
4. Application Service Layer.
5. Port and Contract Layer.
6. Infrastructure Adapter Layer.
7. Provider Layer.

Dependency direction:

Applications → Application Services → Domain and Ports → Adapter Implementations → Providers.

The domain must never depend directly on PocketBase.

Application modules must never use PocketBase SDK directly.

Frontend components must never access persistence providers.

Do not allow provider-specific filter expressions, record types, collection names, or authentication tokens to leak into domain logic.

---

# PART 4 — FINAL MONOREPO STRUCTURE

Create the repository from zero using this structure.

a-l-l-a-h-com/
│
├── apps/
│   │
│   ├── web/
│   │   └── src/
│   │       ├── app/
│   │       │   └── [locale]/
│   │       │       ├── (public)/
│   │       │       ├── (auth)/
│   │       │       ├── (member)/
│   │       │       ├── (contributor)/
│   │       │       ├── (research)/
│   │       │       ├── (editorial)/
│   │       │       └── (admin)/
│   │       │
│   │       ├── core/
│   │       │   ├── auth/
│   │       │   ├── authorization/
│   │       │   ├── config/
│   │       │   ├── context/
│   │       │   ├── errors/
│   │       │   ├── i18n/
│   │       │   ├── logging/
│   │       │   ├── metadata/
│   │       │   └── security/
│   │       │
│   │       ├── configs/
│   │       │   ├── app.ts
│   │       │   ├── locales.ts
│   │       │   ├── navigation.ts
│   │       │   ├── themes.ts
│   │       │   ├── permissions.ts
│   │       │   └── features.ts
│   │       │
│   │       ├── layouts/
│   │       │   ├── public/
│   │       │   ├── member/
│   │       │   ├── research/
│   │       │   ├── editorial/
│   │       │   ├── admin/
│   │       │   └── auth/
│   │       │
│   │       ├── navigation/
│   │       │   ├── public/
│   │       │   ├── member/
│   │       │   ├── contributor/
│   │       │   ├── researcher/
│   │       │   ├── editor/
│   │       │   └── admin/
│   │       │
│   │       ├── modules/
│   │       │   ├── atlas/
│   │       │   ├── ontology/
│   │       │   ├── knowledge/
│   │       │   ├── research/
│   │       │   ├── community/
│   │       │   ├── identity/
│   │       │   ├── governance/
│   │       │   ├── moderation/
│   │       │   ├── administration/
│   │       │   └── search/
│   │       │
│   │       ├── shared/
│   │       │   ├── components/
│   │       │   ├── hooks/
│   │       │   ├── providers/
│   │       │   ├── utilities/
│   │       │   └── types/
│   │       │
│   │       └── styles/
│   │           ├── globals.css
│   │           ├── tokens.css
│   │           ├── typography.css
│   │           ├── layouts.css
│   │           └── rtl.css
│   │
│   └── api/
│       └── src/
│           ├── app.ts
│           ├── server.ts
│           ├── config/
│           ├── core/
│           │   ├── auth/
│           │   ├── authorization/
│           │   ├── middleware/
│           │   ├── errors/
│           │   ├── logging/
│           │   ├── security/
│           │   └── request-context/
│           │
│           ├── routes/
│           │   ├── auth/
│           │   ├── public/
│           │   ├── member/
│           │   ├── contributor/
│           │   ├── research/
│           │   ├── editorial/
│           │   └── admin/
│           │
│           ├── modules/
│           │   ├── atlas/
│           │   ├── ontology/
│           │   ├── knowledge/
│           │   ├── research/
│           │   ├── community/
│           │   ├── identity/
│           │   ├── governance/
│           │   ├── moderation/
│           │   └── search/
│           │
│           └── adapters/
│               ├── persistence/
│               ├── identity/
│               ├── storage/
│               ├── search/
│               └── mail/
│
├── packages/
│   │
│   ├── kernel/
│   │   ├── ids/
│   │   ├── dates/
│   │   ├── errors/
│   │   ├── results/
│   │   └── primitives/
│   │
│   ├── domain/
│   │   ├── ontology/
│   │   ├── knowledge/
│   │   ├── research/
│   │   ├── community/
│   │   ├── identity/
│   │   └── governance/
│   │
│   ├── application/
│   │   ├── ontology/
│   │   ├── knowledge/
│   │   ├── research/
│   │   ├── community/
│   │   ├── identity/
│   │   ├── governance/
│   │   └── administration/
│   │
│   ├── ports/
│   │   ├── persistence/
│   │   ├── authentication/
│   │   ├── authorization/
│   │   ├── storage/
│   │   ├── search/
│   │   ├── realtime/
│   │   ├── mail/
│   │   └── observability/
│   │
│   ├── contracts/
│   │   ├── common/
│   │   ├── auth/
│   │   ├── ontology/
│   │   ├── knowledge/
│   │   ├── research/
│   │   ├── community/
│   │   └── admin/
│   │
│   ├── adapters/
│   │   ├── pocketbase-persistence/
│   │   ├── better-auth-pocketbase/
│   │   ├── pocketbase-storage/
│   │   ├── pocketbase-search/
│   │   └── smtp-mail/
│   │
│   ├── design-system/
│   │   ├── tokens/
│   │   ├── primitives/
│   │   ├── editorial/
│   │   ├── patterns/
│   │   ├── themes/
│   │   └── accessibility/
│   │
│   ├── i18n/
│   │   ├── messages/
│   │   ├── routing/
│   │   ├── formatting/
│   │   ├── direction/
│   │   └── content-localization/
│   │
│   └── testkit/
│       ├── fixtures/
│       ├── factories/
│       ├── adapter-contracts/
│       └── helpers/
│
├── infra/
│   ├── pocketbase/
│   │   ├── pb_migrations/
│   │   ├── pb_hooks/
│   │   ├── Dockerfile
│   │   └── README.md
│   │
│   ├── docker/
│   ├── deployment/
│   └── backups/
│
├── messages/
│   ├── id/
│   ├── en/
│   └── ar/
│
├── content/
│   ├── seed/
│   ├── ontology/
│   ├── documents/
│   ├── sources/
│   ├── research/
│   └── translations/
│
├── design/
│   ├── brand/
│   ├── art-direction/
│   ├── typography/
│   ├── artwork/
│   ├── textures/
│   ├── illustrations/
│   └── specifications/
│
├── docs/
│   ├── product/
│   ├── architecture/
│   ├── applications/
│   ├── modules/
│   ├── domain-model/
│   ├── adapters/
│   ├── database/
│   ├── authentication/
│   ├── authorization/
│   ├── security/
│   ├── i18n/
│   ├── design-system/
│   ├── operations/
│   └── roadmap/
│
├── scripts/
├── docker-compose.yml
├── package.json
├── turbo.json
├── tsconfig.json
├── .env.example
└── README.md

This is the target architecture.

Use Bun Workspaces.

Use Turborepo for build orchestration where it adds practical value.

Do not create empty packages without implementations.

Create real packages incrementally.

---

# PART 5 — VUEXY-INSPIRED STRUCTURAL DISCIPLINE

Vuexy is an architectural reference, not a visual template to copy.

Adopt these principles:

1. Central application configuration.
2. Explicit layouts.
3. Central navigation registry.
4. Section and group navigation.
5. Independent page views.
6. Feature-specific components.
7. Shared component primitives.
8. Role-aware navigation.
9. Central permission definitions.
10. Strong route and module boundaries.

Every page must have an appropriate place.

Recommended module structure:

modules/ontology/
├── components/
├── views/
├── hooks/
├── types/
├── utilities/
└── index.ts

Business logic belongs in domain/application packages, not React components.

API modules should contain routes and transport handling, not duplicate business rules.

Use thin routes and composition-oriented views.

Create a component showcase documenting actual implemented components.

---

# PART 6 — UNIVERSAL ADAPTER ARCHITECTURE

THIS IS A CORE ARCHITECTURAL REQUIREMENT.

PocketBase must be the first provider, not the permanent platform dependency.

Build a provider-neutral architecture that can support multiple persistence and infrastructure providers.

Do not build a fake generic ORM.

Do not expose SQL or PocketBase query syntax to domain modules.

Do not use one untyped generic CRUD interface as the entire database architecture.

Use explicit domain repository ports.

## 6.1 PERSISTENCE PORTS

Create independent repository contracts.

Examples:

ConceptRepository
EntityRepository
RelationshipRepository
TaxonomyRepository
DocumentRepository
SourceRepository
CitationRepository
ResearchProjectRepository
DiscussionRepository
ContributionRepository
MemberRepository
RevisionRepository

Each repository exposes explicit application-relevant operations.

Examples:

- findConceptById()
- findConceptBySlug()
- searchConcepts()
- createConcept()
- updateConcept()
- publishConcept()
- findRelatedConcepts()
- createRelationship()
- listPublishedDocuments()
- findDocumentSources()
- createContributionProposal()
- reviewContributionProposal()

Do not expose PocketBase's filter expression syntax.

Do not return PocketBase RecordModel types.

Map provider-specific records into canonical domain or application DTOs.

## 6.2 ADAPTER REGISTRY

Create a typed provider registry.

Initial implementation:

- PocketBasePersistenceAdapter.
- PocketBaseFileStorageAdapter.
- BetterAuthPocketBaseDatabaseAdapter.
- PocketBaseSearchAdapter.
- SmtpMailAdapter.

Provider configuration:

PERSISTENCE_PROVIDER=pocketbase
AUTH_STORAGE_PROVIDER=pocketbase
FILE_STORAGE_PROVIDER=pocketbase
SEARCH_PROVIDER=pocketbase-basic
MAIL_PROVIDER=console

Future providers should be selectable through the same port contracts.

Potential future adapters:

- PostgreSQL.
- SQLite.
- MySQL.
- MariaDB.
- MongoDB.
- Supabase PostgreSQL.
- Neon PostgreSQL.
- Turso/libSQL.
- S3-compatible storage.
- MinIO.
- R2.
- Meilisearch.
- Typesense.
- OpenSearch.
- Redis-based realtime or cache providers.

Do not implement every future provider now.

Create the extension conventions and documentation.

## 6.3 CAPABILITY PROFILES

Different providers have different capabilities.

Define a typed capability profile.

Examples:

- Multi-record transactions.
- Unique constraints.
- Cursor pagination.
- Offset pagination.
- Native JSON support.
- Full-text search.
- Realtime subscriptions.
- File storage.
- Atomic upsert.
- Optimistic concurrency.

A provider must declare actual supported capabilities.

The application must never assume unsupported features are available.

If a required capability is missing:

- Use an explicitly designed fallback, or
- Return a clear unsupported-operation error.

Never simulate ACID transactions when the provider cannot guarantee them.

Do not silently degrade search or concurrency semantics.

## 6.4 TRANSACTION STRATEGY

PocketBase REST API operations do not provide a general transaction boundary across arbitrary client-side requests.

Represent that limitation honestly.

For non-transactional workflows:

- Use idempotent commands.
- Use deterministic identifiers where appropriate.
- Use explicit operation states.
- Use compensating actions when safe.
- Track incomplete workflows.
- Make retry behavior explicit.
- Add consistency tests.

Do not claim rollback functionality unless it is actually guaranteed.

If a future provider supports multi-record transactions, expose them through the optional transaction port.

Do not force every provider into identical transaction semantics.

## 6.5 STABLE IDENTIFIERS

Do not make PocketBase internal record IDs the permanent public domain identifier.

Use stable application-generated identifiers.

Implement an ID strategy that works across providers.

Store provider-specific internal IDs only in adapter mappings.

Never expose provider-internal metadata in domain contracts.

When switching provider, public URLs and concept relationships must remain stable.

## 6.6 PROVIDER SWITCHING

Provider switching must involve:

1. Implementing the new adapter.
2. Passing adapter conformance tests.
3. Exporting current data.
4. Migrating schema.
5. Importing data.
6. Migrating files and attachments.
7. Checking row counts.
8. Checking relationships.
9. Checking localized content.
10. Running integrity tests.
11. Switching configuration.
12. Verifying application workflows.

Provide a versioned neutral export/import format.

Use JSONL or another appropriate portable format with explicit schema versions.

Preserve IDs, revisions, source provenance, translations, and file metadata.

Provide dry-run support.

Do not promise that changing one environment variable magically converts a PocketBase database to PostgreSQL.

Do not perform dual writes in the MVP.

---

# PART 7 — POCKETBASE FIRST IMPLEMENTATION

Use PocketBase as the initial persistence provider.

Pin the exact PocketBase version in the deployment configuration.

Review release notes before upgrades.

Keep compatibility considerations documented.

## 7.1 POCKETBASE INFRASTRUCTURE

Run PocketBase as a separate service in Docker Compose.

Internal URL:

PB_URL_INTERNAL=http://pocketbase:8090

Use persistent storage for pb_data.

Never commit:

- pb_data.
- Superuser credentials.
- API tokens.
- Private file storage.
- Backup credentials.

Keep pb_migrations version-controlled.

All collection schema changes must be represented in migrations.

Do not use undocumented Dashboard-only schema changes.

## 7.2 POCKETBASE SCHEMA

Create collections for the actual initial domain:

- auth_users
- auth_sessions
- auth_accounts
- auth_verifications
- member_profiles
- roles
- permissions
- role_permissions
- user_roles
- concepts
- concept_translations
- entities
- entity_translations
- relationship_types
- concept_relationships
- concept_revisions
- concept_aliases
- knowledge_documents
- document_translations
- sources
- citations
- document_concepts
- concept_sources
- research_projects
- research_translations
- research_questions
- research_evidence
- collections
- collection_items
- discussions
- discussion_comments
- contribution_proposals
- contribution_reviews
- audit_events

Use PocketBase relation fields where appropriate.

Keep the public domain identifier separate from provider-internal identifiers.

Avoid excessive denormalization.

Do not put every domain record into one generic JSON collection.

## 7.3 SERVER-ONLY ACCESS

The PocketBase server credential must exist only in apps/api.

Never:

- Import PocketBase SDK into apps/web.
- Send a PocketBase superuser token to the browser.
- Put PocketBase credentials in NEXT_PUBLIC variables.
- Expose the admin dashboard publicly.
- Allow untrusted browser requests to directly use the service credential.

The PocketBase service should be private within the Docker network.

The API server is the only application service permitted to access its privileged API.

For local development, expose PocketBase only on localhost when necessary.

For production, use private networking or explicitly restricted administrative access.

## 7.4 API RULES

Configure collections conservatively.

The browser must not be the direct data access layer.

If the server connects using a PocketBase superuser, remember that PocketBase superusers bypass collection API rules.

Therefore, application authorization must be enforced by the API's independent policy layer.

Do not claim PocketBase API rules protect server operations performed by superusers.

Use PocketBase API rules as additional protection for any deliberately exposed user-scoped endpoints.

The application must have no publicly accessible unrestricted data endpoint.

## 7.5 POCKETBASE MIGRATIONS

Maintain migrations in:

infra/pocketbase/pb_migrations/

Use migrations for:

- Collection creation.
- Field definitions.
- Indexes.
- Relation definitions.
- Collection API rules.
- Initial provider settings.

Create a documented migration command and development workflow.

Never depend on manual Dashboard modifications as the only schema source.

## 7.6 BACKUPS

Create:

- PocketBase backup command.
- Data restore instructions.
- Scheduled backup script.
- Backup retention policy.
- Backup verification.
- Export/import support.

Keep backups outside the primary application volume.

Include a test that verifies exported data can be read and imported into the neutral migration format.

---

# PART 8 — AUTHENTICATION FOUNDATION

Use Better Auth as the application authentication framework.

Implement a custom PocketBase database adapter under:

packages/adapters/better-auth-pocketbase/

Verify the current Better Auth custom database adapter API before implementation.

Do not assume an official PocketBase adapter exists.

Use the documented custom adapter factory and implement the required operations.

Better Auth data must be stored through the provider adapter, not directly accessed by UI components.

Use Better Auth's own authentication and session mechanisms.

Do not depend on PocketBase built-in stateless user authentication as the application's only session system.

PocketBase `_superusers` are infrastructure identities, not application members.

## 8.1 AUTHENTICATION FEATURES

Implement:

- Sign up.
- Sign in.
- Sign out.
- Email/password authentication.
- Session persistence.
- Session revocation.
- Account management.
- Email verification.
- Password reset.
- Session expiration.
- Multi-device session visibility where supported.
- Server-side current user resolution.

Prepare extension points for:

- OAuth.
- Passkeys.
- Two-factor authentication.
- SSO.

Do not claim optional integrations work without required provider configuration.

## 8.2 CUSTOM DATABASE ADAPTER

The custom PocketBase adapter must:

- Map Better Auth models to PocketBase collections.
- Map IDs consistently.
- Support required CRUD methods.
- Support required query operators.
- Validate filter operations.
- Normalize dates and booleans.
- Handle pagination.
- Map errors consistently.
- Handle missing records correctly.
- Use safe server-only access.
- Have adapter-specific tests.

PocketBase does not provide the same transaction semantics as a full SQL database adapter over its HTTP API.

Therefore:

- Declare transaction support accurately.
- Use Better Auth's non-transactional adapter configuration where required.
- Test all authentication flows.
- Implement idempotent cleanup for partial operations.
- Document consistency limitations.
- Do not silently treat sequential writes as atomic.

The adapter must fail clearly on unsupported Better Auth database operations.

## 8.3 SESSION SECURITY

Session cookies must use appropriate secure settings:

- HttpOnly.
- Secure in production.
- SameSite policy appropriate to deployment.
- Restricted path and domain.
- Appropriate expiration.
- CSRF and origin protections for unsafe requests.

Do not expose credentials or access tokens to client-side JavaScript unnecessarily.

Strictly configure trusted origins.

Do not allow wildcard credentialed CORS.

## 8.4 EMAIL

Create a MailPort.

Initial local development provider:

Console or local email testing service.

Production provider:

Configurable SMTP.

Verification and password-reset templates must be localized in ID, EN and AR.

---

# PART 9 — AUTHORIZATION, RBAC AND PROTECTED ADMIN

Authentication is not authorization.

Implement a standalone authorization system in the application.

Never rely on visual hiding of buttons or menus.

Never rely on frontend role state.

All sensitive operations must have server-side authorization.

## 9.1 ROLES

Initial application roles:

- MEMBER
- CONTRIBUTOR
- RESEARCHER
- REVIEWER
- EDITOR
- MODERATOR
- ADMIN
- SUPER_ADMIN

A user can have multiple appropriate roles.

Roles must be stored and assigned securely.

A user must never be able to grant themselves administrative permissions.

SUPER_ADMIN bootstrap must be performed through a secure server-side command or protected initial setup procedure.

## 9.2 PERMISSIONS

Use explicit permission identifiers.

Ontology:

- ontology.read
- ontology.concept.create
- ontology.concept.update
- ontology.concept.publish
- ontology.concept.archive
- ontology.relationship.manage
- ontology.taxonomy.manage

Knowledge:

- knowledge.read
- knowledge.document.create
- knowledge.document.update
- knowledge.document.publish
- knowledge.source.manage
- knowledge.collection.manage

Research:

- research.read
- research.create
- research.update
- research.publish
- research.evidence.manage

Community:

- community.discuss
- community.comment
- community.contribute
- community.moderate
- community.review

Governance:

- governance.proposal.create
- governance.proposal.review
- governance.revision.publish

Administration:

- admin.access
- admin.users.read
- admin.users.manage
- admin.roles.manage
- admin.permissions.manage
- admin.settings.manage
- admin.audit.read
- admin.locale.manage

## 9.3 POLICY ENGINE

Implement centralized authorization:

authorize(actor, permission, resource, context)

Support:

- Role-based permission.
- Resource ownership.
- Resource status.
- Publication status.
- Moderator scope.
- Editorial scope.
- Administrative scope.

Use default-deny behavior.

Separate authorization policy from database queries.

Sensitive mutations must receive actor context explicitly.

Do not trust user-provided role values or resource ownership.

## 9.4 PROTECTED ROUTES

Protect all private routes.

Examples:

/[locale]/workspace
/[locale]/workspace/profile
/[locale]/workspace/contributions
/[locale]/research/workspace
/[locale]/editorial
/[locale]/admin
/[locale]/admin/ontology
/[locale]/admin/knowledge
/[locale]/admin/governance
/[locale]/admin/users
/[locale]/admin/roles
/[locale]/admin/settings

Require authentication for member areas.

Require appropriate permissions for editorial areas.

Require admin.access and granular permissions for admin areas.

Implement protection in:

1. Route layouts.
2. Server-side DAL.
3. API middleware.
4. Application service commands.
5. Sensitive repository access patterns.

A route-level redirect is not sufficient.

## 9.5 ADMIN PROTECTION

The admin interface must be protected at every layer.

A normal member must not be able to:

- Open admin data.
- Call admin APIs.
- Modify published concepts.
- Change role assignments.
- Publish documents.
- Approve proposals.
- Read sensitive audit records.

Test these cases explicitly.

An admin UI component being hidden must never be treated as authorization.

Implement appropriate audit logging for privileged actions.

---

# PART 10 — DOMAIN ARCHITECTURE

The MVP must implement these independent modules.

## ATLAS

Homepage and discovery.

- Editorial homepage.
- Featured concepts.
- Featured knowledge.
- Research highlights.
- Community activity.
- Search entry points.

## ONTOLOGY

- Ontology definitions.
- Concepts.
- Entities.
- Relationship types.
- Concept relationships.
- Taxonomies.
- Aliases.
- Concept translations.
- Revisions.
- Graph exploration.

## KNOWLEDGE

- Documents.
- Sources.
- Citations.
- Collections.
- Document translations.
- Related concepts.
- Reading experience.

## RESEARCH

- Research projects.
- Research questions.
- Claims.
- Evidence.
- Linked documents.
- Linked sources.
- Linked concepts.
- Research revisions.

## COMMUNITY

- Member profiles.
- Discussions.
- Comments.
- Contribution proposals.
- Research groups.
- Editorial contributions.

## GOVERNANCE

- Proposal lifecycle.
- Review workflow.
- Revision history.
- Approval decisions.
- Attribution.
- Audit trails.

## IDENTITY

- User profile.
- Account preferences.
- Locale.
- Roles.
- Permissions.
- User activity.

## MODERATION

- Discussion moderation.
- Reports.
- Abuse handling.
- Content status.
- Moderation history.

## SEARCH

- Cross-domain search.
- Localized terms.
- Filters.
- Result ranking.
- Search permissions.

---

# PART 11 — ONTOLOGY FOUNDATION

Ontology is the central domain.

Initial core objects:

- Ontology.
- Concept.
- Entity.
- RelationType.
- Relationship.
- Taxonomy.
- Classification.
- Alias.
- Definition.
- ConceptTranslation.
- EntityTranslation.
- ConceptRevision.

Initial relations:

- RELATED_TO.
- BROADER_THAN.
- NARROWER_THAN.
- PART_OF.
- DERIVED_FROM.
- CONTRASTS_WITH.
- INSTANCE_OF.
- EQUIVALENT_TO.

Relationships must be typed.

Support directionality and clearly defined inverse semantics.

Prevent invalid self-relationships where inappropriate.

Prevent accidental duplicate relationships.

Use canonical identifiers.

Support localized labels without duplicating canonical objects.

Graph views must read real ontology relationships.

Never make graph visualizations purely decorative.

Create a complete concept detail experience:

- Main concept.
- Definition.
- Alternative terms.
- Classification.
- Related concepts.
- Relationship explanations.
- Linked entities.
- Sources.
- Documents.
- Research.
- Discussions.
- Contribution history.
- Revisions.
- Translation availability.

---

# PART 12 — KNOWLEDGE, SOURCE AND RESEARCH INTEGRITY

Distinguish:

- Source.
- Citation.
- Claim.
- Evidence.
- Interpretation.
- Hypothesis.
- Conclusion.

Do not mix them into a generic article text field.

Every important research claim should support references to appropriate sources or evidence.

Provide clear provenance.

Keep the original publication metadata separate from translated or editorial summaries.

No fabricated publications.

No fake citations.

No claims presented as verified facts without evidence.

---

# PART 13 — COMMUNITY GOVERNANCE

Implement a contextual community, not a generic social feed.

Discussions should link to:

- Concepts.
- Documents.
- Research.
- Proposals.
- Collections.

Contribution lifecycle:

DRAFT
→ PENDING_REVIEW
→ APPROVED / REJECTED

Every important decision should record:

- Actor.
- Target.
- Action.
- Time.
- Previous state where appropriate.
- New state.
- Rationale.

Published canonical knowledge must not be silently overwritten.

Important revisions must retain history.

Community voting may express preferences, but must not automatically establish factual correctness.

---

# PART 14 — FULL MULTILINGUAL SYSTEM

Initial locales:

- id: Indonesian.
- en: English.
- ar: Arabic.

Default: id.

Use locale-aware routing:

/id/...
/en/...
/ar/...

Use a current compatible Next.js internationalization solution such as next-intl.

UI translations and knowledge-content translations must be separate.

Implement:

- Navigation messages.
- Page messages.
- Validation messages.
- Authentication messages.
- Admin messages.
- SEO metadata.
- Error messages.
- Empty states.
- Notifications.
- Date formatting.
- Number formatting.
- Language preferences.
- Localized URLs.
- Localized slugs.
- Translation status.

Arabic must fully support RTL.

Use CSS logical properties.

Use an appropriate Arabic font.

Test Arabic typography and page composition.

Never force left-to-right layouts in Arabic pages.

## CONTENT TRANSLATIONS

One concept must have one canonical identity.

Localized translations are child records with independent publication and revision status.

Support:

- Original locale.
- Translated locale.
- Translation source.
- Translator.
- Reviewer.
- Translation status.
- Revision reference.

Content availability must be explicit.

Do not display untranslated text as if it were fully localized.

Provide localized seed examples for all three initial languages.

Create automated translation-key parity checks.

---

# PART 15 — FILE STORAGE ADAPTER

Create FileStoragePort.

Operations:

- upload.
- download.
- delete.
- inspect metadata.
- generate authorized access.
- move or copy.
- create export manifest.

Initial adapter: PocketBase file storage.

Future adapters may include:

- S3.
- MinIO.
- R2.
- Wasabi.
- Other compatible object stores.

Do not expose PocketBase file URLs as permanent domain contracts.

Store canonical file metadata independently:

- file ID.
- storage provider.
- storage key.
- filename.
- MIME type.
- size.
- checksum.
- access classification.
- owner.
- created time.

Sensitive documents and uploads must not become public merely because someone knows their URL.

Use server-side authorization before returning private files.

Support protected file access and later storage migration.

---

# PART 16 — SEARCH ADAPTER

Create SearchPort.

Initial implementation: PocketBase-compatible basic search adapter.

The application search interface must be provider-independent.

Search domains:

- Concepts.
- Entities.
- Documents.
- Sources.
- Research projects.
- Discussions.

Implement multilingual-aware search.

Support clear relevance limitations.

Do not claim advanced semantic search.

Future adapters may support:

- PostgreSQL full-text search.
- Meilisearch.
- Typesense.
- OpenSearch.
- Vector and semantic search.

Add search capability declarations.

If a provider cannot support an operation, return a controlled error or use an explicit application-level fallback.

---

# PART 17 — REALTIME AND BACKGROUND WORK

Create a RealtimePort but keep realtime optional.

PocketBase realtime may be implemented behind the port when needed.

Do not directly subscribe UI components to raw PocketBase events.

Normalize realtime events into domain-safe events.

Do not build complex worker infrastructure in the MVP.

For operations that require asynchronous processing in the future, document an outbox/queue extension strategy.

Do not introduce Redis or distributed queues without an actual use case.

---

# PART 18 — ADMIN AND INTERNAL WORKSPACE

Create a protected admin interface with a clear structure.

Public Editorial Shell:
- Atlas-oriented.
- Handcrafted.
- Asymmetric.
- Reading-first.

Member Shell:
- Personal activity.
- Contributions.
- Collections.
- Discussions.
- Profile.

Research Shell:
- Project workspace.
- Research notes.
- Evidence.
- Sources.
- Related concepts.

Editorial Shell:
- Content review.
- Document editing.
- Ontology editing.
- Translation review.

Admin Shell:
- Permission-based sections.
- Compact navigation.
- Editorial administration.
- Data tables where useful.
- Filters.
- Detail views.
- Forms.
- Audit trail.

Do not make all workspaces look like dashboard templates.

Keep the approved A-L-L-A-H.COM visual identity while optimizing operational efficiency.

---

# PART 19 — APPROVED ART DIRECTION

THE LIVING ATLAS.

Preserve the original first-poster DNA:

- Parchment.
- Antique ivory.
- Deep charcoal.
- Vermilion red.
- Muted gold.
- Handcrafted cartography.
- Archival compositions.
- Historical engraving.
- Editorial serif typography.
- Condensed labels.
- Monospaced reference metadata.
- Asymmetric layouts.
- Paper layers.
- Hand-drawn linework.

Avoid:

- Generic AI SaaS layouts.
- Generic gradient-heavy interfaces.
- Repetitive cards.
- Excessive rounded corners.
- Excessive glassmorphism.
- Generic icon grids.
- Fake metrics.
- Fake community activity.
- Large flattened AI-generated website screenshots.

Build actual responsive interfaces.

Create replaceable independent artwork.

Maintain a coherent art direction across public and private areas.

The design system should preserve visual principles while allowing each workspace to have its appropriate information density.

---

# PART 20 — API DESIGN

Use Hono on Bun.

Organize API routes:

/api/auth/*
/api/v1/public/*
/api/v1/member/*
/api/v1/contributor/*
/api/v1/research/*
/api/v1/editorial/*
/api/v1/admin/*

Version APIs.

Use shared Zod contracts.

Implement:

- Request validation.
- Response validation where useful.
- Typed error responses.
- Pagination.
- Filtering.
- Rate limiting.
- Request IDs.
- Logging.
- Authorization middleware.
- CORS restrictions.
- CSRF or origin protections.
- Health endpoints.

Do not leak provider-specific database errors.

Expose consistent application error codes.

Never expose internal PocketBase record information.

Provide a typed API client for apps/web.

Use a same-origin reverse proxy or rewrites in production where appropriate.

Do not use wildcard credentialed CORS.

---

# PART 21 — SECURITY FOUNDATION

Implement:

- Server-only secrets.
- Authentication rate limiting.
- API rate limiting.
- Secure session cookies.
- CSRF protections.
- Origin checks.
- Authorization checks.
- Input validation.
- Output filtering.
- Audit logs.
- Protected files.
- Password reset protections.
- Email verification.
- Role escalation prevention.
- IDOR protection.
- Security headers.
- Strict environment validation.

Use deny-by-default authorization.

Keep provider credentials out of browser bundles.

Do not allow arbitrary access to PocketBase's privileged API.

Test unauthorized and cross-user data access.

Do not regard a protected layout as sufficient API protection.

---

# PART 22 — DATABASE PORTABILITY TEST SYSTEM

Create a shared adapter conformance test suite.

All persistence providers must satisfy the applicable repository contract tests.

Test:

- Create.
- Read.
- Update.
- Delete.
- Pagination.
- Filtering.
- Sorting.
- Relationship mapping.
- Localization mapping.
- Revision consistency.
- Duplicate prevention.
- Error normalization.
- Identifier stability.
- File metadata mapping.

For unsupported capabilities, test explicit unsupported-operation behavior.

Test the PocketBase adapter first.

Prepare the same reusable suite for future PostgreSQL or other adapters.

Document the steps required to introduce a new provider.

Do not create empty fake adapters.

---

# PART 23 — SEED AND INITIAL DATA

Create illustrative seed content.

At minimum:

- 10 concepts.
- 12 relationships.
- 5 knowledge documents.
- 5 labeled example references.
- 2 collections.
- 2 research projects.
- 3 discussions.
- 3 contribution proposals.

Provide ID, EN and AR initial translations.

Clearly label all generated examples as illustrative.

Do not invent real citations or authoritative sacred content.

Application must work with an empty database too.

---

# PART 24 — DEVELOPMENT AND OPERATIONS

Provide Docker Compose for:

- web.
- api.
- pocketbase.
- optional local mail testing service.

Keep PocketBase private on the internal network.

Provide health checks and persistent volumes.

Create:

.env.example

Required configuration should include:

APP_URL
API_URL
DATABASE_PROVIDER
AUTH_STORAGE_PROVIDER
FILE_STORAGE_PROVIDER
SEARCH_PROVIDER
PB_URL_INTERNAL
PB_SUPERUSER_EMAIL
PB_SUPERUSER_PASSWORD
BETTER_AUTH_SECRET
BETTER_AUTH_URL
MAIL_PROVIDER
SMTP_HOST
SMTP_PORT
SMTP_USER
SMTP_PASSWORD

Validate all required variables.

Never commit secrets.

Provide an administrator bootstrap command.

Provide local development setup.

Provide backup and restore instructions.

Provide production deployment instructions.

Keep the deployment architecture suitable for a conventional VPS using Docker Compose.

---

# PART 25 — INITIAL REPOSITORY COMMANDS

Required workspace commands:

bun install
bun dev
bun dev:web
bun dev:api
bun build
bun build:web
bun build:api
bun test
bun lint
bun typecheck

Database and infrastructure:

bun pb:migrate
bun pb:status
bun db:seed
bun db:export
bun db:import:dry-run
bun db:verify
bun backup:create
bun backup:verify

Authentication and translations:

bun auth:bootstrap-admin
bun i18n:check
bun adapters:test

Implement scripts only after their actual behavior exists.

Do not create placeholder scripts that claim to perform tasks without implementation.

---

# PART 26 — DEVELOPMENT PHASES

Execute in this order.

## PHASE 0 — REPOSITORY BOOTSTRAP

Create:

- Bun monorepo.
- Web application.
- API application.
- Package boundaries.
- Shared configuration.
- Docker Compose.
- PocketBase service.
- Environment templates.
- Documentation foundation.

Verify that web, API and PocketBase start.

## PHASE 1 — CORE PLATFORM

Implement:

- Kernel.
- Domain packages.
- Application services.
- Ports.
- Adapter registry.
- Error model.
- Request context.
- Contracts.
- Logging.

Verify dependency direction.

## PHASE 2 — POCKETBASE ADAPTER

Implement:

- PocketBase schema.
- PocketBase migrations.
- Persistence adapter.
- Repository mappings.
- File storage adapter.
- Search adapter.
- Capability declaration.
- Export and verification.
- Adapter conformance tests.

Do not allow application modules to import PocketBase SDK directly.

## PHASE 3 — AUTHENTICATION AND AUTHORIZATION

Implement:

- Better Auth custom PocketBase database adapter.
- Registration.
- Login.
- Sessions.
- Password reset.
- Email verification.
- Member profile.
- RBAC.
- Permission policies.
- Protected member routes.
- Protected admin routes.
- Admin bootstrap.
- Audit events.

Run security tests before proceeding.

## PHASE 4 — MULTILINGUAL FOUNDATION

Implement:

- ID.
- EN.
- AR.
- Locale routing.
- Message catalogs.
- RTL.
- Localized metadata.
- Translation schemas.
- Translation parity tests.
- Language switching.

## PHASE 5 — DESIGN SYSTEM

Implement:

- Global tokens.
- Typography.
- Editorial primitives.
- Layouts.
- Navigation.
- Shared controls.
- RTL-safe primitives.
- Component showcase.

Keep the approved poster identity.

## PHASE 6 — APPLICATION FOUNDATION

Implement all major application workspaces and route structures.

Build public, member, research, editorial and admin navigation.

All private sections must be protected.

## PHASE 7 — ONTOLOGY VERTICAL SLICE

Implement:

Atlas → Concept Explorer → Concept Detail → Relationships → Sources → Discussions.

It must work through the real API and PocketBase adapter.

## PHASE 8 — KNOWLEDGE AND RESEARCH

Implement:

- Documents.
- Sources.
- Citations.
- Collections.
- Research projects.
- Evidence and linked concepts.

## PHASE 9 — COMMUNITY AND GOVERNANCE

Implement:

- Discussions.
- Comments.
- Contributions.
- Proposals.
- Reviews.
- Publishing.
- Revision history.
- Moderation.

## PHASE 10 — ADMINISTRATION

Implement full protected management of:

- Ontology.
- Relationships.
- Documents.
- Sources.
- Collections.
- Research.
- Discussions.
- Proposals.
- Users.
- Roles.
- Permissions.
- Languages.
- Audit records.

## PHASE 11 — QUALITY AND RELEASE

Run:

- Unit tests.
- Integration tests.
- Adapter contract tests.
- Auth tests.
- Authorization tests.
- Migration tests.
- Translation tests.
- RTL tests.
- Browser tests.
- Build.
- Production verification.
- Backup and export tests.

Fix defects before reporting completion.

---

# PART 27 — ACCEPTANCE CRITERIA

The MVP must meet all these conditions.

APPLICATIONS:

- apps/web exists and runs.
- apps/api exists and runs.
- PocketBase service exists and runs.
- All applications communicate through explicit boundaries.

ARCHITECTURE:

- Domain is provider-independent.
- PocketBase is contained within adapters.
- Business rules are outside React components.
- Modules are separated.
- Navigation is configuration-driven.
- Layouts are independently implemented.
- Application services enforce policies.

AUTHENTICATION:

- Sign up works.
- Sign in works.
- Sign out works.
- Sessions persist.
- Sessions can be revoked.
- Password reset is operational when mail is configured.

AUTHORIZATION:

- Member routes are protected.
- Contributor routes are protected.
- Editorial routes are protected.
- Admin routes are protected.
- Admin APIs are protected.
- Unauthorized mutations are rejected.
- Role escalation is prevented.

UNIVERSAL ADAPTER:

- PocketBase is the first implementation.
- All business data access passes through ports and adapters.
- No PocketBase SDK in frontend.
- No PB query syntax inside domain modules.
- Capability limitations are documented.
- Export/import works.
- Adapter conformance tests pass.

MULTILINGUAL:

- Indonesian works.
- English works.
- Arabic works.
- RTL works.
- UI translation coverage is complete.
- Content translation is structured.
- Localized routes work.

PRODUCT:

- Ontology works.
- Concepts and relationships persist.
- Knowledge sources are traceable.
- Research projects work.
- Community discussions work.
- Contributions work.
- Proposal review works.
- Administration works.

DESIGN:

- Original poster DNA is recognizable.
- Website is handcrafted and editorial.
- It does not look like a generic SaaS dashboard.
- It is responsive.
- Arabic layouts are correct.
- Actual SVG and interface assets are used.

OPERATIONS:

- Fresh installation works.
- Database migrations work.
- Initial seeds work.
- Backups can be verified.
- Production builds work.
- Secrets are protected.

---

# PART 28 — REQUIRED DOCUMENTATION

Create and maintain:

docs/product/vision.md
docs/product/mvp-scope.md
docs/product/information-architecture.md

docs/architecture/overview.md
docs/architecture/module-boundaries.md
docs/architecture/dependency-rules.md
docs/architecture/application-structure.md

docs/adapters/adapter-philosophy.md
docs/adapters/persistence-port.md
docs/adapters/pocketbase-adapter.md
docs/adapters/provider-switching.md
docs/adapters/capabilities.md

docs/authentication/authentication.md
docs/authorization/rbac.md
docs/security/security-model.md

docs/database/schema.md
docs/database/migrations.md
docs/database/backup-restore.md
docs/database/data-portability.md

docs/i18n/locale-strategy.md
docs/i18n/content-translation.md
docs/i18n/rtl.md

docs/design-system/visual-identity.md
docs/design-system/tokens.md
docs/design-system/components.md

docs/applications/web.md
docs/applications/api.md

docs/roadmap/MVP.md

Document architecture decisions when they materially affect future development.

---

# PART 29 — EXECUTION RULES

Start immediately.

Do not wait for another instruction.

Do not merely create folders.

Do not merely create README files.

Do not merely write database schemas.

Do not stop after a homepage.

Do not stop after authentication scaffolding.

Create real applications with real functionality.

Keep the code type-safe.

Keep the application runnable.

Use small implementation steps.

Avoid unnecessary abstraction.

Do not build microservices beyond the two defined applications.

Do not implement future providers before the first PocketBase adapter is working.

Do not pretend an adapter supports transactions, search, or realtime when it does not.

Do not make PocketBase a permanent architecture dependency.

Do not expose admin or infrastructure credentials.

Do not claim security without tests.

Do not claim completion without browser and build evidence.

If implementation complexity becomes too large, prioritize complete working vertical slices with clean boundaries rather than producing many incomplete modules.

At completion, report:

1. Created applications.
2. Monorepo structure.
3. Domain and application module structure.
4. Adapter architecture.
5. PocketBase implementation.
6. Authentication architecture.
7. Admin protection model.
8. Role and permission matrix.
9. Multilingual and RTL implementation.
10. Ontology functionality.
11. Knowledge functionality.
12. Research and community functionality.
13. Database migration and export capabilities.
14. Test evidence.
15. Security verification.
16. Browser screenshots.
17. Build status.
18. Remaining limitations.
19. Next implementation roadmap.

# FINAL DIRECTIVE

Build A-L-L-A-H.COM as an independent, modular, multilingual knowledge and community civilization.

The application must have the organizational depth of a mature modular product architecture.

Its experience must retain THE LIVING ATLAS handcrafted editorial identity.

Its ontology must be the foundation of its knowledge model.

Its community must operate within contextual knowledge and transparent governance.

Its authentication and administration must be protected by real server-side enforcement.

Its persistence must begin with PocketBase but remain replaceable through explicit, testable adapter contracts.

Do not build a system that merely works with today's technology.

Build a system whose domain, identity, and application logic can survive changes in infrastructure.

DESIGNED LIKE AN ARTIFACT.
STRUCTURED LIKE A MATURE PLATFORM.
POWERED BY AN ADAPTER-BASED CORE.
BUILT AS A LIVING KNOWLEDGE CIVILIZATION.