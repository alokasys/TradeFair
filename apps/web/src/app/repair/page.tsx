'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { repairApi, type RepairJob, type RepairStatus } from '@/lib/repair';

const STATUS_LABEL: Record<RepairStatus, string> = {
  quoted: 'Quoted',
  approved: 'Approved',
  in_progress: 'In Progress',
  awaiting_parts: 'Awaiting Parts',
  completed: 'Completed',
  disputed: 'Disputed',
  cancelled: 'Cancelled',
};

const STATUS_COLOR: Record<RepairStatus, string> = {
  quoted: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-blue-100 text-blue-800 border-blue-200',
  in_progress: 'bg-blue-100 text-blue-800 border-blue-200',
  awaiting_parts: 'bg-orange-100 text-orange-800 border-orange-200',
  completed: 'bg-success-light text-success-text border-success-border',
  disputed: 'bg-error-light text-error-text border-error-border',
  cancelled: 'bg-gray-100 text-gray-700 border-gray-200',
};

export default function RepairPage() {
  const [jobs, setJobs] = useState<RepairJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    repairApi
      .listJobs()
      .then(({ jobs }) => {
        if (!cancelled) setJobs(jobs);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load your repair jobs. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <p className="text-student-text-variant animate-pulse">Loading your repairs…</p>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="rounded-3xl p-8 border border-error-border bg-error-light text-error-text text-center">
          <p>{error}</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-rubik font-bold text-student-text">My Repairs</h1>
          <p className="text-student-text-variant mt-1">
            Track quotes, fair pricing, and repair progress in one place.
          </p>
        </div>

        <Link href="/repair/new" className="inline-flex items-center gap-2 rounded-2xl bg-student-bg px-6 py-4 text-student-text font-rubik font-semibold border border-student-border shadow-card hover:shadow-card-lg transition-shadow">
          <span>+ New Repair Job</span>
        </Link>

        {jobs.length === 0 ? (
          <div className="rounded-3xl p-12 border-2 border-dashed border-student-border bg-student-bg text-student-text-variant text-center">
            <p className="text-lg">No repair jobs yet.</p>
            <p className="text-sm mt-2 text-student-text-variant/70">
              Add your first repair to start tracking quotes and milestones.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/repair/${job.id}`}
                className="group block rounded-3xl p-6 border border-student-border bg-student-bg hover:border-student-bg/50 hover:shadow-card transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h2 className="font-rubik font-bold text-student-text">{job.title}</h2>
                    <p className="text-student-text-variant text-sm">
                      {job.category.charAt(0).toUpperCase() + job.category.slice(1)} repair
                      {job.addressCity ? ` · ${job.addressCity}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-rubik font-semibold border ${STATUS_COLOR[job.status]}`}
                    >
                      {STATUS_LABEL[job.status]}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
