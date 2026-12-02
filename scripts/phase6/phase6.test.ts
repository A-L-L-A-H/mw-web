import { expect, test } from 'bun:test';
import { MemberShell } from '../../apps/web/src/modules/member/shell';
import { ContributorShell } from '../../apps/web/src/modules/contributor/shell';
import { ResearchShell } from '../../apps/web/src/modules/research/shell';
import { AdminShell } from '../../apps/web/src/modules/admin/shell';
import { ConceptEditor } from '../../apps/web/src/modules/contributor/concept-editor';
import { RelationshipEditor } from '../../apps/web/src/modules/contributor/relationship-editor';
import { SourceEditor } from '../../apps/web/src/modules/contributor/source-editor';
import { ResearchClaimEditor } from '../../apps/web/src/modules/research/claim-editor';
import { DiscussionUI } from '../../apps/web/src/modules/community/discussion';
import { GovernanceProposalUI } from '../../apps/web/src/modules/community/proposal';

const render = (node: unknown) => {
  const seen: unknown[] = [];
  const walk = (value: unknown): void => {
    if (!value || typeof value !== 'object') {
      if (typeof value === 'string') seen.push(value);
      return;
    }
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (typeof (value as { type?: unknown }).type === 'function' && 'props' in (value as Record<string, unknown>)) {
      const element = value as { type: (props: Record<string, unknown>) => unknown; props: Record<string, unknown> };
      walk(element.type(element.props));
      walk(element.props);
      return;
    }
    for (const item of Object.values(value as Record<string, unknown>)) walk(item);
  };
  walk(node);
  return Array.from(new Set(seen)).join(' | ');
};

test('member-shell contributor-shell research-shell', () => {
  expect(render(MemberShell({ permissions: ['ontology.read'] }))).toContain('Member Workspace');
  expect(render(ContributorShell({ permissions: ['ontology.concept.create'] }))).toContain('Contributor Workspace');
  expect(render(ResearchShell({ permissions: ['research.read'] }))).toContain('Research Workspace');
});

test('admin-shell admin-tabs default-deny', () => {
  const denied = render(AdminShell({ permissions: [] }));
  expect(denied).toContain('Administrator access required.');
  expect(denied).not.toContain('Audit Log');
  const allowed = render(AdminShell({ permissions: ['admin.access'] }));
  for (const label of ['Overview', 'Users', 'Roles', 'Content', 'Moderation', 'Settings', 'Audit Log', 'Backup', 'I18N']) {
    expect(allowed).toContain(label);
  }
});

test('editors discussion-ui proposal-ui', () => {
  expect(render(ConceptEditor({ conceptId: 'CONCEPT-001' }))).toContain('CONCEPT-001');
  expect(render(RelationshipEditor({ fromId: 'CONCEPT-001' }))).toContain('CONCEPT-001');
  expect(render(SourceEditor({ conceptId: 'CONCEPT-001' }))).toContain('CONCEPT-001');
  expect(render(ResearchClaimEditor({ projectId: 'RES-001' }))).toContain('RES-001');
  expect(render(DiscussionUI({ topic: 'Source integrity' }))).toContain('Source integrity');
  expect(render(GovernanceProposalUI({ proposalId: 'PROP-001' }))).toContain('PROP-001');
});
