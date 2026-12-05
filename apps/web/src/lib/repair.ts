/**
 * API client for Transparent Service & Repair Tracking.
 *
 * Wraps the same `apiFetch` pattern used by `@/lib/api`, targeting the
 * `/api/v1/repair` endpoints on the CogniMesh API.
 */

import { apiFetch } from './api';

export type RepairCategory = 'auto' | 'home' | 'appliance';
export type RepairStatus =
  | 'quoted'
  | 'approved'
  | 'in_progress'
  | 'awaiting_parts'
  | 'completed'
  | 'disputed'
  | 'cancelled';
export type MilestoneStatus = 'pending' | 'in_progress' | 'completed' | 'blocked';
export type LineItemCategory = 'labor' | 'parts' | 'fee' | 'tax';
export type QuoteStatus = 'draft' | 'sent' | 'approved' | 'rejected';

export interface RepairJob {
  id: string;
  customerId: string;
  providerId: string | null;
  category: RepairCategory;
  title: string;
  description: string | null;
  status: RepairStatus;
  addressCity: string | null;
  addressState: string | null;
  addressZip: string | null;
  approvedQuoteId: string | null;
  estimatedCompletionAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RepairQuote {
  id: string;
  jobId: string;
  providerId: string;

export interface RepairMilestone {
  id: string;
  jobId: string;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  orderIndex: number;
  dueAt: string | null;
  completedAt: string | null;
}

export interface RepairPhoto {
  id: string;
  jobId: string;
  milestoneId: string | null;
  url: string;
  caption: string | null;
  takenAt: string | null;
}

export interface PricingBenchmark {
  id: string;
  category: RepairCategory;
  serviceType: string;
  region: string;
  low: number;
  mid: number;
  high: number;
  currency: string;
  updatedAt: string;
}

export interface JobWithRelations extends RepairJob {
  quotes: RepairQuote[];
  milestones: RepairMilestone[];
  photos: RepairPhoto[];
}

export interface CreateJobInput {
  category: RepairCategory;
  title: string;
  description: string | null;
  addressCity: string | null;
  addressState: string | null;
  addressZip: string | null;
}

export interface CreateQuoteInput {
  jobId: string;
  totalAmount: number;
  currency?: string;
  lineItems: Array<{
    technicalDescription: string;
    plainLanguageDescription: string | null;
    category: LineItemCategory;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    benchmarkLow: number | null;
    benchmarkMid: number | null;
    benchmarkHigh: number | null;
    overchargeFlag: boolean;
  }>;
}

export interface UpdateMilestoneInput {
  jobId: string;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  orderIndex: number;
  dueAt: string | null;
}

export interface ListJobsFilters {
  category?: RepairCategory;
  status?: RepairStatus;
  page?: number;
  pageSize?: number;
}

export interface BenchmarkQuery {
  category?: RepairCategory;
  serviceType?: string;
  region?: string;
}
  status: QuoteStatus;

export const repairApi = {
  /** GET /repair/jobs — List jobs for the authenticated user. */
  listJobs: (filters?: ListJobsFilters) => {
    const params = new URLSearchParams();
    if (filters?.category) params.set('category', filters.category);
    if (filters?.status) params.set('status', filters.status);
    if (filters?.page != null) params.set('page', String(filters.page));
    if (filters?.pageSize != null) params.set('pageSize', String(filters.pageSize));
    return apiFetch<{ jobs: RepairJob[]; total: number }>(
      `/repair/jobs?${params.toString()}`
    );
  },

  /** GET /repair/jobs/:id — Get a job with quotes, milestones, photos. */
  getJob: (jobId: string) =>
    apiFetch<JobWithRelations>(`/repair/jobs/${encodeURIComponent(jobId)}`),

  /** POST /repair/jobs — Create a new repair job. */
  createJob: (input: CreateJobInput) =>
    apiFetch<RepairJob>('/repair/jobs', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  /** PATCH /repair/jobs/:id — Update job details. */
  updateJob: (jobId: string, input: { title?: string; description?: string | null }) =>
    apiFetch<RepairJob>(`/repair/jobs/${encodeURIComponent(jobId)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  /** POST /repair/jobs/:id/quotes — Attach an itemized quote. */
  createQuote: (jobId: string, input: Omit<CreateQuoteInput, 'jobId'>) =>
    apiFetch<{ quoteId: string }>(`/repair/jobs/${encodeURIComponent(jobId)}/quotes`, {
      method: 'POST',
      body: JSON.stringify({ ...input, jobId }),
    }),

  /** PATCH /repair/jobs/:id/quotes/:quoteId — Approve/reject a quote. */
  approveQuote: (jobId: string, quoteId: string, approve: boolean) =>
    apiFetch<never>(
      `/repair/jobs/${encodeURIComponent(jobId)}/quotes/${encodeURIComponent(quoteId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ approve }),
      }
    ),

  /** POST /repair/jobs/:id/milestones — Create a milestone. */
  createMilestone: (jobId: string, input: UpdateMilestoneInput) =>
    apiFetch<{ milestoneId: string }>(`/repair/jobs/${encodeURIComponent(jobId)}/milestones`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  /** PATCH /repair/milestones/:id — Update a milestone. */
  updateMilestone: (milestoneId: string, input: { title?: string; description?: string | null; status?: MilestoneStatus }) =>
    apiFetch<never>(`/repair/milestones/${encodeURIComponent(milestoneId)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  /** GET /repair/benchmarks — Fair pricing benchmarks. */
  listBenchmarks: (query?: BenchmarkQuery) => {
    const params = new URLSearchParams();
    if (query?.category) params.set('category', query.category);
    if (query?.serviceType) params.set('serviceType', query.serviceType);
    if (query?.region) params.set('region', query.region);
    return apiFetch<PricingBenchmark[]>(`/repair/benchmarks?${params.toString()}`);
  },
};
  totalAmount: number; // cents
  currency: string;
  plainLanguageSummary: string | null;
  createdAt: string;
  approvedAt: string | null;
  lineItems: QuoteLineItem[];
}

export interface QuoteLineItem {
  id: string;
  quoteId: string;
  technicalDescription: string;
  plainLanguageDescription: string | null;
  category: LineItemCategory;
  quantity: number;
  unitPrice: number; // cents
  lineTotal: number; // cents
  benchmarkLow: number | null;
  benchmarkMid: number | null;
  benchmarkHigh: number | null;
  overchargeFlag: boolean;
}