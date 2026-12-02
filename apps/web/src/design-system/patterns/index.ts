export const patterns = {
  ConceptCard: { composedOf: ['PaperLayer', 'InkText', 'CondensedLabel'] },
  DocumentCard: { composedOf: ['PaperLayer', 'InkText', 'MonospaceRef'] },
  ResearchCard: { composedOf: ['PaperLayer', 'InkText', 'Badge'] },
  DiscussionThread: { composedOf: ['PaperLayer', 'InkText', 'Avatar'] },
  ContributionProposal: { composedOf: ['PaperLayer', 'InkText', 'Button'] },
  GraphVisualization: { composedOf: ['PaperLayer', 'HandDrawnDivider'] },
  ReadingExperience: { composedOf: ['PaperLayer', 'DropCap', 'Marginalia'] },
  EditorialWorkspace: { composedOf: ['AsymmetricContainer', 'Tabs'] },
} as const;
