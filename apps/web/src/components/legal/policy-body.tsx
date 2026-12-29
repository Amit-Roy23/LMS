import React from 'react';

/** Policy text styling, shared by the page and the pop-up. */
export function PolicyBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6 text-slate-300 text-[15px] 2xl:text-[17px] leading-relaxed [&_h2]:text-lg 2xl:[&_h2]:text-[21px] [&_h2]:font-bold [&_h2]:text-ink [&_h2]:mt-8 [&_h2:first-child]:mt-0 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_a]:text-adblue [&_a]:font-semibold">
      {children}
    </div>
  );
}
