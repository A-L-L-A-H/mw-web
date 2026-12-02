import type { PublicId } from '../shared/public-id';

export type ReportReason = 'harm' | 'spam' | 'misinformation' | 'rights' | 'other';
export type ReportStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

export interface ModerationReport {
  readonly publicId: PublicId;
  readonly targetPublicId: PublicId;
  readonly reporterPublicId: PublicId;
  readonly reason: ReportReason;
  readonly detail: string;
  readonly status: ReportStatus;
}

export interface ModerationAction {
  readonly publicId: PublicId;
  readonly reportPublicId: PublicId;
  readonly moderatorPublicId: PublicId;
  readonly action: 'warn' | 'hide' | 'restore' | 'ban';
  readonly note: string;
}

export function assertReportInvariant(report: ModerationReport): void {
  if (!report.detail.trim()) throw new Error('moderation report detail required');
  if (report.targetPublicId === report.reporterPublicId) throw new Error('self-report not allowed');
}

export function assertActionInvariant(action: ModerationAction, report: ModerationReport): void {
  if (action.reportPublicId !== report.publicId) throw new Error('moderation action report mismatch');
  if (!action.note.trim()) throw new Error('moderation action note required');
  if (report.status === 'resolved' || report.status === 'dismissed') throw new Error('cannot act on closed report');
}
