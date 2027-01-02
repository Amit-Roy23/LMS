'use client';

import React from 'react';
import { Input } from '../ui/input';
import { CoursePriceBox } from '../course/course-price-box';

/** Why the grey price would not show (null when it is fine or empty). */
export function greyPriceProblem(price: string | number, grey: string | number): string | null {
  if (grey === '' || grey === null || grey === undefined) return null;
  const g = Number(grey);
  const p = Number(price || 0);
  if (!Number.isFinite(g) || g < 0) return 'Enter the grey price in rupees, for example 1999.';
  if (g === 0) return null;
  if (g <= p) return `The grey price must be higher than the main price (₹${p.toLocaleString('en-IN')}), otherwise it is not shown.`;
  return null;
}

/**
 * Both course prices with a live preview of the course page's price box:
 *  - Main price: what the learner pays (0 = FREE).
 *  - Grey price: optional, shown crossed out beside the main price.
 */
export function CoursePriceFields({
  price,
  grey,
  onPrice,
  onGrey,
  priceNote,
}: {
  price: string | number;
  grey: string | number;
  onPrice: (v: string) => void;
  onGrey: (v: string) => void;
  priceNote?: string;
}) {
  const problem = greyPriceProblem(price, grey);
  return (
    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 grid grid-cols-1 lg:grid-cols-[1fr_1fr_minmax(220px,0.9fr)] gap-4 items-start">
      <div>
        <Input label="Main price (₹, what the learner pays)" type="number" min={0} step={1} placeholder="4999" value={price} onChange={(e) => onPrice(e.target.value)} required />
        <p className="text-xs text-slate-500 mt-1">Includes GST. 0 shows the course as FREE.{priceNote ? ` ${priceNote}` : ''}</p>
      </div>
      <div>
        <Input label="Grey price, crossed out (₹, optional)" type="number" min={0} step={1} placeholder="e.g. 1999" value={grey} onChange={(e) => onGrey(e.target.value)} />
        {problem ? (
          <p className="text-xs text-red-600 mt-1" role="alert">{problem}</p>
        ) : (
          <p className="text-xs text-slate-500 mt-1">Shown in grey with a line through it, beside the main price. Must be higher than the main price. Leave empty to show one price.</p>
        )}
      </div>
      <div aria-label="Price preview">
        <p className="text-xs font-semibold text-slate-500 mb-1.5">Preview on the course page</p>
        <div className="rounded-lg border border-[#e2e8f0] bg-white p-4">
          <CoursePriceBox price={Number(price || 0)} listPrice={grey === '' ? null : Number(grey)} currency="INR" />
        </div>
      </div>
    </div>
  );
}
