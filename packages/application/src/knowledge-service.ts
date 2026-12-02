import type { PersistencePort } from '@allah-com/ports';

export interface SourceQualityResult {
  readonly publicId: string;
  readonly quality: 'unverified' | 'needs-review' | 'verified' | 'disputed';
}

export class KnowledgeService {
  constructor(private readonly persistence: PersistencePort) {}

  async listSourceQuality(): Promise<readonly SourceQualityResult[]> {
    const page = await this.persistence.repositories.sources.list({ limit: 200 });
    return page.items.map((item) => {
      const source = item as { publicId: string; status?: string };
      return {
        publicId: source.publicId,
        quality: (['unverified', 'needs-review', 'verified', 'disputed'].includes(source.status ?? '')
          ? source.status
          : 'unverified') as SourceQualityResult['quality'],
      };
    });
  }
}
