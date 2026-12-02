import { Response } from 'express';

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => unknown;
}

/**
 * One CSV cell. Values that a spreadsheet would treat as a formula (=, +, -, @, tab, CR)
 * are prefixed with an apostrophe so an exported name like "=HYPERLINK(...)" cannot run.
 */
function cell(v: unknown): string {
  if (v === null || v === undefined) return '';
  let s = v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const lines = [columns.map((c) => cell(c.header)).join(',')];
  for (const row of rows) lines.push(columns.map((c) => cell(c.value(row))).join(','));
  return lines.join('\r\n');
}

/** Sends a CSV download that opens correctly in Excel (UTF-8 with BOM, so ₹ and Bengali text survive). */
export function sendCsv(res: Response, filename: string, csv: string) {
  const safe = filename.replace(/[^\w.-]+/g, '-');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safe}"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.send('﻿' + csv);
}

/** Formats a date for exports in India time, e.g. 2026-12-02 14:30. */
export function istDateTime(d?: Date | string | null): string {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
    .format(date)
    .replace(',', '');
}
