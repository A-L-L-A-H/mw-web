'use client';

import { useState } from 'react';
import type { KnowledgeDocumentStatus } from '@allah-com/domain';
import { useDocumentsApi } from '@allah-com/api-client';
import { apiClient } from '../lib/api-client';
import { useAuth } from '../lib/auth-context';
import { Button, Input, Field, Alert } from '@moonwitness/ui';

export interface PublishWorkflowProps {
  readonly document: {
    readonly publicId: string;
    readonly status: string;
  };
  /** Roles are advisory for rendering only; API middleware enforces access. */
  readonly roles?: readonly string[];
  readonly onStatusChange?: (status: KnowledgeDocumentStatus) => void;
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  review: 'In review',
  published: 'Published',
  archived: 'Archived',
};

function toLocalDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Status badge and role-aware publishing controls. The server remains the
 * authority: these buttons only reflect what the current roles are likely to
 * permit, and every action returns 403 when the session lacks permission.
 */
export function PublishWorkflow({ document, roles, onStatusChange }: PublishWorkflowProps) {
  const auth = useAuth();
  const effectiveRoles = roles ?? auth.roles;
  const api = useDocumentsApi(apiClient);
  const submitReview = api.useSubmitReview();
  const approve = api.useApproveDocument();
  const reject = api.useRejectDocument();
  const archive = api.useArchiveDocument();
  const schedule = api.useScheduleDocument();
  const [reviewNote, setReviewNote] = useState('');
  const [scheduleAt, setScheduleAt] = useState(() => toLocalDateTime(new Date(Date.now() + 60 * 60 * 1000)));
  const [error, setError] = useState<string | null>(null);

  const canEdit = effectiveRoles.some((role) => ['CONTRIBUTOR', 'EDITOR', 'ADMIN', 'SUPER_ADMIN'].includes(role));
  const canPublish = effectiveRoles.some((role) => ['EDITOR', 'ADMIN', 'SUPER_ADMIN'].includes(role));
  const status = document.status as KnowledgeDocumentStatus;

  const run = async (action: () => Promise<unknown>, nextStatus: KnowledgeDocumentStatus) => {
    setError(null);
    try {
      await action();
      onStatusChange?.(nextStatus);
    } catch {
      setError('Action failed. Check your permissions and document status.');
    }
  };

  return (
    <div className="publish-workflow">
      <span className={`document-status status-${status}`}>{STATUS_LABELS[status] ?? status}</span>

      {canEdit && status === 'draft' && (
        <Button
          type="button"
          onClick={() => void run(() => submitReview.mutateAsync({ publicId: document.publicId, data: {} }), 'review')}
          disabled={submitReview.isPending}
        >
          Submit for review
        </Button>
      )}

      {canPublish && status === 'review' && (
        <>
          <Button
            type="button"
            onClick={() => void run(() => approve.mutateAsync({ publicId: document.publicId, data: { reviewNote: reviewNote || undefined } }), 'published')}
            disabled={approve.isPending}
          >
            Approve &amp; publish
          </Button>
          <Button
            type="button"
            onClick={() => void run(() => reject.mutateAsync({ publicId: document.publicId, data: { reviewNote: reviewNote || undefined } }), 'draft')}
            disabled={reject.isPending}
          >
            Request changes
          </Button>
          <Field label="Review note" htmlFor={`review-note-${document.publicId}`}>
            <Input
              id={`review-note-${document.publicId}`}
              type="text"
              value={reviewNote}
              maxLength={1000}
              onChange={(event) => setReviewNote(event.target.value)}
            />
          </Field>
        </>
      )}

      {canPublish && (status === 'review' || status === 'published') && (
        <div className="schedule-controls">
          <Field label="Schedule" htmlFor={`schedule-${document.publicId}`}>
            <Input
              id={`schedule-${document.publicId}`}
              type="datetime-local"
              value={scheduleAt}
              onChange={(event) => setScheduleAt(event.target.value)}
            />
          </Field>
          <Button
            type="button"
            disabled={schedule.isPending}
            onClick={() => {
              const publishAt = new Date(scheduleAt);
              if (Number.isNaN(publishAt.getTime())) {
                setError('Choose a valid date and time.');
                return;
              }
              void run(
                () => schedule.mutateAsync({ publicId: document.publicId, data: { publishAt: publishAt.toISOString(), action: 'publish' } }),
                status,
              );
            }}
          >
            Schedule publication
          </Button>
        </div>
      )}

      {canPublish && status === 'published' && (
        <Button
          type="button"
          onClick={() => void run(() => archive.mutateAsync({ publicId: document.publicId, data: {} }), 'archived')}
          disabled={archive.isPending}
        >
          Archive
        </Button>
      )}

      {canPublish && status === 'archived' && (
        <Button
          type="button"
          onClick={() => void run(() => submitReview.mutateAsync({ publicId: document.publicId, data: {} }), 'review')}
          disabled={submitReview.isPending}
        >
          Restore to review
        </Button>
      )}

      {error && <Alert variant="destructive">{error}</Alert>}
    </div>
  );
}