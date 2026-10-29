import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import MeiliSearch from 'meilisearch';

/**
 * Meilisearch is OPTIONAL in the no-Docker setup.
 *
 * It only activates when MEILI_HOST is set in the environment. When disabled,
 * every method is a safe no-op and `search()` returns an empty result set — the
 * app boots and runs fine without a search server. Callers (e.g. JobsService)
 * fall back to plain Postgres queries.
 */
@Injectable()
export class SearchService implements OnModuleInit {
  private readonly logger = new Logger(SearchService.name);
  private client?: MeiliSearch;
  private readonly enabled: boolean;

  constructor(private readonly config: ConfigService) {
    const host = config.get<string>('MEILI_HOST');
    this.enabled = !!host;
    if (this.enabled) {
      this.client = new MeiliSearch({
        host: host as string,
        apiKey: config.get<string>('MEILI_MASTER_KEY') ?? '',
      });
    }
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  async onModuleInit() {
    if (!this.enabled) {
      this.logger.log('Search disabled (MEILI_HOST not set) — using Postgres fallback');
      return;
    }
    await this.ensureIndexes();
  }

  private async ensureIndexes() {
    if (!this.client) return;
    const indexes = [
      { uid: 'jobs', primaryKey: 'id', searchableAttributes: ['title', 'company', 'description', 'skills'], filterableAttributes: ['provider', 'workMode', 'employmentType', 'isActive'] },
      { uid: 'freelance', primaryKey: 'id', searchableAttributes: ['title', 'client', 'description', 'skills'], filterableAttributes: ['provider', 'isActive'] },
      { uid: 'leads', primaryKey: 'id', searchableAttributes: ['companyName', 'website', 'industry', 'contactName'], filterableAttributes: ['status', 'userId'] },
    ];

    for (const index of indexes) {
      const { uid, primaryKey, searchableAttributes, filterableAttributes } = index;
      try {
        await this.client.createIndex(uid, { primaryKey });
        const idx = this.client.index(uid);
        await idx.updateSettings({ searchableAttributes, filterableAttributes });
        this.logger.log(`Search index '${uid}' ready`);
      } catch (e: any) {
        if (!e.message?.includes('already exists')) {
          this.logger.warn(`Search index '${uid}': ${e.message}`);
        }
      }
    }
  }

  async index(indexName: string, documents: any[]) {
    if (!this.client) return null;
    return this.client.index(indexName).addDocuments(documents);
  }

  async search(indexName: string, query: string, options?: any) {
    if (!this.client) {
      return { hits: [], estimatedTotalHits: 0, query, processingTimeMs: 0 };
    }
    return this.client.index(indexName).search(query, options);
  }

  async deleteDocument(indexName: string, id: string) {
    if (!this.client) return null;
    return this.client.index(indexName).deleteDocument(id);
  }

  async updateDocument(indexName: string, document: any) {
    if (!this.client) return null;
    return this.client.index(indexName).updateDocuments([document]);
  }
}
