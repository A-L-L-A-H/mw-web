export const primitives = {
  PaperLayer: { variants: ['default', 'elevated', 'inset', 'bordered'], maxRadiusPx: 4 },
  InkText: { variants: ['display', 'headline', 'title', 'body', 'bodyLarge', 'caption', 'metadata'] },
  CondensedLabel: { tracking: 'wider', uppercase: true },
  MonospaceRef: { font: 'monospace' },
  AsymmetricContainer: { grid: 'editorial' },
  HandDrawnDivider: { style: 'archival-rule' },
  DropCap: { style: 'editorial' },
  Marginalia: { position: 'side' },
} as const;
