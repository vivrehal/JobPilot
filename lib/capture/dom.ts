/** Small DOM helpers shared by parsers. Parsers run on a parsed copy of the page, never the live page. */

export const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** Text of the first matching selector that has non-empty text. */
export function textOf(root: ParentNode, ...selectors: string[]): string | undefined {
  for (const selector of selectors) {
    for (const el of root.querySelectorAll(selector)) {
      const text = clean(el.textContent);
      if (text) return text;
    }
  }
  return undefined;
}

export function metaContent(doc: Document, property: string): string | undefined {
  const el = doc.querySelector(`meta[property="${property}"], meta[name="${property}"]`);
  return clean(el?.getAttribute('content')) || undefined;
}

/** Converts HTML (e.g. a job description) to readable plain text with line breaks. */
export function htmlToText(html: string | undefined): string | undefined {
  if (!html) return undefined;
  let doc = new DOMParser().parseFromString(html, 'text/html');
  // Some sites double-encode (&lt;p&gt;); decoding once reveals real tags.
  if (!doc.body.children.length && /<\w+[^>]*>/.test(doc.body.textContent ?? '')) {
    doc = new DOMParser().parseFromString(doc.body.textContent ?? '', 'text/html');
  }
  return elementToText(doc.body);
}

export function elementToText(el: Element | null): string | undefined {
  if (!el) return undefined;
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('script, style').forEach((n) => n.remove());
  copy.querySelectorAll('br').forEach((n) => n.replaceWith('\n'));
  copy.querySelectorAll('li').forEach((n) => n.prepend('• '));
  copy.querySelectorAll('p, li, div, h1, h2, h3, h4, h5, ul, ol, tr').forEach((n) => n.append('\n'));
  const text = (copy.textContent ?? '')
    .split('\n')
    .map((line) => line.replace(/[ \t ]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text || undefined;
}

/** "acme-corp" → "Acme Corp" */
export function slugToName(slug: string | undefined): string | undefined {
  if (!slug) return undefined;
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}
