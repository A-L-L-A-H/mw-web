'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { JSONContent } from '@tiptap/core';
import { useDocumentsApi } from '@allah-com/api-client';
import { apiClient } from '../../../src/lib/api-client';
import { Editor, parseEditorContent } from '../../../src/components/editor';

export default function DocumentsPage() {
  const { locale: routeLocale } = useParams<{ locale: string }>();
  const locale = routeLocale === 'ar' || routeLocale === 'id' ? routeLocale : 'en';
  const { useDocuments, useCreateDocument, useUpdateDocument } = useDocumentsApi(apiClient);
  const { data, isLoading, error } = useDocuments({ limit: 50, locale });
  const createMutation = useCreateDocument();
  const updateMutation = useUpdateDocument();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, JSONContent>>({});
  const [newDocTitle, setNewDocTitle] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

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
    setDrafts((current) => {
      const next = { ...current };
      delete next[publicId];
      return next;
    });
  };

  if (isLoading) return <p>Loading documents…</p>;
  if (error) return <p role="alert">Failed to load documents.</p>;

  return (
    <section className="documents-page">
      <header className="page-header">
        <h1>Documents</h1>
        <div className="create-document-form">
          <label htmlFor="new-document-title">New document</label>
          <input
            id="new-document-title"
            type="text"
            maxLength={300}
            placeholder="Document title"
            value={newDocTitle}
            onChange={(event) => setNewDocTitle(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') void handleCreate(); }}
          />
          <button type="button" onClick={() => void handleCreate()} disabled={createMutation.isPending || !newDocTitle.trim()}>
            {createMutation.isPending ? 'Creating…' : 'Create document'}
          </button>
          {createError && <p role="alert">{createError}</p>}
        </div>
      </header>

      {(data?.items.length ?? 0) === 0 ? (
        <p>No documents yet. Create a draft to start writing.</p>
      ) : (
        <ul className="documents-list">
          {(data?.items ?? []).map((item) => {
            const isEditing = editingId === item.publicId;
            const draft = drafts[item.publicId] ?? parseEditorContent(item.content);
            return (
              <li key={item.publicId} className="document-item">
                {isEditing ? (
                  <div className="document-editor-panel">
                    <h2>{item.title}</h2>
                    <Editor
                      content={draft}
                      onChange={(next) => setDrafts((current) => ({ ...current, [item.publicId]: next }))}
                      locale={locale}
                      onSave={(next) => saveDocument(item.publicId, next)}
                    />
                    <button type="button" onClick={() => setEditingId(null)}>Close editor</button>
                  </div>
                ) : (
                  <div className="document-preview">
                    <div>
                      <h2>{item.title}</h2>
                      <span className={`document-status status-${item.status}`}>{item.status}</span>
                    </div>
                    <div className="document-actions">
                      <Link href={`/${locale}/documents/${encodeURIComponent(item.publicId)}`}>Open</Link>
                      <button type="button" onClick={() => setEditingId(item.publicId)}>Edit</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
