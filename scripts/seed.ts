export interface SeedRecord {
  readonly collection: string;
  readonly publicId: string;
  readonly values: Readonly<Record<string, unknown>>;
}

export interface SeedDataset {
  readonly illustrative: true;
  readonly generatedAt: 'deterministic-dry-run';
  readonly records: readonly SeedRecord[];
  readonly counts: Readonly<Record<string, number>>;
}

const locale = (id: string, en: string, ar: string) => ({ id, en, ar });

const conceptLabels = [
  locale('Kebenaran', 'Truth', 'الحقيقة'),
  locale('Ilmu', 'Knowledge', 'العلم'),
  locale('Rahmat', 'Mercy', 'الرحمة'),
  locale('Keadilan', 'Justice', 'العدل'),
  locale('Amanah', 'Trust', 'الأمانة'),
  locale('Ihsan', 'Excellence', 'الإحسان'),
  locale('Hikmah', 'Wisdom', 'الحكمة'),
  locale('Sabar', 'Patience', 'الصبر'),
  locale('Ilham', 'Inspiration', 'الإلهام'),
  locale('Ukhuwah', 'Brotherhood', 'الأخوة'),
];

function concept(i: number): SeedRecord {
  const labels = conceptLabels[i]!;
  return {
    collection: 'concepts',
    publicId: `ILLUSTRATIVE-CONCEPT-${String(i + 1).padStart(2, '0')}`,
    values: {
      locale: 'en',
      slug: `illustrative-concept-${i + 1}`,
      status: 'published',
      labels,
      summary: locale(
        'Contoh konsep untuk pengembangan; bukan referensi otoritatif.',
        'Illustrative concept for development; not an authoritative reference.',
        'مفهوم توضيحي للتطوير؛ ليس مرجعًا موثوقًا.',
      ),
      illustrative: true,
    },
  };
}

function relationship(i: number): SeedRecord {
  const from = `ILLUSTRATIVE-CONCEPT-${String((i % 10) + 1).padStart(2, '0')}`;
  const to = `ILLUSTRATIVE-CONCEPT-${String(((i + 1) % 10) + 1).padStart(2, '0')}`;
  return {
    collection: 'concept_relationships',
    publicId: `ILLUSTRATIVE-RELATIONSHIP-${String(i + 1).padStart(2, '0')}`,
    values: {
      locale: 'en', from_concept: from, to_concept: to,
      relation_type: 'ILLUSTRATIVE-RELATED-TO', is_directed: false, illustrative: true,
    },
  };
}

function document(i: number): SeedRecord {
  return {
    collection: 'knowledge_documents',
    publicId: `ILLUSTRATIVE-DOCUMENT-${String(i + 1).padStart(2, '0')}`,
    values: {
      locale: 'en',
      title: `Illustrative Knowledge Document ${i + 1}`,
      body: 'Illustrative body text for development only. No authoritative citation or sacred text is asserted.',
      illustrative: true,
    },
  };
}

function reference(i: number): SeedRecord {
  return {
    collection: 'sources',
    publicId: `ILLUSTRATIVE-REFERENCE-${String(i + 1).padStart(2, '0')}`,
    values: {
      locale: 'en', title: `Illustrative Example Reference ${i + 1}`, kind: 'example',
      locator: `illustrative://reference/${i + 1}`, status: 'unverified', illustrative: true,
    },
  };
}

function collection(i: number): SeedRecord {
  return {
    collection: 'collections',
    publicId: `ILLUSTRATIVE-COLLECTION-${String(i + 1).padStart(2, '0')}`,
    values: { locale: 'en', title: `Illustrative Collection ${i + 1}`, illustrative: true },
  };
}

function researchProject(i: number): SeedRecord {
  return {
    collection: 'research_projects',
    publicId: `ILLUSTRATIVE-RESEARCH-${String(i + 1).padStart(2, '0')}`,
    values: { locale: 'en', title: `Illustrative Research Project ${i + 1}`, description: 'Illustrative research project for development only.', illustrative: true },
  };
}

function discussion(i: number): SeedRecord {
  return {
    collection: 'discussions',
    publicId: `ILLUSTRATIVE-DISCUSSION-${String(i + 1).padStart(2, '0')}`,
    values: { locale: 'en', title: `Illustrative Discussion ${i + 1}`, illustrative: true },
  };
}

function proposal(i: number): SeedRecord {
  return {
    collection: 'contribution_proposals',
    publicId: `ILLUSTRATIVE-PROPOSAL-${String(i + 1).padStart(2, '0')}`,
    values: {
      locale: 'en', proposal_type: 'decision', title: `Illustrative Contribution Proposal ${i + 1}`,
      status: 'draft', illustrative: true,
    },
  };
}

const records: SeedRecord[] = [
  ...conceptLabels.map((_, i) => concept(i)),
  ...Array.from({ length: 12 }, (_, i) => relationship(i)),
  ...Array.from({ length: 5 }, (_, i) => document(i)),
  ...Array.from({ length: 5 }, (_, i) => reference(i)),
  ...Array.from({ length: 2 }, (_, i) => collection(i)),
  ...Array.from({ length: 2 }, (_, i) => researchProject(i)),
  ...Array.from({ length: 3 }, (_, i) => discussion(i)),
  ...Array.from({ length: 3 }, (_, i) => proposal(i)),
  {
    collection: 'proposal_types', publicId: 'CANONICAL-PROPOSAL-TYPE-DECISION',
    values: { locale: 'en', name: 'decision', is_canonical: true, illustrative: true },
  },
];

export const seedDataset: SeedDataset = {
  illustrative: true,
  generatedAt: 'deterministic-dry-run',
  records,
  counts: records.reduce<Record<string, number>>((acc, record) => {
    acc[record.collection] = (acc[record.collection] ?? 0) + 1;
    return acc;
  }, {}),
};

export const minimumCoverage = {
  concepts: 10,
  relationships: 12,
  documents: 5,
  references: 5,
  collections: 2,
  researchProjects: 2,
  discussions: 3,
  proposals: 3,
} as const;
