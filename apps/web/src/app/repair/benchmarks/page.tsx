'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import {
  repairApi,
  type PricingBenchmark,
  type RepairCategory,
} from '@/lib/repair';

const CATEGORY_LABEL: Record<RepairCategory, string> = {
  auto: 'Auto / Vehicle',
  home: 'Home / Property',
  appliance: 'Appliance',
};

export default function BenchmarksPage() {
  const [benchmarks, setBenchmarks] = useState<PricingBenchmark[]>([]);
  const [category, setCategory] = useState<RepairCategory | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params: { category?: RepairCategory } = {};
    if (category !== 'all') params.category = category;
    repairApi
      .listBenchmarks(params)
      .then((data) => {
        if (!cancelled) setBenchmarks(data);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load pricing benchmarks.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category]);

  const filtered = category === 'all' ? benchmarks : benchmarks.filter((b) => b.category === category);

  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <p className="text-student-text-variant animate-pulse">Loading benchmarks…</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-rubik font-bold text-student-text">Fair Pricing Benchmarks</h1>
          <p className="text-student-text-variant mt-1">
            See what a fair repair should cost in your area before you
            approve a quote.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <label className="flex flex-col gap-1.5 text-student-text font-rubik font-semibold text-sm">
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RepairCategory | 'all')}
              className="mt-1.5 rounded-2xl border-student-border bg-student-bg px-4 py-2.5 text-student-text focus:ring-2 focus:ring-student-bg outline-none"
            >
              <option value="all">All categories</option>
              {Object.entries(CATEGORY_LABEL).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Link
            href="/repair/new"
            className="inline-flex items-center gap-2 rounded-2xl bg-student-bg px-6 py-3 text-student-text font-rubik font-semibold border border-student-border shadow-card hover:shadow-card-lg"
          >
            Report a repair
          </Link>
        </div>

        {error && (
          <div className="rounded-xl p-4 border border-error-border bg-error-light text-error-text text-sm">
            {error}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-3xl p-12 border-2 border-dashed border-student-border bg-student-bg text-student-text-variant text-center">
            <p>No benchmarks available for this category yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <div key={b.id} className="rounded-3xl p-5 border border-student-border bg-student-bg">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div>
                    <h3 className="font-rubik font-bold text-student-text">
                      {b.serviceType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                    </h3>
                    <p className="text-student-text-variant text-sm">
                      {CATEGORY_LABEL[b.category]} · {b.region}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-student-text-variant text-xs font-rubik">Fair range</p>
                    <p className="font-rubik font-bold text-student-text">
                      {money(b.low)} – {money(b.high)}
                    </p>
                    <p className="text-student-text-variant text-xs font-rubik mt-0.5">
                      Midpoint: {money(b.mid)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-student-text-variant text-xs font-rubik text-center">
          Benchmarks are illustrative starter values based on aggregated
          local market data. Actual shop prices may vary.
        </div>
      </div>
    </AppLayout>
  );
}
