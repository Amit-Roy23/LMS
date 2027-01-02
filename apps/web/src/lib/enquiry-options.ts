/**
 * The "Course of interest" dropdown on the website enquiry forms, edited in
 * Console → Website & pages → Enquiry form. Saved as the `enquiry.courseOptions` setting.
 * With nothing saved, the form lists every published course (the original behaviour).
 */
export type EnquiryOptionItem = { course: string } | { text: string };
export interface EnquiryOptions {
  first: string;
  items: EnquiryOptionItem[];
}

export const DEFAULT_FIRST_OPTION = 'Not sure yet / general question';

/** Reads the saved setting; null when none is saved (or it cannot be read). */
export function parseEnquiryOptions(raw?: string | null): EnquiryOptions | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.items)) return null;
    const items: EnquiryOptionItem[] = data.items.filter(
      (it: any) => (it && typeof it.course === 'string' && it.course) || (it && typeof it.text === 'string' && it.text.trim())
    );
    return { first: typeof data.first === 'string' && data.first.trim() ? data.first.trim() : DEFAULT_FIRST_OPTION, items };
  } catch {
    return null;
  }
}

/** Value used in the <select> for a custom (non-course) topic. */
export const TOPIC_PREFIX = 'topic:';
