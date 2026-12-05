'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { repairApi, type RepairQuote } from '@/lib/repair';

export default function RepairQuotePage({ params }: { params: { jobId: string } }) {
  const [job, setJob] = useState<{ id: string; title: string; quotes: RepairQuote[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    repairApi
      .getJob(params.jobId)
      .then((j) => {
        if (!cancelled) setJob({ id: j.id, title: j.title, quotes: j.quotes });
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
          <p className="text-student-text-variant animate-pulse">Loading quote…</p>
        </div>
      </AppLayout>
    );
  }

  if (error || !job) {
    return (
      <AppLayout>
        <div className="rounded-3xl p-8 border border-error-border bg-error-light text-error-text text-center">
          <p>{error || 'Job not found.'}</p>
          <Link href="/repair" className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-student-bg px-4 py-2 text-student-text font-rubik font-sm shadow-card">
            Back to my repairs
          </Link>
        </div>
      </AppLayout>
    );
  }

  const latest = job.quotes[job.quotes.length - 1];
  if (!latest) {
    return (
      <AppLayout>
        <div className="rounded-3xl p-8 border border-student-border bg-student-bg text-center">
          <h1 className="text-2xl font-rubik font-bold text-student-text">No quote yet</h1>
          <p className="text-student-text-variant mt-2">
            This repair job has no itemized quote yet.
          </p>
          <Link href={`/repair/${job.id}`} className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-student-bg px-4 py-2 text-student-text font-rubik font-sm shadow-card">
            Back to job
  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <Link
              href={`/repair/${job.id}`}
              className="inline-flex items-center gap-2 text-student-text-variant font-rubik text-sm mb-2 hover:underline"
            >
              ← Back to job
            </Link>
            <h1 className="text-3xl font-rubik font-bold text-student-text">
              Quote Breakdown — {job.title}
            </h1>
            <p className="text-student-text-variant">
              Every line item translated into plain language and checked
              against fair local pricing.
            </p>
          </div>
          <div className="text-right">
            <p className="text-student-text-variant text-sm">Total</p>
            <p className="font-rubik font-bold text-student-text text-2xl">
              ${(latest.totalAmount / 100).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Plain-language summary */}
        {/* Line items */}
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
                  Unit
                </th>
                <th className="text-student-text-variant text-xs font-rubik font-semibold pb-3 text-right">
                  Line Total
                </th>
                <th className="text-student-text-variant text-xs font-rubik font-semibold pb-3 text-right">
                  Fair Benchmark
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-student-border/20">
              {latest.lineItems.map((item) => {
                const withinRange =
                  item.benchmarkMid != null &&
                  item.unitPrice >= item.benchmarkLow! &&
                  item.unitPrice <= item.benchmarkHigh!;
                return (
                  <tr key={item.id} className="group">
                    <td className="pb-4">
                      <p className="text-student-text font-rubik text-sm">
                        {item.technicalDescription}
                      </p>
                      {item.plainLanguageDescription && (
                        <p className="text-student-text-variant text-xs font-rubik mt-0.5">
                          {item.plainLanguageDescription}
                        </p>
                      )}
                    </td>
                    <td className="pb-4 text-right text-student-text-variant font-rubik text-sm">
                      {item.quantity}
                    </td>
                    <td className="pb-4 text-right text-student-text font-rubik text-sm">
                      ${(item.unitPrice / 100).toFixed(2)}
                    </td>
                    <td className="pb-4 text-right text-student-text font-rubik text-sm">
                      ${(item.lineTotal / 100).toFixed(2)}
                    </td>
                    <td className="pb-4 text-right">
                      {item.overchargeFlag || !withinRange ? (
                        <span className="inline-flex items-center gap-1 text-error text-xs font-rubik font-semibold">
                          ⚠ Above fair range
                        </span>
                      ) : (
                        <span className="text-success text-xs font-rubik font-semibold">
                          Fair
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              <tr className="border-t border-student-border/30 pt-4">
                <td className="text-right text-student-text-variant font-rubik font-semibold" colSpan={4}>
                  Total
                </td>
                <td className="text-right text-student-text font-rubik font-bold text-lg">
                  ${(latest.totalAmount / 100).toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="text-student-text-variant text-xs font-rubik text-center">
          Prices shown in cents-converted USD. Benchmarks reflect local
          market ranges for your region and may vary by shop.
        </div>
      </div>
    </AppLayout>
  );
}
        {latest.plainLanguageSummary && (
          <div className="rounded-3xl p-6 border border-student-border bg-student-bg">
            <h2 className="text-xl font-rubik font-bold text-student-text mb-3">
              What this means, in plain language
            </h2>
            <p className="text-student-text text-lg font-rubik leading-relaxed">
              {latest.plainLanguageSummary}
            </p>
          </div>
        )}
          </Link>
        </div>
      </AppLayout>
    );
  }