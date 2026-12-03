'use client';

import type { JSONContent } from '@tiptap/core';
import type { KnowledgeDocument, KnowledgeDocumentRevision, PublicId } from '@allah-com/domain';
import { buildDocumentRevision } from '@allah-com/domain';

export interface AutosaveConfig {
  delayMs: number;
  onSave: (content: JSONContent) => Promise<void>;
  onRevisionCreate?: (revision: Omit<KnowledgeDocumentRevision, 'publicId' | 'version'>) => Promise<void>;
  getDocument: () => KnowledgeDocument | null;
  getActorPublicId: () => PublicId;
}

export interface AutosaveState {
  status: 'idle' | 'pending' | 'saving' | 'saved' | 'error';
  lastSavedAt: Date | null;
  pendingRevision: Omit<KnowledgeDocumentRevision, 'publicId' | 'version'> | null;
}

type AutosaveListener = (state: AutosaveState) => void;

export function createAutosave(config: AutosaveConfig) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let isSaving = false;
  let lastContentHash = '';
  const listeners = new Set<AutosaveListener>();

  const state: AutosaveState = {
    status: 'idle',
    lastSavedAt: null,
    pendingRevision: null,
  };

  function hashContent(content: JSONContent): string {
    return JSON.stringify(content);
  }

  function notify() {
    listeners.forEach((listener) => listener({ ...state }));
  }

  function setStatus(status: AutosaveState['status']) {
    state.status = status;
    notify();
  }

  function setLastSavedAt(date: Date | null) {
    state.lastSavedAt = date;
    notify();
  }

  function setPendingRevision(revision: Omit<KnowledgeDocumentRevision, 'publicId' | 'version'> | null) {
    state.pendingRevision = revision;
    notify();
  }

  async function saveNow(content: JSONContent, force = false): Promise<void> {
    if (isSaving) return;

    const contentHash = hashContent(content);
    if (!force && contentHash === lastContentHash) {
      setStatus('saved');
      return;
    }

    const document = config.getDocument();
    if (!document) return;

    isSaving = true;
    setStatus('saving');

    try {
      await config.onSave(content);

      // Create revision record using domain helpers. buildDocumentRevision
      // already returns the payload expected by the create endpoint.
      const revisionForCreate = buildDocumentRevision(
        document,
        { content: JSON.stringify(content) },
        config.getActorPublicId(),
        'Autosave',
      );

      if (config.onRevisionCreate) {
        await config.onRevisionCreate(revisionForCreate);
      }

      lastContentHash = contentHash;
      setLastSavedAt(new Date());
      setPendingRevision(revisionForCreate);
      setStatus('saved');
    } catch (error) {
      setStatus('error');
      throw error;
    } finally {
      isSaving = false;
    }
  }

  function scheduleSave(content: JSONContent): void {
    if (timer) clearTimeout(timer);
    setStatus('pending');
    timer = setTimeout(() => {
      void saveNow(content);
    }, config.delayMs);
  }

  function saveOnBlur(content: JSONContent): void {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    // Only force-save on blur if content actually changed; don't create spurious revisions
    void saveNow(content, false);
  }

  function subscribe(listener: AutosaveListener): () => void {
    listeners.add(listener);
    listener({ ...state });
    return () => {
      listeners.delete(listener);
    };
  }

  function destroy(): void {
    if (timer) clearTimeout(timer);
    listeners.clear();
  }

  return {
    saveNow,
    scheduleSave,
    saveOnBlur,
    subscribe,
    getState: () => ({ ...state }),
    destroy,
  };
}

export type AutosaveController = ReturnType<typeof createAutosave>;