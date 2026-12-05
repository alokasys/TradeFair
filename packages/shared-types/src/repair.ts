/**
 * @cognimesh/shared-types — Repair tracking domain types
 *
 * Domain model for Transparent Service & Repair Tracking (auto, home,
 * appliance). Import from the package index, not this file directly.
 */

import type { ISODateString, UUID } from './common.js';

// ────────────────────────────────────────────────────────
// Enums / unions
// ────────────────────────────────────────────────────────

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

// ────────────────────────────────────────────────────────
// Core entities
// ────────────────────────────────────────────────────────

export interface RepairJob {
  id: UUID;
  customerId: UUID;
  providerId: UUID | null;
  category: RepairCategory;
  title: string;
  description: string | null;
  status: RepairStatus;
  addressCity: string | null;
  addressState: string | null;
  addressZip: string | null;
  approvedQuoteId: UUID | null;
  estimatedCompletionAt: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface RepairQuote {
  id: UUID;
  jobId: UUID;
  providerId: UUID;
  status: QuoteStatus;
  totalAmount: number; // cents
  currency: string; // ISO 4217, e.g. "USD"
  plainLanguageSummary: string | null;
  lineItems: QuoteLineItem[]; // populated when fetched with a job
  createdAt: ISODateString;
  approvedAt: ISODateString | null;
}

export interface QuoteLineItem {
  id: UUID;
  quoteId: UUID;
  technicalDescription: string;
  plainLanguageDescription: string | null | undefined;
  category: LineItemCategory;
  quantity: number;
  unitPrice: number; // cents
  lineTotal: number; // cents
  benchmarkLow: number | null; // cents
  benchmarkMid: number | null; // cents
  benchmarkHigh: number | null; // cents
  overchargeFlag: boolean;
}

export interface RepairMilestone {
  id: UUID;
  jobId: UUID;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  orderIndex: number;
  dueAt: ISODateString | null;
  completedAt: ISODateString | null;
}

export interface RepairPhoto {
  id: UUID;
  jobId: UUID;
  milestoneId: UUID | null;
  url: string;
  caption: string | null;
  takenAt: ISODateString | null;
}

export interface PricingBenchmark {
  id: UUID;
  category: RepairCategory;
  serviceType: string; // e.g. "oil_change", "faucet_replacement"
  region: string; // e.g. "city,state" or zip
  low: number; // cents
  mid: number; // cents
  high: number; // cents
  currency: string;
  updatedAt: ISODateString;
}

// ────────────────────────────────────────────────────────
// DTOs / request/response shapes
// ────────────────────────────────────────────────────────

export interface JobWithRelations extends RepairJob {
  quotes: RepairQuote[];
  milestones: RepairMilestone[];
  photos: RepairPhoto[];
}

export interface CreateJobInput {
  category: RepairCategory;
  title: string;
  description: string | null | undefined;
  addressCity: string | null | undefined;
  addressState: string | null | undefined;
  addressZip: string | null | undefined;
}

export interface CreateQuoteInput {
  jobId: UUID;
  providerId: UUID;
  totalAmount: number; // cents
  currency?: string;
  lineItems: Array<{
    technicalDescription: string;
    plainLanguageDescription: string | null | undefined;
    category: LineItemCategory;
    quantity: number;
    unitPrice: number; // cents
    lineTotal: number; // cents
    benchmarkLow: number | null;
    benchmarkMid: number | null;
    benchmarkHigh: number | null;
    overchargeFlag: boolean;
  }>;
}

export interface UpdateMilestoneInput {
  jobId: UUID;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  orderIndex: number;
  dueAt: ISODateString | null;
}

export interface ListJobsFilters {
  category?: RepairCategory;
  status?: RepairStatus;
  providerId?: UUID;
  page?: number;
  pageSize?: number;
}

export interface BenchmarkQuery {
  category?: RepairCategory;
  serviceType?: string;
  region?: string;
}
