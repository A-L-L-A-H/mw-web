export const ONTOLOGY_LABEL_LOCALES = ['id', 'en', 'ar'] as const;

export function requireOntologyLabels(labels: Record<string, string | undefined>): { id: string; en: string; ar: string } {
  for (const locale of ONTOLOGY_LABEL_LOCALES) {
    if (!labels[locale]?.trim()) throw new Error(`missing ${locale} ontology label`);
  }
  return { id: labels.id!, en: labels.en!, ar: labels.ar! };
}
