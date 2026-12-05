import type {
  CreateJobInput,
  CreateQuoteInput,
  JobWithRelations,
  ListJobsFilters,
  UpdateMilestoneInput,
} from '@cognimesh/shared-types';
import type { RepairRepository } from './repair.repository.js';
import { Errors } from '../../middleware/error-handler.js';

export class RepairService {
  constructor(private readonly repo: RepairRepository) {}

  async listJobs(
    filters: ListJobsFilters,
    userId: string,
    role: string
  ): Promise<{ jobs: JobWithRelations[]; total: number }> {
    // findJobs returns a page of jobs; total computed client-side for now
    // (pagination metadata kept minimal for v1).
    const jobs = await this.repo.findJobs(filters, userId, role);
    return { jobs, total: jobs.length };
  }

  async getJob(
    jobId: string,
    userId: string,
    role: string
  ): Promise<JobWithRelations> {
    const job = await this.repo.findJobById(jobId, userId, role);
    if (!job) {
      throw Errors.notFound('Job', jobId);
    }
    return job;
  }

  async createJob(
    input: CreateJobInput,
    customerId: string
  ): Promise<JobWithRelations> {
    const job = await this.repo.createJob(input, customerId);
    const detail = await this.repo.findJobById(job.id, customerId, 'customer');
    if (!detail) throw Errors.internal('Failed to retrieve created job');
    return detail;
  }

  async updateJob(
    jobId: string,
    input: {
      title?: string;
      description?: string | null;
    },
    userId: string,
    role: string
  ): Promise<JobWithRelations> {
    const job = await this.repo.updateJob(jobId, input, userId, role);
    if (!job) {
      throw Errors.notFound('Job', jobId);
    }
    const detail = await this.repo.findJobById(job.id, userId, role);
    if (!detail) throw Errors.notFound('Job', jobId);
    return detail;
  }

  async createQuote(input: CreateQuoteInput): Promise<{ quoteId: string }> {
    // Verify the job exists before attaching a quote. The provider claiming
    // the job via this quote is recorded by the repository layer.
    const job = await this.repo.findJobById(input.jobId, input.providerId, 'provider');
    if (!job) {
      throw Errors.notFound('Job', input.jobId);
    }

    await this.repo.createQuote(input);
    return { quoteId: input.jobId };
  }

  async approveQuote(
    quoteId: string,
    customerId: string,
    approve: boolean
  ): Promise<void> {
    const quote = await this.repo.approveQuote(quoteId, customerId, approve);
    if (!quote) {
      throw Errors.notFound('Quote', quoteId);
    }

    // When approved, advance the job from 'quoted' to 'approved' so the
    // milestone clock can start.
    if (approve) {
      await this.repo.updateJobStatus(quote.jobId, 'approved');
    }
  }

  async createMilestone(input: UpdateMilestoneInput): Promise<{ milestoneId: string }> {
    const milestone = await this.repo.createMilestone(input);
    return { milestoneId: milestone.id };
  }

  async updateMilestone(
    milestoneId: string,
    input: {
      title?: string;
      description?: string | null;
      status?: 'pending' | 'in_progress' | 'completed' | 'blocked';
    },
    completedAt: Date | null
  ): Promise<void> {
    const milestone = await this.repo.updateMilestone(milestoneId, input, completedAt);
    if (!milestone) {
      throw Errors.notFound('Milestone', milestoneId);
    }
  }

  async findBenchmarks(query: {
    category?: string;
    serviceType?: string;
    region?: string;
  }): Promise<Array<{ id: string; category: string; serviceType: string; region: string; low: number; mid: number; high: number; currency: string }>> {
    return this.repo.findBenchmarks(query as never);
  }
}
