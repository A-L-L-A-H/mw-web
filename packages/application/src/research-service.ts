import type { PersistencePort } from '@allah-com/ports';
import { assertResearchInvariant, type ResearchRecord } from '@allah-com/domain';

export class ResearchService {
  constructor(private readonly persistence: PersistencePort) {}

  async listValidRecords(): Promise<readonly ResearchRecord[]> {
    const page = await this.persistence.repositories.research.list({ limit: 200 });
    const records = page.items as unknown as readonly ResearchRecord[];
    for (const record of records) assertResearchInvariant(record);
    return records;
  }
}
