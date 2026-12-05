import type { Pool } from 'pg';
import type {
  CreateJobInput,
  CreateQuoteInput,
  JobWithRelations,
  ListJobsFilters,
  MilestoneStatus,
  PricingBenchmark,
  QuoteLineItem,
  QuoteStatus,
  RepairCategory,
  RepairJob,
  RepairMilestone,
  RepairPhoto,
  RepairQuote,
  RepairStatus,
  UpdateMilestoneInput,
} from '@cognimesh/shared-types';

export class RepairRepository {
  constructor(private readonly pool: Pool) {}

  async findJobs(
    filters: ListJobsFilters,
    userId: string,
    role: string
  ): Promise<RepairJob[]> {
    const { category, status, providerId, page = 1, pageSize = 20 } = filters;
    const offset = (page - 1) * pageSize;

    let accessClause = '';
    const accessParams: unknown[] = [];
    if (role === 'customer') {
      accessClause = `WHERE rj.customer_id = $${accessParams.push(userId)}`;
    } else if (role === 'provider') {
      accessClause = `WHERE rj.provider_id = $${accessParams.push(userId)}`;
    }

    const conditions: string[] = [];
    const params: unknown[] = [...accessParams];

    if (category) {
      conditions.push(`rj.category = $${params.push(category)}`);
    }
    if (status) {
      conditions.push(`rj.status = $${params.push(status)}`);
    }
    if (providerId && role !== 'provider') {
      conditions.push(`rj.provider_id = $${params.push(providerId)}`);
    }

    const whereClause =
      conditions.length > 0
        ? `${accessClause} AND ${conditions.join(' AND ')}`
        : accessClause || 'WHERE true';

    const result = await this.pool.query<RepairJob>(
      `SELECT
         id, customer_id as "customerId", provider_id as "providerId",
         category, title, description, status,
         address_city as "addressCity", address_state as "addressState",
         address_zip as "addressZip", approved_quote_id as "approvedQuoteId",
         estimated_completion_at as "estimatedCompletionAt",
         created_at as "createdAt", updated_at as "updatedAt"
       FROM repair_jobs rj
       ${whereClause}
       ORDER BY rj.updated_at DESC
       LIMIT $${params.push(pageSize)} OFFSET $${params.push(offset)}`,
      params
    );
    return result.rows;
  }

  async findJobById(
    jobId: string,
    userId: string,
    role: string
  ): Promise<JobWithRelations | null> {
    let accessClause = '';
    const params: unknown[] = [jobId];
    if (role === 'customer') {
      accessClause = 'WHERE rj.id = $1 AND rj.customer_id = $2';
      params.push(userId);
    } else if (role === 'provider') {
      accessClause = 'WHERE rj.id = $1 AND rj.provider_id = $2';
      params.push(userId);
    } else {
      accessClause = 'WHERE rj.id = $1';
    }

    const jobResult = await this.pool.query<RepairJob>(
      `SELECT
         id, customer_id as "customerId", provider_id as "providerId",
         category, title, description, status,
         address_city as "addressCity", address_state as "addressState",
         address_zip as "addressZip", approved_quote_id as "approvedQuoteId",
         estimated_completion_at as "estimatedCompletionAt",
         created_at as "createdAt", updated_at as "updatedAt"
       FROM repair_jobs rj
       ${accessClause}`,
      params
    );
    if (jobResult.rows.length === 0) return null;
    const row = jobResult.rows[0];
    const job = { id: row.id as string, ...row } as RepairJob & { id: string };

    const [quotesResult, milestonesResult, photosResult] = await Promise.all([
      this.pool.query<RepairQuote>(
        `SELECT
           id, job_id as "jobId", provider_id as "providerId", status,
           total_amount as "totalAmount", currency,
           plain_language_summary as "plainLanguageSummary",
           created_at as "createdAt", approved_at as "approvedAt"
         FROM repair_quotes
         WHERE job_id = $1
         ORDER BY created_at ASC`,
        [jobId]
      ),
      this.pool.query<RepairMilestone>(
        `SELECT
           id, job_id as "jobId", title, description, status,
           order_index as "orderIndex", due_at as "dueAt",
           completed_at as "completedAt"
         FROM repair_milestones
         WHERE job_id = $1
         ORDER BY order_index ASC`,
        [jobId]
      ),
      this.pool.query<RepairPhoto>(
        `SELECT
           id, job_id as "jobId", milestone_id as "milestoneId",
           url, caption, taken_at as "takenAt"
         FROM repair_photos
         WHERE job_id = $1
         ORDER BY taken_at DESC NULLS LAST, created_at DESC`,
        [jobId]
      ),
    ]);

    const quotesWithItems: RepairQuote[] = [];
    for (const quote of quotesResult.rows) {
      const itemsResult = await this.pool.query<QuoteLineItem>(
        `SELECT
           id, quote_id as "quoteId", technical_description as "technicalDescription",
           plain_language_description as "plainLanguageDescription", category,
           quantity, unit_price as "unitPrice", line_total as "lineTotal",
           benchmark_low as "benchmarkLow", benchmark_mid as "benchmarkMid",
           benchmark_high as "benchmarkHigh", overcharge_flag as "overchargeFlag"
         FROM repair_quote_line_items
         WHERE quote_id = $1
         ORDER BY id ASC`,
        [quote.id]
      );
      quotesWithItems.push({ ...quote, lineItems: itemsResult.rows });
    }

    return {
      ...job,
      quotes: quotesWithItems,
      milestones: milestonesResult.rows,
      photos: photosResult.rows,
    };
  }

  async createJob(
    input: CreateJobInput,
    customerId: string
  ): Promise<RepairJob> {
    const result = await this.pool.query<RepairJob>(
      `INSERT INTO repair_jobs
         (customer_id, category, title, description,
          address_city, address_state, address_zip, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'quoted')
       RETURNING
         id, customer_id as "customerId", provider_id as "providerId",
         category, title, description, status,
         address_city as "addressCity", address_state as "addressState",
         address_zip as "addressZip", approved_quote_id as "approvedQuoteId",
         estimated_completion_at as "estimatedCompletionAt",
         created_at as "createdAt", updated_at as "updatedAt"`,
      [
        customerId,
        input.category,
        input.title,
        input.description,
        input.addressCity,
        input.addressState,
        input.addressZip,
      ]
    );
    return result.rows[0]!;
  }

  async updateJob(
    jobId: string,
    input: {
      title?: string;
      description?: string | null;
      category?: RepairCategory;
    },
    userId: string,
    role: string
  ): Promise<RepairJob | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.title !== undefined) {
      sets.push(`title = $${params.push(input.title)}`);
    }
    if (input.description !== undefined) {
      sets.push(`description = $${params.push(input.description)}`);
    }
    if (input.category !== undefined) {
      sets.push(`category = $${params.push(input.category)}`);
    }
    if (sets.length === 0) return this.findJobById(jobId, userId, role);

    let accessClause = '';
    if (role === 'customer') {
      accessClause = `WHERE id = $${params.push(jobId)} AND customer_id = $${params.push(userId)}`;
    } else if (role === 'admin') {
      accessClause = `WHERE id = $${params.push(jobId)}`;
    } else {
      return null;
    }

    const result = await this.pool.query<RepairJob>(
      `UPDATE repair_jobs
       SET ${sets.join(', ')}, updated_at = NOW()
       ${accessClause}
       RETURNING
         id, customer_id as "customerId", provider_id as "providerId",
         category, title, description, status,
         address_city as "addressCity", address_state as "addressState",
         address_zip as "addressZip", approved_quote_id as "approvedQuoteId",
         estimated_completion_at as "estimatedCompletionAt",
         created_at as "createdAt", updated_at as "updatedAt"`,
      params
    );
    return result.rows[0] ?? null;
  }

  async createQuote(input: CreateQuoteInput): Promise<RepairQuote> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const quoteResult = await client.query<RepairQuote>(
        `INSERT INTO repair_quotes
           (job_id, provider_id, status, total_amount, currency)
         VALUES ($1, $2, 'sent', $3, $4)
         RETURNING
           id, job_id as "jobId", provider_id as "providerId", status,
           total_amount as "totalAmount", currency,
           plain_language_summary as "plainLanguageSummary",
           created_at as "createdAt", approved_at as "approvedAt"`,
        [input.jobId, input.providerId, input.totalAmount, input.currency ?? 'USD']
      );
      const quote = quoteResult.rows[0]!;

      for (const item of input.lineItems) {
        await client.query(
          `INSERT INTO repair_quote_line_items
             (quote_id, technical_description, plain_language_description,
              category, quantity, unit_price, line_total,
              benchmark_low, benchmark_mid, benchmark_high, overcharge_flag)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            quote.id,
            item.technicalDescription,
            item.plainLanguageDescription,
            item.category,
            item.quantity,
            item.unitPrice,
            item.lineTotal,
            item.benchmarkLow,
            item.benchmarkMid,
            item.benchmarkHigh,
            item.overchargeFlag,
          ]
        );
      }

      await client.query('COMMIT');
      return quote;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async approveQuote(
    quoteId: string,
    customerId: string,
    approve: boolean
  ): Promise<RepairQuote | null> {
    const status: QuoteStatus = approve ? 'approved' : 'rejected';
    const result = await this.pool.query<RepairQuote>(
      `UPDATE repair_quotes
       SET status = $1,
           approved_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE NULL END
       WHERE id = $2
         AND job_id IN (SELECT id FROM repair_jobs WHERE customer_id = $3)
       RETURNING
         id, job_id as "jobId", provider_id as "providerId", status,
         total_amount as "totalAmount", currency,
         plain_language_summary as "plainLanguageSummary",
         created_at as "createdAt", approved_at as "approvedAt"`,
      [status, quoteId, customerId]
    );
    return result.rows[0] ?? null;
  }

  async createMilestone(input: UpdateMilestoneInput): Promise<RepairMilestone> {
    const result = await this.pool.query<RepairMilestone>(
      `INSERT INTO repair_milestones
         (job_id, title, description, status, order_index, due_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING
         id, job_id as "jobId", title, description, status,
         order_index as "orderIndex", due_at as "dueAt",
         completed_at as "completedAt"`,
      [
        input.jobId,
        input.title,
        input.description,
        input.status,
        input.orderIndex,
        input.dueAt,
      ]
    );
    return result.rows[0]!;
  }

  async updateMilestone(
    milestoneId: string,
    input: {
      title?: string;
      description?: string | null;
      status?: MilestoneStatus;
    },
    completedAt: Date | null
  ): Promise<RepairMilestone | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.title !== undefined) {
      sets.push(`title = $${params.push(input.title)}`);
    }
    if (input.description !== undefined) {
      sets.push(`description = $${params.push(input.description)}`);
    }
    if (input.status !== undefined) {
      sets.push(`status = $${params.push(input.status)}`);
    }
    if (completedAt !== null) {
      sets.push(`completed_at = $${params.push(completedAt)}`);
    } else if (input.status === 'completed') {
      sets.push(`completed_at = NOW()`);
    } else if (input.status !== 'completed') {
      sets.push(`completed_at = NULL`);
    }
    if (sets.length === 0) {
      const current = await this.pool.query<RepairMilestone>(
        `SELECT
           id, job_id as "jobId", title, description, status,
           order_index as "orderIndex", due_at as "dueAt",
           completed_at as "completedAt"
         FROM repair_milestones WHERE id = $1`,
        [milestoneId]
      );
      return current.rows[0] ?? null;
    }

    const result = await this.pool.query<RepairMilestone>(
      `UPDATE repair_milestones
       SET ${sets.join(', ')}
       WHERE id = $${params.push(milestoneId)}
       RETURNING
         id, job_id as "jobId", title, description, status,
         order_index as "orderIndex", due_at as "dueAt",
         completed_at as "completedAt"`,
      params
    );
    return result.rows[0] ?? null;
  }

  async findBenchmarks(query: {
    category?: RepairCategory;
    serviceType?: string;
    region?: string;
  }): Promise<PricingBenchmark[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (query.category) {
      conditions.push(`category = $${params.push(query.category)}`);
    }
    if (query.serviceType) {
      conditions.push(`service_type = $${params.push(query.serviceType)}`);
    }
    if (query.region) {
      conditions.push(`region ILIKE $${params.push(`%${query.region}%`)}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await this.pool.query<PricingBenchmark>(
      `SELECT
         id, category, service_type as "serviceType", region, low, mid, high,
         currency, updated_at as "updatedAt"
       FROM pricing_benchmarks
       ${whereClause}
       ORDER BY category, service_type, region`,
      params
    );
    return result.rows;
  }

  async createPhoto(input: {
    jobId: string;
    milestoneId: string | null;
    url: string;
    caption: string | null;
    takenAt: string | null;
  }): Promise<RepairPhoto> {
    const result = await this.pool.query<RepairPhoto>(
      `INSERT INTO repair_photos
         (job_id, milestone_id, url, caption, taken_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id, job_id as "jobId", milestone_id as "milestoneId",
         url, caption, taken_at as "takenAt"`,
      [input.jobId, input.milestoneId, input.url, input.caption, input.takenAt]
    );
    return result.rows[0]!;
  }

  async setJobProvider(
    jobId: string,
    providerId: string | null
  ): Promise<void> {
    await this.pool.query(
      `UPDATE repair_jobs SET provider_id = $1, updated_at = NOW() WHERE id = $2`,
      [providerId, jobId]
    );
  }

  async updateJobStatus(
    jobId: string,
    status: RepairStatus
  ): Promise<void> {
    await this.pool.query(
      `UPDATE repair_jobs SET status = $1, updated_at = NOW() WHERE id = $2`,
      [status, jobId]
    );
  }
}