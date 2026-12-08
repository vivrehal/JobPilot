import { useState, type ComponentType } from 'react';
import { cx } from '@/components/ui';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { JobsPage } from '@/features/jobs/JobsPage';
import type { PageProps, TabId } from '@/features/navigation';
import { ReferralsPage } from '@/features/referrals/ReferralsPage';
import { ResumesPage } from '@/features/resumes/ResumesPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

interface Tab {
  id: TabId;
  label: string;
  Page: ComponentType<PageProps>;
}

const TABS: Tab[] = [
  { id: 'dashboard', label: 'Home', Page: Dashboard },
  { id: 'jobs', label: 'Jobs', Page: JobsPage },
  { id: 'referrals', label: 'Referrals', Page: ReferralsPage },
  { id: 'resumes', label: 'Resumes', Page: ResumesPage },
  { id: 'settings', label: 'Settings', Page: SettingsPage },
];

export function App() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const { Page } = TABS.find((t) => t.id === tab) ?? TABS[0];

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="px-4 pt-3 text-sm font-semibold">
          Job<span className="text-indigo-600">Pilot</span>
        </div>
        <nav className="flex px-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cx(
                'flex-1 border-b-2 px-1 py-2 text-xs font-medium transition-colors',
                tab === t.id ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-800',
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="flex-1 p-4">
        {/* key resets page state (e.g. an open job) when switching tabs */}
        <Page key={tab} navigate={setTab} />
      </main>
    </div>
  );
}
