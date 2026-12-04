'use client';

import { useState, useMemo, useCallback } from 'react';
import type { KnowledgeDocumentRevision, KnowledgeDocument } from '@allah-com/domain';
import type { JSONContent } from '@tiptap/core';
import { RollbackButton } from '../RollbackButton';

interface RevisionHistoryProps {
  revisions: KnowledgeDocumentRevision[];
  currentDocument: KnowledgeDocument | null;
  onRestore: (revision: KnowledgeDocumentRevision) => void;
  onDiff?: (from: KnowledgeDocumentRevision, to: KnowledgeDocumentRevision) => void;
  /** Server-side publication rollback; distinct from the local editor restore. */
  onRollback?: ((targetVersion: number) => Promise<void>) | undefined;
  locale?: 'id' | 'en' | 'ar';
}

function formatDate(dateString: string, locale: 'id' | 'en' | 'ar'): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleString(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

function renderMarkdownPreview(content: string): string {
  if (!content) return '';
  return content.slice(0, 200) + (content.length > 200 ? '…' : '');
}

function extractTextFromJSON(json: JSONContent): string {
  if (!json || !json.content) return '';
  return json.content
    .map((node) => {
      if (node.type === 'paragraph' && node.content) {
        return node.content.map((c) => (c.type === 'text' ? c.text : '')).join('');
      }
      if (node.type === 'heading' && node.content) {
        return node.content.map((c) => (c.type === 'text' ? c.text : '')).join('');
      }
      return '';
    })
    .filter(Boolean)
    .join('\n\n');
}

// Visual diff: compute line-by-line diff between two plain text strings
function computeDiff(oldText: string, newText: string): Array<{ type: 'added' | 'removed' | 'unchanged'; value: string }> {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  const result: Array<{ type: 'added' | 'removed' | 'unchanged'; value: string }> = [];

  let i = 0, j = 0;
  while (i < oldLines.length || j < newLines.length) {
    const oldLine = oldLines[i];
    const newLine = newLines[j];
    if (oldLine !== undefined && newLine !== undefined && oldLine === newLine) {
      result.push({ type: 'unchanged', value: oldLine });
      i++;
      j++;
    } else if (newLine !== undefined && (oldLine === undefined || (oldLines[i + 1] !== undefined && oldLines[i + 1] === newLine))) {
      // Added line
      result.push({ type: 'added', value: newLine });
      j++;
    } else if (oldLine !== undefined && (newLine === undefined || (newLines[j + 1] !== undefined && oldLine === newLines[j + 1]))) {
      // Removed line
      result.push({ type: 'removed', value: oldLine });
      i++;
    } else if (oldLine !== undefined && newLine !== undefined) {
      // Changed line - show as removed + added
      result.push({ type: 'removed', value: oldLine });
      result.push({ type: 'added', value: newLine });
      i++;
      j++;
    } else if (oldLine !== undefined) {
      result.push({ type: 'removed', value: oldLine });
      i++;
    } else if (newLine !== undefined) {
      result.push({ type: 'added', value: newLine });
      j++;
    } else {
      break;
    }
  }
  return result;
}

function getDiffText(state: KnowledgeDocumentRevision['previousState'] | KnowledgeDocumentRevision['newState']): string {
  if (!state || !state.content) return '';
  const content = state.content as unknown;
  if (typeof content === 'string') return content;
  return extractTextFromJSON(content as JSONContent);
}

export function RevisionHistory({
  revisions,
  currentDocument,
  onRestore,
  onDiff,
  onRollback,
  locale = 'en',
}: RevisionHistoryProps) {
  const [selectedRevision, setSelectedRevision] = useState<KnowledgeDocumentRevision | null>(null);
  const [diffMode, setDiffMode] = useState<'side-by-side' | 'inline'>('side-by-side');
  const [viewMode, setViewMode] = useState<'list' | 'diff'>('list');

  const sortedRevisions = useMemo(() => {
    return [...revisions].sort((a, b) => b.version - a.version);
  }, [revisions]);

  const handleRestore = useCallback(
    (revision: KnowledgeDocumentRevision) => {
      if (window.confirm(`Restore to revision ${revision.version} from ${formatDate(revision.createdAt, locale)}? This will overwrite current content.`)) {
        onRestore(revision);
      }
    },
    [onRestore, locale],
  );

  const handleDiff = useCallback(
    (from: KnowledgeDocumentRevision, to: KnowledgeDocumentRevision) => {
      setSelectedRevision(from);
      setViewMode('diff');
      onDiff?.(from, to);
    },
    [onDiff],
  );

  if (sortedRevisions.length === 0) {
    return (
      <aside className="revision-history" aria-label="Revision history">
        <header className="revision-history-header">
          <h3>Revision History</h3>
        </header>
        <div className="revision-history-empty">
          No revisions yet. Changes will appear here after saving.
        </div>
      </aside>
    );
  }

  const latestRevision = sortedRevisions[0]!;

  return (
    <aside className="revision-history" aria-label="Revision history">
      <header className="revision-history-header">
        <h3>Revision History ({sortedRevisions.length})</h3>
        <div className="revision-history-actions">
          {viewMode === 'diff' && (
            <button type="button" onClick={() => { setViewMode('list'); setSelectedRevision(null); }} className="revision-back-button">
              Back to list
            </button>
          )}
        </div>
      </header>

      {viewMode === 'list' ? (
        <div className="revision-list" role="list" aria-label="Document revisions">
          {sortedRevisions.map((revision) => (
            <article key={revision.publicId} className="revision-item" role="listitem">
              <div className="revision-meta">
                <span className="revision-version">v{revision.version}</span>
                <time className="revision-date" dateTime={revision.createdAt}>
                  {formatDate(revision.createdAt, locale)}
                </time>
                <span className="revision-actor">by {revision.actorPublicId}</span>
              </div>
              {revision.rationale && (
                <p className="revision-rationale">{revision.rationale}</p>
              )}
              <div className="revision-preview">
                <span className="revision-preview-label">Content:</span>
                <span className="revision-preview-text">
                  {revision.newState?.content
                    ? renderMarkdownPreview(extractTextFromJSON(revision.newState.content as JSONContent))
                    : '—'}
                </span>
              </div>
              <div className="revision-actions">
                <button
                  type="button"
                  className="revision-restore-button"
                  onClick={() => handleRestore(revision)}
                  disabled={revision.version === latestRevision.version}
                  aria-label={`Restore to revision ${revision.version}`}
                >
                  {revision.version === latestRevision.version ? 'Current' : 'Restore'}
                </button>
                {onRollback && revision.version !== latestRevision.version && (
                  <RollbackButton
                    revisionVersion={revision.version}
                    locale={locale}
                    onRollback={() => onRollback(revision.version)}
                  />
                )}
                {onDiff && revision.version > 1 && (
                  <button
                    type="button"
                    className="revision-diff-button"
                    onClick={() => handleDiff(sortedRevisions.find(r => r.version === revision.version - 1)!, revision)}
                    aria-label={`Compare revision ${revision.version - 1} to ${revision.version}`}
                  >
                    Compare
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="revision-diff" role="region" aria-label="Revision comparison">
          <header className="revision-diff-header">
            <div className="revision-diff-versions">
              <span className="revision-diff-from">v{selectedRevision?.version ?? '?'}</span>
              <span className="revision-diff-arrow">→</span>
              <span className="revision-diff-to">Current</span>
            </div>
            <div className="revision-diff-controls">
              <label>
                <input
                  type="radio"
                  name="diff-mode"
                  value="side-by-side"
                  checked={diffMode === 'side-by-side'}
                  onChange={() => setDiffMode('side-by-side')}
                />
                Side by side
              </label>
              <label>
                <input
                  type="radio"
                  name="diff-mode"
                  value="inline"
                  checked={diffMode === 'inline'}
                  onChange={() => setDiffMode('inline')}
                />
                Inline
              </label>
            </div>
          </header>

          <div className={`revision-diff-content diff-${diffMode}`}>
            <div className="diff-pane diff-old">
              <h4>Previous (v{selectedRevision?.version})</h4>
              <div className="diff-content-old">
                {selectedRevision && (
                  <>
                    {diffMode === 'side-by-side' ? (
                      computeDiff(
                        getDiffText(selectedRevision.previousState),
                        getDiffText(selectedRevision.newState)
                      ).map((line, idx) => (
                        <div key={idx} className={`diff-line diff-${line.type}`}>
                          <span className="diff-line-number">{idx + 1}</span>
                          <span className="diff-line-content">{line.value || ' '}</span>
                        </div>
                      ))
                    ) : (
                      <pre>{getDiffText(selectedRevision.previousState) || '(no previous state)'}</pre>
                    )}
                  </>
                )}
              </div>
            </div>
            <div className="diff-pane diff-new">
              <h4>Current (v{selectedRevision?.version})</h4>
              <div className="diff-content-new">
                {selectedRevision && (
                  <>
                    {diffMode === 'side-by-side' ? (
                      computeDiff(
                        getDiffText(selectedRevision.previousState),
                        getDiffText(selectedRevision.newState)
                      ).map((line, idx) => (
                        <div key={idx} className={`diff-line diff-${line.type}`}>
                          <span className="diff-line-number">{idx + 1}</span>
                          <span className="diff-line-content">{line.value || ' '}</span>
                        </div>
                      ))
                    ) : (
                      <pre>{getDiffText(selectedRevision.newState) || '(no new state)'}</pre>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <footer className="revision-diff-footer">
            <button type="button" onClick={() => handleRestore(selectedRevision!)} className="revision-restore-button" disabled={!selectedRevision}>
              Restore this version
            </button>
          </footer>
        </div>
      )}
    </aside>
  );
}

export interface RevisionSidebarProps {
  revisions: KnowledgeDocumentRevision[];
  currentDocument: KnowledgeDocument | null;
  onRestore: (revision: KnowledgeDocumentRevision) => void;
  onRollback?: ((targetVersion: number) => Promise<void>) | undefined;
  locale?: 'id' | 'en' | 'ar';
  isOpen: boolean;
  onClose: () => void;
}

export function RevisionSidebar({
  revisions,
  currentDocument,
  onRestore,
  onRollback,
  locale = 'en',
  isOpen,
  onClose,
}: RevisionSidebarProps) {
  return (
    <aside
      className={`revision-sidebar ${isOpen ? 'open' : ''}`}
      role="complementary"
      aria-label="Revision history sidebar"
    >
      <div className="revision-sidebar-header">
        <h2>Revisions</h2>
        <button type="button" className="revision-sidebar-close" onClick={onClose} aria-label="Close revision history">
          ✕
        </button>
      </div>
      <RevisionHistory
        revisions={revisions}
        currentDocument={currentDocument}
        onRestore={onRestore}
        onRollback={onRollback}
        locale={locale}
      />
    </aside>
  );
}