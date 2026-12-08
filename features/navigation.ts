/** Side panel tabs. Add a tab id here, then register its page in entrypoints/sidepanel/App.tsx. */
export type TabId = 'dashboard' | 'jobs' | 'referrals' | 'resumes' | 'settings';

/** Props every top-level page receives. */
export interface PageProps {
  navigate: (tab: TabId) => void;
}
