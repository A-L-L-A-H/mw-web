'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { JSONContent } from '@tiptap/core';
import type { KnowledgeDocument, KnowledgeDocumentRevision } from '@allah-com/domain';
import { createPublicId } from '@allah-com/domain';
import { useDocumentsApi } from '@allah-com/api-client';
import { Alert, Button, Field, Input, Link as MwLink } from '@moonwitness/ui';
import { apiClient } from '../../../src/lib/api-client';
import { Editor, parseEditorContent, RevisionSidebar } from '../../../src/components/editor';
import { PublishWorkflow } from '../../../src/components/PublishWorkflow';
import { useAuth } from '../../../src/lib/auth-context';

export default function DocumentsPage() {
  const { locale: routeLocale } = useParams<{ locale: string }>();
  const { roles } = useAuth();
  const locale = routeLocale === 'ar' || routeLocale === 'id' ? routeLocale : 'en';
  const { useDocuments, useCreateDocument, useUpdateDocument, useDocumentRevisions, useCreateDocumentRevision } = useDocumentsApi(apiClient);
  const { data, isLoading, error } = useDocuments({ limit: 50, locale });
  const createMutation = useCreateDocument();
  const updateMutation = useUpdateDocument();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, JSONContent>>({});
  const [newDocTitle, setNewDocTitle] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [revisionSidebarOpen, setRevisionSidebarOpen] = useState<Record<string, boolean>>({});
  const [revisionsCache, setRevisionsCache] = useState<Record<string, KnowledgeDocumentRevision[]>>({});
  const [lastSavedContent, setLastSavedContent] = useState<Record<string, string>>({});

  const handleCreate = async () => {
    const title = newDocTitle.trim();
    if (!title) return;
    const slugBase = title
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = slugBase || `document-${Date.now()}`;
    setCreateError(null);
    try {
      await createMutation.mutateAsync({
        locale,
        title,
        slug,
        content: { type: 'doc', content: [{ type: 'paragraph' }] },
        format: 'markdown',
        status: 'draft',
      });
      setNewDocTitle('');
    } catch {
      setCreateError('Could not create the document. Check your access and try again.');
    }
  };

  const saveDocument = async (publicId: string, content: JSONContent) => {
    await updateMutation.mutateAsync({ publicId, data: { content } });
    setLastSavedContent((current) => ({ ...current, [publicId]: JSON.stringify(content) }));
    setDrafts((current) => {
      const next = { ...current };
      delete next[publicId];
      return next;
    });
  };

  // Fetch revisions for a document
  const fetchRevisions = useCallback(async (publicId: string) => {
    const { useDocumentRevisions: useRevisions } = useDocumentsApi(apiClient);
    // Use a direct fetch for the revisions to avoid hook complexity
    try {
      const response = await apiClient.get<{ items: KnowledgeDocumentRevision[]; nextCursor: string | null }>(`/v1/documents/${publicId}/revisions`);
      setRevisionsCache((current) => ({ ...current, [publicId]: response.items }));
    } catch {
      // Ignore errors
    }
  }, []);

  const handleRestoreRevision = async (publicId: string, revision: KnowledgeDocumentRevision) => {
    try {
      // Get the newState content from the revision and save it
      const newState = revision.newState;
      const content = newState.content as JSONContent;
      if (content) {
        await saveDocument(publicId, content);
      }
      // Create a revision for the restore action
      const createRevision = useCreateDocumentRevision();
      await createRevision.mutateAsync({
        publicId,
        data: {
          previousState: { content: newState },
          newState: { content },
          rationale: `Restored to revision ${revision.version}`,
        },
      });
      // Refresh revisions
      await fetchRevisions(publicId);
    } catch {
      // Ignore
    }
  };

  if (isLoading) return <p>Loading documents…</p>;
  if (error) return <Alert variant="destructive" role="alert">Failed to load documents.</Alert>;

  return (
    <section className="documents-page">
      <header className="page-header">
        <h1>Documents</h1>
        <div className="create-document-form">
          <Field htmlFor="new-document-title" label="New document">
            <Input
              type="text"
              maxLength={300}
              placeholder="Document title"
              value={newDocTitle}
              onChange={(event) => setNewDocTitle(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void handleCreate(); }}
            />
          </Field>
          <Button type="button" onClick={() => void handleCreate()} disabled={createMutation.isPending || !newDocTitle.trim()} loading={createMutation.isPending}>
            {createMutation.isPending ? 'Creating…' : 'Create document'}
          </Button>
          {createError && <Alert variant="destructive" role="alert">{createError}</Alert>}
        </div>
      </header>

      {(data?.items.length ?? 0) === 0 ? (
        <p>No documents yet. Create a draft to start writing.</p>
      ) : (
        <ul className="documents-list">
          {(data?.items ?? []).map((item) => {
            const isEditing = editingId === item.publicId;
            const draft = drafts[item.publicId] ?? parseEditorContent(item.content);
            const revisions = revisionsCache[item.publicId] ?? [];
            const isSidebarOpen = revisionSidebarOpen[item.publicId] ?? false;
            return (
              <li key={item.publicId} className="document-item">
                {isEditing ? (
                  <div className="document-editor-panel">
                    <div className="document-editor-header">
                      <h2>{item.title}</h2>
                      <PublishWorkflow
                        document={{ publicId: item.publicId, status: item.status }}
                        roles={roles}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setRevisionSidebarOpen((prev) => ({ ...prev, [item.publicId]: !isSidebarOpen }));
                          if (!isSidebarOpen) fetchRevisions(item.publicId);
                        }}
                        className="revision-toggle"
                      >
                        {isSidebarOpen ? 'Hide revisions' : 'Show revisions'}
                      </button>
                    </div>
                    <Editor
                      content={draft}
                      onChange={(next) => setDrafts((current) => ({ ...current, [item.publicId]: next }))}
                      locale={locale}
                      onSave={(next) => saveDocument(item.publicId, next)}
                      document={{
                        publicId: item.publicId,
                        content: lastSavedContent[item.publicId] ?? JSON.stringify(parseEditorContent(item.content)),
                        version: 1,
                      }}
                      actorPublicId={item.authorPublicId ?? createPublicId()}
                      onRevisionCreate={async (revision) => {
                        const createRevision = useCreateDocumentRevision();
                        await createRevision.mutateAsync({
                          publicId: item.publicId,
                          data: {
                            previousState: revision.previousState,
                            newState: revision.newState,
                            rationale: revision.rationale ?? undefined,
                          },
                        });
                        await fetchRevisions(item.publicId);
                      }}
                    />
                    <Button variant="secondary" type="button" onClick={() => setEditingId(null)}>Close editor</Button>
                  </div>
                ) : (
                  <div className="document-preview">
                    <div>
                      <h2>{item.title}</h2>
                      <PublishWorkflow
                        document={{ publicId: item.publicId, status: item.status }}
                        roles={roles}
                      />
                    </div>
                    <div className="document-actions">
                      <MwLink asChild>
                        <Link href={`/${locale}/documents/${encodeURIComponent(item.publicId)}`}>Open</Link>
                      </MwLink>
                      <Button variant="secondary" type="button" onClick={() => setEditingId(item.publicId)}>Edit</Button>
                    </div>
                  </div>
                )}
                {isSidebarOpen && (
                  <RevisionSidebar
                    revisions={revisions}
                    currentDocument={item as unknown as KnowledgeDocument}
                    onRestore={(rev) => handleRestoreRevision(item.publicId, rev)}
                    locale={locale}
                    isOpen={true}
                    onClose={() => setRevisionSidebarOpen((prev) => ({ ...prev, [item.publicId]: false }))}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
