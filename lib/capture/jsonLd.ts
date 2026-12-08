import { clean, htmlToText } from './dom';
import type { JobDraft } from './types';

/**
 * Reads schema.org JobPosting data, which most careers sites (Greenhouse, Lever,
 * Workday, LinkedIn and many custom portals) embed for Google Jobs.
 * This is the most reliable source, so it runs before any site-specific parser.
 */

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

function str(v: unknown): string | undefined {
  if (typeof v === 'string') return clean(v) || undefined;
  if (typeof v === 'number') return String(v);
  if (isObject(v)) return str(v.name ?? v.value);
  return undefined;
}

function isJobPosting(node: Json): boolean {
  const type = node['@type'];
  return type === 'JobPosting' || (Array.isArray(type) && type.includes('JobPosting'));
}

function findJobPosting(node: unknown): Json | undefined {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findJobPosting(item);
      if (found) return found;
    }
  } else if (isObject(node)) {
    if (isJobPosting(node)) return node;
    if (node['@graph']) return findJobPosting(node['@graph']);
  }
  return undefined;
}

function formatLocation(value: unknown): string | undefined {
  const places = Array.isArray(value) ? value : [value];
  const names = places
    .map((place) => {
      const address = isObject(place) ? place.address : undefined;
      if (!isObject(address)) return str(place);
      return [address.addressLocality, address.addressRegion, address.addressCountry]
        .map(str)
        .filter(Boolean)
        .join(', ');
    })
    .filter(Boolean);
  return names.length ? [...new Set(names)].join(' · ') : undefined;
}

function formatExperience(value: unknown): string | undefined {
  if (isObject(value) && typeof value.monthsOfExperience === 'number') {
    return `${Math.round(value.monthsOfExperience / 12)}+ years`;
  }
  return str(value);
}

export function parseJsonLd(doc: Document): JobDraft {
  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    let data: unknown;
    try {
      data = JSON.parse(script.textContent ?? '');
    } catch {
      continue;
    }
    const posting = findJobPosting(data);
    if (!posting) continue;

    return {
      title: str(posting.title),
      company: str(posting.hiringOrganization),
      externalJobId: str(posting.identifier),
      location: formatLocation(posting.jobLocation) ?? (posting.jobLocationType === 'TELECOMMUTE' ? 'Remote' : undefined),
      experience: formatExperience(posting.experienceRequirements),
      description: htmlToText(typeof posting.description === 'string' ? posting.description : undefined),
      url: str(posting.url),
    };
  }
  return {};
}
