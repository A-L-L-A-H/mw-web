'use client';

import { useState } from 'react';

interface RollbackButtonProps {
  readonly revisionVersion: number;
  readonly onRollback: () => Promise<void>;
  readonly locale?: 'id' | 'en' | 'ar';
}

const LOCALES: Record<string, { confirm: string; rollingBack: string; rolledBack: string; failed: string }> = {
  id: { confirm: 'Apakah Anda yakin ingin memulihkan ke versi ini?', rollingBack: 'Memulihkan…', rolledBack: 'Berhasil dipulihkan', failed: 'Gagal memulihkan' },
  en: { confirm: 'Are you sure you want to roll back to this version?', rollingBack: 'Rolling back…', rolledBack: 'Rolled back successfully', failed: 'Rollback failed' },
  ar: { confirm: 'هل أنت متأكد من استعادة هذا الإصدار؟', rollingBack: 'جاري الاستعادة…', rolledBack: 'تم الاستعادة بنجاح', failed: 'فشل الاستعادة' },
};

export function RollbackButton({ revisionVersion, onRollback, locale = 'en' }: RollbackButtonProps) {
  const [isPending, setIsPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const texts = LOCALES[locale] ?? LOCALES.en!;

  const handleRollback = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    setFeedback(null);
    setIsPending(true);
    try {
      await onRollback();
      setFeedback({ type: 'success', message: texts.rolledBack });
    } catch {
      setFeedback({ type: 'error', message: texts.failed });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="rollback-button-group">
      {feedback ? (
        <div className={`rollback-feedback ${feedback.type}`}>{feedback.message}</div>
      ) : confirming ? (
        <div className="rollback-confirm">
          <span>{texts.confirm}</span>
          <button type="button" className="rollback-confirm-yes" onClick={handleRollback} disabled={isPending}>
            {isPending ? texts.rollingBack : 'Yes, rollback'}
          </button>
          <button type="button" className="rollback-confirm-no" onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="revision-rollback-button"
          onClick={() => setConfirming(true)}
          disabled={isPending}
          aria-label={`Rollback to revision ${revisionVersion}`}
        >
          Rollback
        </button>
      )}
    </div>
  );
}