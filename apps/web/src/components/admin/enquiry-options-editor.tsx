'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { apiClient } from '../../lib/api';
import { useToast } from '../../providers/toast-provider';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { ListChecks, ArrowUp, ArrowDown, Trash2, Plus, Save, RotateCcw, BookOpen, Tag } from 'lucide-react';
import { parseEnquiryOptions, DEFAULT_FIRST_OPTION, type EnquiryOptionItem } from '../../lib/enquiry-options';

const KEY = 'enquiry.courseOptions';

/**
 * Console → Website & pages → Enquiry form: choose what the "Course of interest" dropdown offers on the
 * website's enquiry forms (home page "Got questions?", Contact page, course and landing pages).
 */
export function EnquiryOptionsEditor({ isAdmin }: { isAdmin: boolean }) {
  const { success, error: toastError } = useToast();
  const [courses, setCourses] = useState<{ id: string; title: string }[] | null>(null);
  const [savedRaw, setSavedRaw] = useState<string | null>(null);
  const [custom, setCustom] = useState(false); // false: every published course, automatically
  const [first, setFirst] = useState(DEFAULT_FIRST_OPTION);
  const [items, setItems] = useState<EnquiryOptionItem[]>([]);
  const [pick, setPick] = useState('');
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([apiClient<Record<string, string>>('/admin/site/settings'), apiClient<any>('/courses?limit=100')])
      .then(([settings, res]) => {
        const list = (res.items || res).map((c: any) => ({ id: c.id, title: c.title }));
        setCourses(list);
        const raw = settings[KEY] || '';
        setSavedRaw(raw);
        const saved = parseEnquiryOptions(raw);
        setCustom(!!saved);
        setFirst(saved?.first || DEFAULT_FIRST_OPTION);
        setItems(saved?.items || list.map((c: { id: string }) => ({ course: c.id })));
      })
      .catch((e) => toastError('Could not load the enquiry form settings', e.message));
  }, [toastError]);

  const titleOf = useMemo(() => new Map((courses || []).map((c) => [c.id, c.title])), [courses]);
  const value = custom ? JSON.stringify({ first: first.trim() || DEFAULT_FIRST_OPTION, items }) : '';
  const dirty = savedRaw !== null && value !== savedRaw;
  const unused = (courses || []).filter((c) => !items.some((it) => 'course' in it && it.course === c.id));

  if (!courses) return <div className="h-64 rounded-2xl skeleton" />;

  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
  };
  const addTopic = () => {
    const t = topic.trim();
    if (!t) return;
    if (items.some((it) => 'text' in it && it.text.toLowerCase() === t.toLowerCase())) return toastError('Already in the list', t);
    setItems([...items, { text: t.slice(0, 80) }]);
    setTopic('');
  };
  const save = async (raw: string) => {
    setBusy(true);
    try {
      const res = await apiClient<any>('/admin/site/settings', { method: 'PUT', body: JSON.stringify({ values: { [KEY]: raw } }) });
      setSavedRaw(res.settings?.[KEY] ?? raw);
      success('Enquiry form saved', 'The website shows the new list within a minute.');
    } catch (err: any) {
      toastError('Could not save', err.message);
    } finally {
      setBusy(false);
    }
  };

  const labels = custom
    ? items.map((it) => ('course' in it ? titleOf.get(it.course) || '(course no longer published — hidden)' : it.text))
    : courses.map((c) => c.title);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
      <Card className="p-5 sm:p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-indigo-400" />
            <h2 className="font-bold text-ink">“Course of interest” list on enquiry forms</h2>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Used by the home page “Got questions?” form, the Contact page and landing pages. Choose the courses and topics visitors can pick, and their order.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {([[false, 'Every published course (automatic)'], [true, 'My own list']] as const).map(([v, label]) => (
            <button
              key={label}
              type="button"
              disabled={!isAdmin}
              onClick={() => setCustom(v)}
              aria-pressed={custom === v}
              className={`h-9 px-3.5 rounded-xl text-sm font-semibold border transition-colors ${custom === v ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-[#e2e8f0] text-slate-500 hover:border-indigo-500'} disabled:opacity-60`}
            >
              {label}
            </button>
          ))}
        </div>

        {!custom ? (
          <p className="rounded-xl bg-indigo-50 p-3 text-sm text-ink/80">
            The list follows the catalogue by itself: new courses appear, unpublished ones disappear. Pick “My own list” to choose exactly what is shown.
          </p>
        ) : (
          <>
            <Input label="First option (no course chosen)" value={first} maxLength={80} disabled={!isAdmin} onChange={(e) => setFirst(e.target.value)} placeholder={DEFAULT_FIRST_OPTION} />

            <div>
              <p className="text-sm font-medium text-ink mb-2">Options, in order ({items.length})</p>
              {items.length === 0 ? (
                <p className="text-sm text-slate-500 rounded-xl border border-dashed border-[#e2e8f0] p-4 text-center">Only the first option is shown. Add courses or topics below.</p>
              ) : (
                <ul className="divide-y divide-[#eef2f7] rounded-xl border border-[#e2e8f0]">
                  {items.map((it, i) => {
                    const isCourse = 'course' in it;
                    const gone = isCourse && !titleOf.has(it.course);
                    return (
                      <li key={isCourse ? `c-${it.course}` : `t-${i}`} className="flex items-center gap-2 px-3 py-2">
                        {isCourse ? <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" aria-label="Course" /> : <Tag className="w-4 h-4 text-amber-500 shrink-0" aria-label="Topic" />}
                        {isCourse ? (
                          <span className={`flex-1 min-w-0 truncate text-sm ${gone ? 'text-slate-400 line-through' : 'text-ink'}`}>{titleOf.get(it.course) || 'Course no longer published (hidden on the website)'}</span>
                        ) : (
                          <input
                            aria-label="Topic wording"
                            value={it.text}
                            maxLength={80}
                            disabled={!isAdmin}
                            onChange={(e) => setItems(items.map((x, k) => (k === i ? { text: e.target.value } : x)))}
                            className="flex-1 min-w-0 h-8 rounded-lg border border-[#e2e8f0] px-2 text-sm text-ink"
                          />
                        )}
                        {isAdmin && (
                          <span className="flex items-center gap-1 shrink-0">
                            <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="p-1.5 rounded-lg text-slate-500 hover:bg-indigo-50 disabled:opacity-30"><ArrowUp className="w-4 h-4" /></button>
                            <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="p-1.5 rounded-lg text-slate-500 hover:bg-indigo-50 disabled:opacity-30"><ArrowDown className="w-4 h-4" /></button>
                            <button type="button" aria-label="Remove" onClick={() => setItems(items.filter((_, k) => k !== i))} className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {isAdmin && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="enq-add-course" className="block text-sm font-medium text-ink">Add a course</label>
                  <div className="flex gap-2">
                    <select id="enq-add-course" value={pick} onChange={(e) => setPick(e.target.value)} className="h-10 flex-1 min-w-0 rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
                      <option value="">{unused.length ? 'Choose a course…' : 'All courses are in the list'}</option>
                      {unused.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                    </select>
                    <Button variant="outline" disabled={!pick} onClick={() => { setItems([...items, { course: pick }]); setPick(''); }}><Plus className="w-4 h-4" /> Add</Button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="enq-add-topic" className="block text-sm font-medium text-ink">Add a topic (not a course)</label>
                  <div className="flex gap-2">
                    <input
                      id="enq-add-topic"
                      value={topic}
                      maxLength={80}
                      onChange={(e) => setTopic(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTopic(); } }}
                      placeholder="e.g. Corporate training, EMI options"
                      className="h-10 flex-1 min-w-0 rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink"
                    />
                    <Button variant="outline" disabled={!topic.trim()} onClick={addTopic}><Plus className="w-4 h-4" /> Add</Button>
                  </div>
                  <p className="text-xs text-slate-500">A chosen topic is added to the top of the visitor’s message in the Enquiries inbox.</p>
                </div>
              </div>
            )}
          </>
        )}

        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => save(value)} isLoading={busy} disabled={!dirty || (custom && items.some((it) => 'text' in it && !it.text.trim()))}>
              <Save className="w-4 h-4" /> Save list
            </Button>
            {dirty && (
              <Button variant="outline" onClick={() => {
                const saved = parseEnquiryOptions(savedRaw);
                setCustom(!!saved);
                setFirst(saved?.first || DEFAULT_FIRST_OPTION);
                setItems(saved?.items || courses.map((c) => ({ course: c.id })));
              }}>
                <RotateCcw className="w-4 h-4" /> Undo changes
              </Button>
            )}
          </div>
        )}
        {!isAdmin && <p className="text-sm text-slate-500">You can view; a main admin makes changes.</p>}
      </Card>

      <Card className="p-5 space-y-3">
        <p className="text-sm font-semibold text-ink">Preview</p>
        <p className="text-xs text-slate-500">What visitors see when they open the dropdown.</p>
        <ul className="rounded-xl border border-[#cbd5e1] text-sm overflow-hidden" aria-label="Dropdown preview">
          <li className="px-3 py-1.5 bg-indigo-600 text-white">{(custom ? first.trim() : '') || DEFAULT_FIRST_OPTION}</li>
          {labels.map((l, i) => (
            <li key={i} className={`px-3 py-1.5 ${l.startsWith('(') ? 'text-slate-400 italic' : 'text-ink'}`}>{l || '—'}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
