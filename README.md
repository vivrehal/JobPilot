# JobPilot

A Chrome extension for managing your job search: track applications, link referral requests to the job they're for, and keep every resume version you send out. **All data stays in the user's browser.** There's no server and no account.

## Features

- **Jobs:** company, title, job ID, URL, location, experience, a description snapshot, notes, and a status pipeline (Saved → Referral requested → Ready to apply → Applied → Interview → Offer / Rejected). It warns you about duplicate company + job IDs.
- **Referrals:** each one is linked to a job and a contact, with a lifecycle (Draft → Asked → Follow-up required → Referred / No response / Declined). Messages come from your template, with copy and *I've sent this* buttons. JobPilot never sends anything itself.
- **Resume versions:** upload PDF or DOCX, set name, target role, tags, notes, a default version and "based on" lineage. You can preview, download, archive and delete. Each job and referral records which version you used.
- **Dashboard:** counts, the pipeline, and due follow-ups (the follow-up interval is configurable).
- **Data:** full JSON backup and restore (including resume files), plus CSV export of jobs and referrals.
- **Capture from the current tab** (only when you click):
  - **Jobs:** Greenhouse, Lever, Workday, LinkedIn Jobs, and any site with schema.org JobPosting data. The captured details open in a form for you to review before saving.
  - **Contacts:** a LinkedIn profile fills the referral contact. If the contact is already saved, it's reused.
- **Optional AI with your own key (Anthropic or OpenAI):**
  - Fills job fields the parsers missed.
  - Drafts personalised referral messages.
  - The key is kept for the session only, or remembered encrypted with a passphrase.
  - Resumes are never sent.

## Getting started

```bash
npm install
npm run dev        # opens Chrome with the extension loaded and hot reload on
```

Click the toolbar icon to open the side panel.

```bash
npm run compile    # type-check
npm run build      # production build → .output/chrome-mv3
npm run zip        # store-ready zip → .output/
```

## Project structure

```
entrypoints/
  background.ts          opens the side panel on toolbar click
  sidepanel/             the app shell (tabs) — the only UI entrypoint
features/                one folder per screen
  dashboard/  jobs/  referrals/  resumes/  settings/
  navigation.ts          tab ids + PageProps
components/              shared UI (ui.tsx kit, status badges, resume picker)
hooks/
  useData.ts             live queries: components re-render when data changes
  useForm.ts
lib/
  types.ts               the domain model: start here
  capture/               page capture: snapshot.ts (reads the tab), jsonLd.ts, sites.ts (per-site parsers), linkedInProfile.ts
  ai/                    providers.ts (Anthropic/OpenAI), keyVault.ts (API key storage), tasks.ts (prompts)
  status.ts              status labels and colours
  db.ts                  Dexie (IndexedDB) schema
  repos/                 all reads/writes go through these
  backup.ts  exports.ts  csv.ts  templates.ts  followups.ts  dates.ts  files.ts  utils.ts
public/icon/             extension icons
```

### The one rule

**UI → hooks → repos → db.** Components never touch `db` directly. They read through `hooks/useData.ts` and write through `lib/repos/*`. This keeps business rules in one place. For example, "creating a referral moves a saved job to Referral requested" lives in `referralsRepo.create`. It also means you can later swap or extend storage (cloud sync, say) without touching the screens.

#### How capture works

1. Nothing runs on any page until the user clicks *Capture*.
2. The first click asks Chrome for the optional `https://*/*` host permission.
3. The extension then runs `scripting.executeScript` once in the active tab to copy its HTML and visible text.
4. Parsing happens in the side panel on that copy, using `DOMParser`. JSON-LD runs first, then the site parser, then page metadata. Each step only fills fields that are still empty.
5. The extension never clicks, scrolls or sends messages on LinkedIn or anywhere else.

### API key storage

`lib/ai/keyVault.ts` stores the key in one of two ways:

- **Session only:** the key lives in `chrome.storage.session`, which is in memory and cleared when Chrome restarts.
- **Remembered:** the key is encrypted with AES-GCM, using a key derived from the user's passphrase with PBKDF2 (310k iterations). The ciphertext is stored in `chrome.storage.local`, and unlocking puts the plain key into session storage.

The key is never placed in IndexedDB or in backups. AI calls go directly from the side panel to the provider.

## Why IndexedDB

`localStorage` isn't available in MV3 service workers and only stores strings. `chrome.storage` is a poor fit for binary files. IndexedDB (via Dexie) stores resume files as Blobs and works everywhere in the extension. Resume metadata and file contents are kept in separate tables (`resumes` and `resumeFiles`), so lists never load the files. The `unlimitedStorage` permission prevents quota problems.

## Extending

| To… | Do this |
|---|---|
| Add a field to a job/referral/resume | Add it to the interface in `lib/types.ts`, give it a default in the matching form, and add an input. No migration is needed unless you want to query by it. |
| Query by a new field | Add a new `this.version(2).stores({...})` in `lib/db.ts` that lists the index. **Never edit version 1**: existing users' databases depend on it. |
| Add a status | Add it to the array in `lib/types.ts`, then give it a label and colour in `lib/status.ts`. TypeScript will flag anything you missed. |
| Add a template placeholder | Add it to `TEMPLATE_VARIABLES` and `referralTemplateValues` in `lib/templates.ts`. |
| Add a setting | Add it to `Settings` in `types.ts` and `DEFAULT_SETTINGS` in `repos/settings.ts`. Existing users get the default automatically. |
| Add a page | Add an id to `TabId` in `features/navigation.ts` and an entry in `TABS` in `App.tsx`. |
| Support another careers site | Add a `JobParser` in `lib/capture/sites.ts` and register it in `JOB_PARSERS` (`lib/capture/index.ts`). JSON-LD already covers many sites, so check whether the site needs a parser at all. |
| Add an AI provider | Add its id to `AI_PROVIDER_IDS` (`types.ts`), then add an entry in `lib/ai/providers.ts`. |
| Add an AI feature | Add a function in `lib/ai/tasks.ts` that calls `runAi`. |
| Change the backup format | Bump `VERSION` in `lib/backup.ts` and handle older versions in `parseBackup`. |

## Publishing to the Chrome Web Store

1. `npm run zip` and upload the zip from `.output/`.
2. Permissions to justify in the listing:
   - `sidePanel`: the app UI.
   - `unlimitedStorage`: lets users store resume files locally.
   - `storage`: keeps the AI key in session memory, or encrypted.
   - `scripting` plus optional `https://*/*`: reads the current tab only when the user clicks Capture, and lets the extension call the chosen AI provider.

   Don't add permissions you don't use, because unused permissions get submissions rejected.
3. In the privacy section, declare that no user data is collected or transmitted, and link to `PRIVACY.md` (host it somewhere public, e.g. GitHub Pages).
4. Bump `version` in `package.json` for every release.

## Roadmap

- ~~Phase 2: page capture and AI~~ (done)
- **Phase 3:** follow-up notifications (`chrome.alarms`), analytics such as interview rate per resume version, and email-format lookup.
