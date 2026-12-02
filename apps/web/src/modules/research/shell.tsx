import { canAccessResearch } from '../../middleware/research';

export function ResearchShell({ permissions }: { readonly permissions: readonly string[] }) {
  if (!canAccessResearch(permissions)) {
    return <section aria-label="Access denied">Research access required.</section>;
  }
  return <section aria-label="Research workspace"><h1>Research Workspace</h1><p>Questions, evidence, and interpretations.</p></section>;
}
