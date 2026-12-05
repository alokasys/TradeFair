'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import {
  repairApi,
  type JobWithRelations,
  type RepairMilestone,
  type RepairStatus,
} from '@/lib/repair';

const STATUS_LABEL: Record<string, string> = {
  quoted: 'Quoted',
  approved: 'Approved',
  in_progress: 'In Progress',
  awaiting_parts: 'Awaiting Parts',
  completed: 'Completed',
  disputed: 'Disputed',
  cancelled: 'Cancelled',
};

const MILESTONE_LABEL: Record<string, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  blocked: 'Blocked',
};

export default function RepairDetailPage({ params }: { params: { jobId: string } }) {
  const [job, setJob] = useState<JobWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    repairApi
      .getJob(params.jobId)
      .then((j) => {
        if (!cancelled) setJob(j);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load this repair job.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.jobId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <p className="text-student-text-variant animate-pulse">Loading repair details…</p>
        </div>
      </AppLayout>
    );
  }

  if (error || !job) {
    return (
      <AppLayout>
        <div className="rounded-3xl p-8 border border-error-border bg-error-light text-error-text text-center">
          <p>{error || 'Repair job not found.'}</p>
  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <Link
              href="/repair"
              className="inline-flex items-center gap-2 text-student-text-variant font-rubik text-sm mb-2 hover:underline"
            >
              ← My Repairs
            </Link>
            <h1 className="text-3xl font-rubik font-bold text-student-text">{job.title}</h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 mt-2 text-xs font-rubik font-semibold border ${
                job.status === 'completed'
                  ? 'bg-success-light text-success-text border-success-border'
                  : job.status === 'in_progress'
                    ? 'bg-blue-100 text-blue-800 border-blue-200'
                    : job.status === 'quoted'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-gray-100 text-gray-700 border-gray-200'
              }`}
            >
              {STATUS_LABEL[job.status]}
            </span>
          </div>
          <div className="flex flex-col items-end gap-3">
            {latestQuote && (
              <div className="text-right">
                <p className="text-xs text-student-text-variant">Estimated total</p>
                <p className="font-rubik font-bold text-student-text">
                  ${(latestQuote.totalAmount / 100).toFixed(2)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="rounded-3xl p-6 border border-student-border bg-student-bg">
        {/* Milestones */}
        <div className="space-y-3">
          <h2 className="text-xl font-rubik font-bold text-student-text">Milestones</h2>
          {job.milestones.length === 0 ? (
            <p className="text-student-text-variant text-sm">
              No milestones yet. Your provider will add progress updates here.
            </p>
          ) : (
            <div className="space-y-3 relative pl-8">
              <div className="absolute top-0 left-1 h-full w-px bg-student-border"></div>
              {job.milestones.map((m, i) => {
                const isCompleted = m.status === 'completed';
                const isLast = i === job.milestones.length - 1;
                return (
                  <div key={m.id} className="flex gap-3 group relative">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border-2 ${
                        isCompleted
                          ? 'border-success text-success bg-success'
                          : m.status === 'in_progress'
                            ? 'border-student-bg bg-student-bg text-student-text'
                            : 'border-student-border bg-student-bg text-student-text-variant'
                      }`}
                    >
                      {isCompleted ? '✓' : i + 1}
                    </div>
                    {!isLast && (
                      <div className="absolute -left-2.5 top-3 bottom-3 w-px bg-student-border group-hover:bg-student-bg/50"></div>
                    )}
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-rubik font-semibold text-student-text truncate">
                          {m.title}
                        </p>
                        <span
                          className={`text-xs font-rubik font-semibold rounded-full px-2 py-0.5 border ${
                            isCompleted
                              ? 'border-success text-success bg-success/10'
                              : m.status === 'in_progress'
                                ? 'border-blue-200 text-blue-800 bg-blue-100'
                                : m.status === 'blocked'
                                  ? 'border-error text-error bg-error/10'
                                  : 'border-student-border/50 text-student-text-variant'
                          }`}
                        >
                          {MILESTONE_LABEL[m.status]}
                        </span>
                      </div>
                      {m.description && (
                        <p className="text-student-text-variant text-sm mt-0.5">
                          {m.description}
                        </p>
                      )}
                      {m.dueAt && (
                        <p className="text-[10px] text-student-text-variant/70 mt-0.5 font-rubik">
                          Due: {new Date(m.dueAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        {/* Latest quote / plain language */}
        {latestQuote && (
          <div className="rounded-3xl p-6 border border-student-border bg-student-bg">
            <h2 className="text-xl font-rubik font-bold text-student-text mb-4 flex items-center gap-2">
              Latest Quote
              <Link
                href={`/repair/${job.id}/quote`}
                className="ml-auto text-xs font-rubik font-semibold text-student-bg hover:underline"
              >
                View full breakdown →
              </Link>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-student-text-variant text-sm font-rubik font-medium">
                  Provider total
                </p>
                <p className="font-rubik font-bold text-student-text text-lg">
                  ${(latestQuote.totalAmount / 100).toFixed(2)}
                </p>
              </div>
              <div className="flex items-end gap-1">
                <p className="font-rubik font-bold text-student-text">Status</p>
                <span
                  className={`ml-1 text-xs font-rubik font-semibold rounded-full px-2 py-0.5 border ${
                    latestQuote.status === 'approved'
                      ? 'border-success text-success bg-success/10'
                      : latestQuote.status === 'rejected'
                        ? 'border-error text-error bg-error/10'
                        : 'border-student-border text-student-text-variant'
                  }`}
                >
                  {latestQuote.status.charAt(0).toUpperCase() +
                    latestQuote.status.slice(1)}
                </span>
              </div>
        {/* Line items */}
        {latestQuote && latestQuote.lineItems.length > 0 && (
          <div className="rounded-3xl p-6 border border-student-border bg-student-bg">
            <h2 className="text-xl font-rubik font-bold text-student-text mb-4">
              Line Items
            </h2>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-student-border/30">
                  <th className="text-student-text-variant text-xs font-rubik font-semibold pb-3">
                    Item
                  </th>
                  <th className="text-student-text-variant text-xs font-rubik font-semibold pb-3 text-right">
                    Qty
                  </th>
                  <th className="text-student-text-variant text-xs font-rubik font-semibold pb-3 text-right">
                    Price
                  </th>
                  <th className="text-student-text-variant text-xs font-rubik font-semibold pb-3 text-right">
                    Benchmark
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-student-border/20">
                {latestQuote.lineItems.map((item) => (
                  <tr key={item.id} className="group">
                    <td className="pb-3">
                      <p className="text-student-text font-rubik text-sm">
                        {item.technicalDescription}
                      </p>
                      {item.plainLanguageDescription && (
                        <p className="text-student-text-variant text-xs font-rubik mt-0.5">
                          {item.plainLanguageDescription}
                        </p>
                      )}
                    </td>
        {/* Photos */}
        {job.photos.length > 0 && (
          <div className="rounded-3xl p-6 border border-student-border bg-student-bg">
            <h2 className="text-xl font-rubik font-bold text-student-text mb-4">
              Photos
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {job.photos.map((photo) => (
                <div
                  key={photo.id}
                  className="aspect-square rounded-2xl overflow-hidden border border-student-border/30 bg-student-border/10"
                >
                  {photo.url ? (
                    <img
                      src={photo.url}
                      alt={photo.caption ?? 'Repair photo'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full">
                      <span className="text-[10px] text-student-text-variant font-rubik">
                        {photo.caption ?? 'Photo'}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
                    <td className="pb-3 text-right text-student-text-variant font-rubik text-sm">
                      {item.quantity}
                    </td>
                    <td className="pb-3 text-right text-student-text font-rubik text-sm">
                      ${(item.lineTotal / 100).toFixed(2)}
                    </td>
                    <td className="pb-3 text-right">
                      {item.overchargeFlag ? (
                        <span className="inline-flex items-center gap-1 text-error text-xs font-rubik font-semibold">
                          ⚠ Above fair range
                        </span>
                      ) : (
                        <span className="text-success text-xs font-rubik font-semibold">
                          Within range
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
            </div>
            {latestQuote.plainLanguageSummary && (
              <div className="mt-4 rounded-2xl p-4 border border-student-border/50 bg-student-bg/50">
                <p className="text-student-text-variant text-sm font-rubik font-medium mb-1">
                  In plain language:
                </p>
                <p className="text-student-text text-sm font-rubik">
                  {latestQuote.plainLanguageSummary}
                </p>
              </div>
            )}
          </div>
        )}
        </div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-student-text font-rubik font-semibold text-sm">Repair Progress</p>
            <p className="text-student-text-variant font-rubik text-sm">
              {completedCount} of {totalMilestones} milestones complete
            </p>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="h-3 rounded-full bg-student-bg transition-all duration-500"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
          <Link href="/repair" className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-student-bg px-4 py-2 text-student-text font-rubik font-sm shadow-card">
            Back to my repairs
          </Link>
        </div>
      </AppLayout>
    );
  }

  const latestQuote = job.quotes[job.quotes.length - 1];
  const completedCount = job.milestones.filter((m) => m.status === 'completed').length;
  const totalMilestones = job.milestones.length;
  const progress = totalMilestones === 0 ? 0 : Math.round((completedCount / totalMilestones) * 100);