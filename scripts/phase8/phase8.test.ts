import { expect, test } from 'bun:test';
import {
  assertDecisionRecord,
  assertResearchClaim,
  assertResearchGroup,
  separateContribution,
} from '../../packages/domain/src/index';
import {
  assertModerationAction,
  createAuditEvent,
  createDiscussionPost,
  researchRevision,
  submitProposal,
  tallyVotes,
} from '../../packages/application/src/index';
import { EvidenceLedger } from '../../apps/web/src/modules/public/evidence-ledger';
import { TruthVerifier } from '../../apps/web/src/modules/research/truth-verifier';

test('research-claim research-separation research-group research-revision', () => {
  const claim = { publicId: 'C1', projectPublicId: 'P1', statement: 'Source says X', status: 'verified' as const };
  assertResearchClaim(claim);
  expect(separateContribution({ publicId: 'I1', claimPublicId: 'C1', kind: 'hypothesis', statement: 'Maybe' }).kind).toBe('hypothesis');
  assertResearchGroup({ publicId: 'G1', name: 'Atlas Group', memberPublicIds: ['U1', 'U2'] });
  expect(researchRevision('C1', 'status changed', 2).version).toBe(2);
});

test('discussion-threads proposal-submission voting', () => {
  expect(createDiscussionPost({ publicId: 'D1', threadPublicId: 'T1', authorPublicId: 'U1', body: 'A point' }).body).toBe('A point');
  expect(submitProposal('draft', 'submitted')).toBe('submitted');
  const tally = tallyVotes([
    { voterPublicId: 'U1', proposalPublicId: 'P1', choice: 'yes' },
    { voterPublicId: 'U2', proposalPublicId: 'P1', choice: 'no' },
  ]);
  expect(tally).toEqual({ yes: 1, no: 1, abstain: 0 });
});

test('moderation-action audit-log evidence-ledger truth-verifier', () => {
  assertModerationAction('flag', ['community.moderate']);
  expect(createAuditEvent({ publicId: 'A1', action: 'hide', actorPublicId: 'U1', reason: 'policy', timestamp: '2026-12-02' }).reason).toBe('policy');
  const entries = [{ claimId: 'C1', sourceId: 'S1', status: 'verified' }];
  expect(JSON.stringify(EvidenceLedger({ entries }))).toContain('C1');
  expect(JSON.stringify(TruthVerifier({ claimId: 'C1', status: 'verified' }))).toContain('verified');
});

test('governance-decision', () => {
  assertDecisionRecord({ publicId: 'DEC1', proposalPublicId: 'P1', decision: 'accepted', rationale: 'Evidence supports it', decidedBy: ['U1'] });
});
