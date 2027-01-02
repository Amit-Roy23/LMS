import React from 'react';
import { formatPrice, listPriceOf } from './course-card';

/**
 * The course page's price, as in the client's template: "Get individual course at", then the main price
 * (or FREE) in big red with the grey crossed-out price beside it. The Console's price preview uses this
 * same component, so what the admin sees is exactly what visitors see.
 */
export function CoursePriceBox({
  price,
  listPrice,
  currency,
}: {
  price?: number | null;
  listPrice?: number | null;
  currency?: string | null;
}) {
  const main = Number(price || 0);
  const grey = listPriceOf({ price: main, settings: { listPrice } });
  return (
    <div>
      <p className="text-[13px] 2xl:text-[16px] text-ink/80">Get individual course at</p>
      <p className="mt-0.5 flex items-baseline flex-wrap gap-x-2.5 leading-tight">
        <span className="font-display font-extrabold text-3xl 2xl:text-[38px] text-adred">{main ? formatPrice(main, currency) : 'FREE'}</span>
        {grey && (
          <s className="text-xl 2xl:text-[24px] font-semibold text-slate-600 decoration-[1.5px]" aria-label={`usual price ${formatPrice(grey, currency)}`}>
            {formatPrice(grey, currency)}
          </s>
        )}
      </p>
      {main > 0 && <p className="mt-1 text-[11px] 2xl:text-[13px] text-slate-500">One-time payment · GST included</p>}
    </div>
  );
}
