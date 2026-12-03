'use client';

import React, { useEffect, useId, useState } from 'react';
import { Input } from '../ui/input';
import { loadCatalog } from '../../lib/catalog';
import { SUGGESTED_CATEGORIES } from '../../lib/categories';

/** Category field with suggestions: the client's categories plus the ones already used by courses. */
export function CategoryInput({ value, onChange, label = 'Category' }: { value: string; onChange: (v: string) => void; label?: string }) {
  const listId = useId();
  const [used, setUsed] = useState<string[]>([]);
  useEffect(() => {
    loadCatalog().then((courses) => setUsed([...new Set(courses.map((c) => c.category).filter(Boolean) as string[])]));
  }, []);
  const options = [...new Set([...SUGGESTED_CATEGORIES, ...used])].sort((a, b) => a.localeCompare(b));
  return (
    <div>
      <Input label={label} list={listId} value={value} maxLength={60} placeholder="e.g. Graphic Design" onChange={(e) => onChange(e.target.value)} required />
      <datalist id={listId}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <p className="mt-1 text-xs text-slate-500">Choose from the list or type a new category. Courses with the same category are grouped on the website.</p>
    </div>
  );
}
