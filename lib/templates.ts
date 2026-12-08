import type { Contact, Job } from './types';

/** Placeholders users can put in message templates, with a description for the Settings page. */
export const TEMPLATE_VARIABLES = {
  firstName: "Contact's first name",
  name: "Contact's full name",
  company: 'Company of the job',
  jobTitle: 'Job title',
  jobId: 'Job ID',
  jobUrl: 'Job posting URL',
} as const;

export type TemplateVariable = keyof typeof TEMPLATE_VARIABLES;

/** Replaces {placeholders}. Unknown placeholders are left untouched. */
export function fillTemplate(template: string, values: Record<TemplateVariable, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? values[key as TemplateVariable] : match,
  );
}

export function referralTemplateValues(
  contact: Pick<Contact, 'name'>,
  job?: Pick<Job, 'company' | 'title' | 'externalJobId' | 'url'>,
): Record<TemplateVariable, string> {
  const name = contact.name.trim();
  return {
    firstName: name.split(/\s+/)[0] ?? '',
    name,
    company: job?.company ?? '',
    jobTitle: job?.title ?? '',
    jobId: job?.externalJobId ?? '',
    jobUrl: job?.url ?? '',
  };
}
