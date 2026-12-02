export const publicResearchProjects = [
  { id: 'RES-001', title: 'Atlas Concept Mapping', status: 'active' },
  { id: 'RES-002', title: 'Source Integrity Survey', status: 'published' },
] as const;

export function ResearchIndex() {
  return <ul>{publicResearchProjects.map((project) => <li key={project.id}>{project.title} — {project.status}</li>)}</ul>;
}
