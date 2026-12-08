import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

// https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'JobPilot',
    description:
      'Track job applications, referral requests and resume versions. Everything is stored locally in your browser.',
    // Keep this list minimal: the Chrome Web Store rejects unused permissions.
    // `sidePanel` is added automatically by WXT because of entrypoints/sidepanel.
    permissions: ['unlimitedStorage', 'storage', 'scripting'],
    // Requested at runtime only when the user clicks Capture or saves an AI key.
    optional_host_permissions: ['https://*/*'],
    action: { default_title: 'Open JobPilot' },
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
