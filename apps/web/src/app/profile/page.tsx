'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';
import { THEMES, getStoredThemeId, setTheme as applyAndPersistTheme } from '@/lib/theme';
import { signOut } from '@/lib/sign-out';

// ── Helpers ──────────────────────────────────────────────────────────────────

function deriveDisplayName(email: string): string {
  const local = email.split('@')[0] ?? 'user';
  return local.charAt(0).toUpperCase() + local.slice(1);
}

const PREFS_KEY = 'mindmesh_prefs';
const DISPLAY_NAME_KEY = 'mindmesh_display_name';

interface Prefs {
  sounds: boolean;
  animations: boolean;
  hints: boolean;
  highContrast: boolean;
  weeklyEmail: boolean;
  achievementAlerts: boolean;
}

const DEFAULT_PREFS: Prefs = {
  sounds: true,
  animations: true,
  hints: true,
  highContrast: false,
  weeklyEmail: true,
  achievementAlerts: true,
};

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { ...DEFAULT_PREFS };
}

function savePrefs(prefs: Prefs): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className={`relative w-12 h-6 rounded-full transition-colors ${on ? 'bg-[var(--s-primary)]' : 'bg-student-border'}`}
    >
      <span
        className={`absolute left-1 top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : 'translate-x-0'}`}
      />
    </button>
  );
}

function ThemePicker({ themeId, onSelect }: { themeId: string; onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" role="group" aria-label="Choose a theme">
      {THEMES.map((theme) => {
        const isSelected = theme.id === themeId;
        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => onSelect(theme.id)}
            aria-pressed={isSelected}
            className={`relative rounded-2xl p-3.5 text-left border-2 transition-all ${
              isSelected ? 'border-student-text/20 shadow-card' : 'border-transparent hover:-translate-y-0.5'
            }`}
            style={{ background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.primary2} 100%)` }}
          >
            {isSelected && (
              <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white flex items-center justify-center text-[10px]">
                <span aria-hidden="true" className="material-symbols-outlined text-[14px]" style={{ color: theme.primary }}>check</span>
              </span>
            )}
            <span className="text-2xl block mb-1">{theme.emoji}</span>
            <span className="font-nunito font-bold text-sm text-white block">{theme.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function PrefRow({
  icon,
  label,
  desc,
  on,
  onToggle,
}: {
  icon: string;
  label: string;
  desc: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center gap-4 py-3">
      <span aria-hidden="true" className="material-symbols-outlined text-[var(--s-primary)] text-xl w-6 shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="font-nunito font-semibold text-sm text-student-text">{label}</p>
        <p className="font-nunito text-xs text-student-muted">{desc}</p>
      </div>
      <Toggle on={on} onToggle={onToggle} label={label} />
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const isTeacher = role === 'teacher';
  return (
    <span
      className={`text-xs font-nunito font-semibold px-3 py-1 rounded-full capitalize ${
        isTeacher
          ? 'bg-[#DBEAFE] text-[#1E40AF]'
          : 'bg-[#fed980] text-student-text'
      }`}
    >
      {role}
    </span>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  // Remote user data
  const [user, setUser] = useState<{ sub: string; email?: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Display name
  const [displayName, setDisplayName] = useState('Explorer');
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState('');

  // Preferences
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);

  // Theme
  const [themeId, setThemeId] = useState(THEMES[0]!.id);

  // ── On mount ──
  useEffect(() => {
    // Not lazy useState initializers: both loadPrefs() and
    // getStoredThemeId() read localStorage, invisible to the server
    // render (guarded to return their defaults there) — computing them
    // lazily on the client would diverge from the server-rendered HTML.
    // Load prefs
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(loadPrefs());

    // Load theme (already applied pre-paint by the layout's no-flash
    // script — this just syncs the picker UI to match).
    setThemeId(getStoredThemeId());

    // Load user
    api.auth
      .me()
      .then((u) => {
        setUser(u);
        const stored = localStorage.getItem(DISPLAY_NAME_KEY);
        const name = u.displayName || stored || (u.email ? deriveDisplayName(u.email) : 'Explorer');
        setDisplayName(name);
        setNameInput(name);
      })
      .catch(() => setError('Could not load profile. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  // ── Theme select ──
  function handleSelectTheme(id: string) {
    setThemeId(id);
    applyAndPersistTheme(id);
  }

  // ── Pref toggle ──
  function togglePref(key: keyof Prefs) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      savePrefs(next);
      return next;
    });
  }

  // ── Display name save ──
  async function handleSaveName() {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setSavingName(true);
    setNameError('');
    try {
      await api.auth.updateDisplayName(trimmed);
      localStorage.setItem(DISPLAY_NAME_KEY, trimmed);
      setDisplayName(trimmed);
      setEditingName(false);
    } catch {
      // Saving only in this browser looked like success, then the name was
      // gone on the next sign-in or device.
      setNameError("Your name wasn't saved. Check your connection and try again.");
    } finally {
      setSavingName(false);
    }
  }

  function handleCancelEdit() {
    setNameInput(displayName);
    setNameError('');
    setEditingName(false);
  }

  // ── Card wrapper ──
  const cardClass = 'bg-student-surface rounded-3xl p-6 shadow-sm border border-student-border';

  const sectionHeader = (title: string) => (
    <h2 className="font-nunito font-semibold text-xs text-student-muted uppercase tracking-wider mb-4">
      {title}
    </h2>
  );

  // ── Loading ──
  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]" role="status">
          <span aria-hidden="true" className="material-symbols-outlined text-[var(--s-primary)] text-5xl animate-spin">
            progress_activity
          </span>
          <span className="sr-only">Loading your profile…</span>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Error banner */}
        {error && (
          <div className="bg-danger-light text-danger rounded-2xl px-5 py-3 text-sm font-nunito font-medium flex items-center gap-2">
            <span aria-hidden="true" className="material-symbols-outlined text-base">error</span>
            {error}
          </div>
        )}

        {/* ── Hero card ── */}
        <div className="bg-student-surface rounded-3xl p-8 shadow-sm border border-student-border flex flex-col items-center gap-3">
          {/* Avatar */}
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center text-4xl font-nunito font-bold text-white shadow-lg"
            style={{ background: 'linear-gradient(135deg, #b45309, #92400e)' }}
          >
            {displayName.charAt(0).toUpperCase()}
          </div>

          {/* Display name */}
          {editingName ? (
            <div className="flex items-center gap-2 mt-1">
              <input
                className="border border-student-border rounded-xl px-3 py-1.5 text-sm font-nunito text-student-text bg-student-surface focus:outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--s-primary)_30%,transparent)]"
                value={nameInput}
                maxLength={100}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                autoFocus
              />
              <button
                onClick={handleSaveName}
                disabled={savingName}
                className="text-xs font-nunito font-semibold bg-[var(--s-primary)] text-white px-3 py-1.5 rounded-xl hover:bg-[color-mix(in_srgb,var(--s-primary)_90%,transparent)] transition-colors disabled:opacity-60"
              >
                Save
              </button>
              <button
                onClick={handleCancelEdit}
                className="text-xs font-nunito font-semibold bg-student-alt text-student-muted px-3 py-1.5 rounded-xl hover:bg-student-border transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="font-nunito font-bold text-xl text-student-text">{displayName}</h1>
              <button
                onClick={() => { setNameInput(displayName); setEditingName(true); }}
                className="text-student-muted hover:text-[var(--s-primary)] transition-colors"
                aria-label="Edit display name"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">edit</span>
              </button>
            </div>
          )}

          <div role="alert">
            {nameError && (
              <p className="font-nunito text-sm font-semibold text-danger-text bg-danger-light border-2 border-danger-border rounded-xl px-3 py-2">
                {nameError}
              </p>
            )}
          </div>

          {/* Role badge */}
          {user && <RoleBadge role={user.role} />}

          {/* Email */}
          {user?.email && (
            <p className="font-nunito text-sm text-student-muted">{user.email}</p>
          )}
        </div>

        {/* ── Account section ── */}
        <div>
          {sectionHeader('Account')}
          <div className={cardClass}>
            {/* Display name row */}
            <div className="flex items-center gap-3 py-3 border-b border-student-border">
              <span aria-hidden="true" className="material-symbols-outlined text-student-muted text-xl w-6 shrink-0">
                badge
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-nunito text-xs text-student-muted mb-0.5">Display Name</p>
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      aria-label="Display name"
                      className="min-w-0 flex-1 border border-student-border rounded-xl px-3 py-1 text-sm font-nunito text-student-text bg-student-surface focus:outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--s-primary)_30%,transparent)]"
                      value={nameInput}
                      maxLength={100}
                      onChange={(e) => setNameInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                    />
                    <button
                      onClick={handleSaveName}
                      disabled={savingName}
                      className="text-xs font-nunito font-semibold text-[var(--s-primary)] hover:text-[color-mix(in_srgb,var(--s-primary)_80%,transparent)] transition-colors disabled:opacity-60"
                    >
                      Save
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="text-xs font-nunito text-student-muted hover:text-student-text transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p className="font-nunito font-semibold text-sm text-student-text break-words">{displayName}</p>
                )}
              </div>
              {!editingName && (
                <button
                  onClick={() => { setNameInput(displayName); setEditingName(true); }}
                  className="text-student-muted hover:text-[var(--s-primary)] transition-colors"
                  aria-label="Edit display name"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">edit</span>
                </button>
              )}
            </div>

            {/* Email row */}
            <div className="flex items-center gap-3 py-3 border-b border-student-border">
              <span aria-hidden="true" className="material-symbols-outlined text-student-muted text-xl w-6 shrink-0">
                mail
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-nunito text-xs text-student-muted mb-0.5">Email</p>
                <p className="font-nunito font-semibold text-sm text-student-text break-all">
                  {user?.email ?? '—'}
                  <span className="sr-only"> (cannot be changed)</span>
                </p>
              </div>
              <span aria-hidden="true" className="material-symbols-outlined text-student-muted/50 text-base">lock</span>
            </div>

            {/* Role row */}
            <div className="flex items-center gap-3 py-3">
              <span aria-hidden="true" className="material-symbols-outlined text-student-muted text-xl w-6 shrink-0">
                school
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-nunito text-xs text-student-muted mb-0.5">Role</p>
              </div>
              {user && <RoleBadge role={user.role} />}
            </div>
          </div>
        </div>

        {/* ── Appearance section ── */}
        <div>
          {sectionHeader('Appearance')}
          <div className={cardClass}>
            <p className="font-nunito font-semibold text-sm text-student-text mb-1">Choose your theme</p>
            <p className="font-nunito text-xs text-student-muted mb-4">
              Pick a look for your CogniMesh — colors change everywhere you go.
            </p>
            <ThemePicker themeId={themeId} onSelect={handleSelectTheme} />
          </div>
        </div>

        {/* ── Learning Preferences section ── */}
        <div>
          {sectionHeader('Learning Preferences')}
          <div className={cardClass}>
            <PrefRow
              icon="volume_up"
              label="Sound effects"
              desc="Play sounds during lessons and quizzes"
              on={prefs.sounds}
              onToggle={() => togglePref('sounds')}
            />
            <div className="border-t border-student-border" />
            <PrefRow
              icon="celebration"
              label="Celebration animations"
              desc="Show confetti and animations on correct answers"
              on={prefs.animations}
              onToggle={() => togglePref('animations')}
            />
            <div className="border-t border-student-border" />
            <PrefRow
              icon="lightbulb"
              label="Show hint after wrong answer"
              desc="Display a helpful hint when you get something wrong"
              on={prefs.hints}
              onToggle={() => togglePref('hints')}
            />
            <div className="border-t border-student-border" />
            <PrefRow
              icon="contrast"
              label="High contrast mode"
              desc="Increase contrast for better readability"
              on={prefs.highContrast}
              onToggle={() => togglePref('highContrast')}
            />
          </div>
        </div>

        {/* ── Notifications section ── */}
        <div>
          {sectionHeader('Notifications')}
          <div className={cardClass}>
            <PrefRow
              icon="mail"
              label="Weekly progress email"
              desc="Get a summary of your learning each week"
              on={prefs.weeklyEmail}
              onToggle={() => togglePref('weeklyEmail')}
            />
            <div className="border-t border-student-border" />
            <PrefRow
              icon="emoji_events"
              label="Achievement alerts"
              desc="Be notified when you earn badges and awards"
              on={prefs.achievementAlerts}
              onToggle={() => togglePref('achievementAlerts')}
            />
          </div>
        </div>

        <div>
          {sectionHeader('Help')}
          <Link
            href="/help"
            className={`${cardClass} flex items-center gap-4 hover:border-[color-mix(in_srgb,var(--s-primary)_40%,white)] transition-colors`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-2xl text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">support_agent</span>
            <span className="flex-1">
              <span className="block font-nunito font-semibold text-sm text-student-text">Help &amp; feedback</span>
              <span className="block font-nunito text-xs text-student-muted">Tell us what you think, or ask for help</span>
            </span>
            <span aria-hidden="true" className="material-symbols-outlined text-student-muted">chevron_right</span>
          </Link>
        </div>

        {/* ── Account Actions / Danger Zone ── */}
        <div>
          {sectionHeader('Account Actions')}
          <div className="bg-danger/5 border border-danger/20 rounded-3xl p-6">
            <p className="font-nunito font-semibold text-sm text-student-text mb-1">Sign out</p>
            <p className="font-nunito text-xs text-student-muted mb-4">
              You will be returned to the login screen.
            </p>
            <button
              onClick={signOut}
              className="w-full bg-danger text-white font-nunito font-semibold text-sm py-3 rounded-2xl hover:bg-danger/90 transition-colors flex items-center justify-center gap-2"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">logout</span>
              Sign out
            </button>
          </div>
        </div>

      </div>
    </AppLayout>
  );
}
