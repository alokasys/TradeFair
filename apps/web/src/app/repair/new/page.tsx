'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { repairApi, type CreateJobInput, type RepairCategory } from '@/lib/repair';

const CATEGORY_LABEL: Record<RepairCategory, string> = {
  auto: 'Auto / Vehicle',
  home: 'Home / Property',
  appliance: 'Appliance',
};

export default function NewRepairPage() {
  const [category, setCategory] = useState<RepairCategory>('auto');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [addressCity, setAddressCity] = useState('');
  const [addressState, setAddressState] = useState('');
  const [addressZip, setAddressZip] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const input: CreateJobInput = {
        category,
        title,
        description: description || null,
        addressCity: addressCity || null,
        addressState: addressState || null,
        addressZip: addressZip || null,
      };
      const job = await repairApi.createJob(input);
      setCreated(job.id);
    } catch {
      setError('Failed to create repair job. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (created) {
    return (
      <AppLayout>
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-rubik font-bold text-student-text">New Repair Job</h1>
          <p className="text-student-text-variant mt-1">
            Tell us what needs repairing so you can track quotes and progress.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-3xl p-6 border border-student-border bg-student-bg space-y-5 max-w-2xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5 text-student-text font-rubik font-semibold text-sm">
              Repair type
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RepairCategory)}
                className="mt-1.5 rounded-2xl border-student-border bg-student-bg px-4 py-2.5 text-student-text focus:ring-2 focus:ring-student-bg outline-none"
              >
                {Object.entries(CATEGORY_LABEL).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-student-text font-rubik font-semibold text-sm">
              Job title
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Brake pad replacement"
                className="mt-1.5 rounded-2xl border-student-border bg-student-bg px-4 py-2.5 text-student-text focus:ring-2 focus:ring-student-bg outline-none"
                required
              />
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-student-text font-rubik font-semibold text-sm">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What needs to be fixed? Any symptoms or details the shop should know."
              rows={3}
              className="rounded-2xl border-student-border bg-student-bg px-4 py-2.5 text-student-text focus:ring-2 focus:ring-student-bg outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5 text-student-text font-rubik font-semibold text-sm">
              City
              <input
                type="text"
                value={addressCity}
                onChange={(e) => setAddressCity(e.target.value)}
                placeholder="City"
                className="rounded-2xl border-student-border bg-student-bg px-4 py-2.5 text-student-text focus:ring-2 focus:ring-student-bg outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-student-text font-rubik font-semibold text-sm">
              State
              <input
                type="text"
                value={addressState}
                onChange={(e) => setAddressState(e.target.value)}
                placeholder="State"
                className="rounded-2xl border-student-border bg-student-bg px-4 py-2.5 text-student-text focus:ring-2 focus:ring-student-bg outline-none"
                maxLength="2"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-student-text font-rubik font-semibold text-sm">
              ZIP
              <input
                type="text"
                value={addressZip}
                onChange={(e) => setAddressZip(e.target.value)}
                placeholder="ZIP"
                className="rounded-2xl border-student-border bg-student-bg px-4 py-2.5 text-student-text focus:ring-2 focus:ring-student-bg outline-none"
                maxLength="10"
              />
            </label>
          </div>

          {error && (
            <div className="rounded-xl p-4 border border-error-border bg-error-light text-error-text text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="rounded-2xl bg-student-bg text-student-text font-rubik font-semibold py-4 px-8 shadow-card active:translate-y-1 active:shadow-none disabled:opacity-50 disabled:pointer-events-none"
          >
            {loading ? 'Creating…' : 'Create Repair Job'}
          </button>
        </form>

        <Link href="/repair" className="text-student-text-variant font-rubik text-sm">
          ← Back to my repairs
        </Link>
      </div>
    </AppLayout>
  );
}

        <div className="rounded-3xl p-10 border border-success-border bg-success-light text-success-text text-center">
          <h1 className="text-2xl font-rubik font-bold mb-2">Repair job created</h1>
          <p className="mb-6">Your repair has been added. Next, add an itemized quote so you can compare it against fair local pricing.</p>
          <Link
            href={`/repair/${created}`}
            className="inline-flex items-center gap-2 rounded-2xl bg-success text-white px-6 py-3 text-sm font-rubik font-semibold shadow-card hover:shadow-card-lg"
          >
            Go to job
          </Link>
        </div>
      </AppLayout>
    );
  }