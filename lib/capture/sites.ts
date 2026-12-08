import { elementToText, slugToName, textOf } from './dom';
import type { JobParser } from './types';

/**
 * Site-specific parsers. They only fill what JSON-LD didn't provide.
 * Selectors break when sites change their markup, so every field has fallbacks
 * and parsers never throw. Keep each parser small.
 */

export const greenhouse: JobParser = {
  label: 'Greenhouse',
  matches: (url) => url.hostname.endsWith('greenhouse.io') || url.searchParams.has('gh_jid'),
  parse(doc, url) {
    const [companySlug] = url.pathname.split('/').filter(Boolean);
    return {
      title: textOf(doc, '.job__title h1', 'h1.app-title', 'h1'),
      company:
        textOf(doc, '.company-name')?.replace(/^at\s+/i, '') ??
        (url.hostname.endsWith('greenhouse.io') ? slugToName(companySlug) : undefined),
      externalJobId: url.pathname.match(/\/jobs\/(\d+)/)?.[1] ?? url.searchParams.get('gh_jid') ?? undefined,
      location: textOf(doc, '.job__location', '.location'),
      description: elementToText(doc.querySelector('.job__description, #content')),
    };
  },
};

export const lever: JobParser = {
  label: 'Lever',
  matches: (url) => url.hostname === 'jobs.lever.co' || url.hostname === 'jobs.eu.lever.co',
  parse(doc, url) {
    const [companySlug, postingId] = url.pathname.split('/').filter(Boolean);
    return {
      title: textOf(doc, '.posting-headline h2', 'h2'),
      company: doc.querySelector('.main-header-logo img')?.getAttribute('alt')?.trim() || slugToName(companySlug),
      externalJobId: postingId,
      location: textOf(doc, '.posting-categories .location', '.sort-by-location'),
      description: elementToText(doc.querySelector('.section-wrapper.page-full-width, .content')),
    };
  },
};

export const workday: JobParser = {
  label: 'Workday',
  matches: (url) => url.hostname.endsWith('.myworkdayjobs.com'),
  parse(doc, url) {
    const companySlug = url.hostname.split('.')[0];
    const field = (id: string) =>
      textOf(doc, `[data-automation-id="${id}"] dd`, `[data-automation-id="${id}"]`)?.replace(/^(locations|job requisition id)\s*/i, '');
    return {
      title: textOf(doc, '[data-automation-id="jobPostingHeader"]', 'h2'),
      company: slugToName(companySlug),
      // Requisition IDs also appear at the end of the URL, e.g. ..._JR123456
      externalJobId: field('requisitionId') ?? url.pathname.match(/_([A-Za-z]*-?\d[\w-]*)$/)?.[1],
      location: field('locations'),
      description: elementToText(doc.querySelector('[data-automation-id="jobPostingDescription"]')),
    };
  },
};

export const linkedInJob: JobParser = {
  label: 'LinkedIn Jobs',
  matches: (url) => url.hostname.endsWith('linkedin.com') && url.pathname.startsWith('/jobs'),
  parse(doc, url) {
    const id = url.pathname.match(/\/jobs\/view\/(\d+)/)?.[1] ?? url.searchParams.get('currentJobId') ?? undefined;
    return {
      title: textOf(doc, '.job-details-jobs-unified-top-card__job-title h1', '.jobs-unified-top-card__job-title', 'h1'),
      company: textOf(
        doc,
        '.job-details-jobs-unified-top-card__company-name a',
        '.job-details-jobs-unified-top-card__company-name',
        '.jobs-unified-top-card__company-name',
      ),
      // LinkedIn's own ID; replace it with the employer's ID if the posting shows one.
      externalJobId: id,
      location: textOf(
        doc,
        '.job-details-jobs-unified-top-card__primary-description-container .tvm__text',
        '.job-details-jobs-unified-top-card__bullet',
      ),
      description: elementToText(doc.querySelector('#job-details, .jobs-description__content')),
      url: id ? `https://www.linkedin.com/jobs/view/${id}/` : undefined,
    };
  },
};
