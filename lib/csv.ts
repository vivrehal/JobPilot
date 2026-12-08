type Cell = string | number | undefined | null;

/** Escapes a cell, and neutralises values a spreadsheet would run as a formula. */
function escapeCell(value: Cell): string {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers: string[], rows: Cell[][]): string {
  return [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
}

/** UTF-8 BOM so Excel opens non-ASCII text correctly. */
export const csvBlob = (csv: string) => new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' });
