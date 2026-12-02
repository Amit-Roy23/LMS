'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../../lib/api';
import { useToast } from '../../providers/toast-provider';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { formatDateTime } from '../../lib/utils';
import { Send, X, ClipboardList } from 'lucide-react';

interface Dist {
  batchId: string;
  distributed: boolean;
  dueAt: string | null;
  note: string | null;
  students: number;
  submitted: number;
  late: number;
  approved: number;
  notSubmitted: number;
}
interface Overview {
  batches: { id: string; name: string; section: string; mode: string; status: string; students: number }[];
  assignments: { id: string; title: string; moduleTitle: string; maxScore: number; distributions: Dist[] }[];
}

const toLocalInput = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function Row({ assignmentId, batch, d, onChanged }: { assignmentId: string; batch: Overview['batches'][number]; d: Dist; onChanged: () => void }) {
  const { success, error: toastError } = useToast();
  const [dueAt, setDueAt] = useState(toLocalInput(d.dueAt));
  const [note, setNote] = useState(d.note || '');
  const [busy, setBusy] = useState(false);
  const changed = dueAt !== toLocalInput(d.dueAt) || note !== (d.note || '');

  const give = async () => {
    setBusy(true);
    try {
      const res = await apiClient<{ notified: number }>(`/admin/assignments/${assignmentId}/distributions`, {
        method: 'PUT',
        body: JSON.stringify({ batchId: batch.id, dueAt: dueAt ? new Date(dueAt).toISOString() : null, note: note || null, notify: true }),
      });
      success(d.distributed ? 'Updated' : 'Given to the batch', res.notified ? `${res.notified} students notified by email and in the app.` : 'No change for students.');
      onChanged();
    } catch (err: any) {
      toastError('Could not save', err.message);
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    if (!confirm(`Remove this assignment from ${batch.name}? Students keep their submissions; the due date disappears.`)) return;
    try {
      await apiClient(`/admin/assignments/${assignmentId}/distributions/${batch.id}`, { method: 'DELETE' });
      success('Removed', batch.name);
      onChanged();
    } catch (err: any) {
      toastError('Could not remove', err.message);
    }
  };

  return (
    <li className="px-4 py-3 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr_1.3fr_auto] gap-3 items-center">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink truncate">{batch.name}</p>
        <p className="text-[11px] text-slate-500">{batch.mode.toLowerCase()} · {batch.students} student{batch.students === 1 ? '' : 's'}</p>
      </div>
      <div className="text-[11px] text-slate-500 space-y-1">
        {d.distributed ? (
          <>
            <p className="flex flex-wrap gap-1">
              <Badge variant="success">Given</Badge>
              {d.late > 0 && <Badge variant="warning">{d.late} late</Badge>}
            </p>
            <p>{d.submitted}/{d.students} submitted · {d.approved} approved{d.notSubmitted ? ` · ${d.notSubmitted} pending` : ''}</p>
          </>
        ) : (
          <Badge variant="slate">Not given yet</Badge>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="text-[11px] text-slate-500">
          Due (optional)
          <input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className="mt-0.5 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-2 text-xs text-ink" />
        </label>
        <label className="text-[11px] text-slate-500">
          Note to students
          <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Use the brief from class 4" className="mt-0.5 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-2 text-xs text-ink" />
        </label>
      </div>
      <div className="flex gap-1.5 justify-end">
        {(!d.distributed || changed) && (
          <Button size="sm" variant="primary" onClick={give} isLoading={busy}>
            <Send className="w-3.5 h-3.5" /> {d.distributed ? 'Update' : 'Give to batch'}
          </Button>
        )}
        {d.distributed && (
          <Button size="sm" variant="ghost" onClick={withdraw} aria-label={`Remove from ${batch.name}`}><X className="w-3.5 h-3.5" /></Button>
        )}
      </div>
    </li>
  );
}

/** Course editor tab: hand out each module assignment to batches with a due date. */
export function AssignmentDistributionTab({ courseId }: { courseId: string }) {
  const { error: toastError } = useToast();
  const [data, setData] = useState<Overview | null>(null);
  const load = useCallback(() => {
    apiClient<Overview>(`/admin/courses/${courseId}/assignment-distribution`).then(setData).catch((e) => toastError('Could not load', e.message));
  }, [courseId, toastError]);
  useEffect(load, [load]);

  if (!data) return <div className="h-64 rounded-2xl skeleton" />;
  if (!data.assignments.length) return <Card className="p-8 text-center text-sm text-slate-500">This course has no module assignments yet.</Card>;
  if (!data.batches.length) return <Card className="p-8 text-center text-sm text-slate-500">This course has no batches yet. Create a batch first, then hand out assignments to it.</Card>;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        Give each assignment to a batch with a due date. Students in that batch see the due date on the assignment, get an email and an in-app notice,
        and late work is flagged in the Review queue. Students without a batch can still submit at any time.
      </p>
      {data.assignments.map((a) => (
        <Card key={a.id} className="overflow-hidden">
          <div className="px-4 py-3 border-b border-[#e2e8f0] flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-indigo-400" />
            <div className="min-w-0">
              <p className="font-bold text-ink truncate">{a.title}</p>
              <p className="text-[11px] text-slate-500">{a.moduleTitle} · out of {a.maxScore}</p>
            </div>
          </div>
          <ul className="divide-y divide-[#e2e8f0]">
            {data.batches.map((b) => {
              const d = a.distributions.find((x) => x.batchId === b.id)!;
              return <Row key={`${b.id}-${d.dueAt}-${d.note}-${d.distributed}`} assignmentId={a.id} batch={b} d={d} onChanged={load} />;
            })}
          </ul>
        </Card>
      ))}
      <p className="text-xs text-slate-500">Times are in your device&apos;s time zone. Last refreshed {formatDateTime(new Date().toISOString())}.</p>
    </div>
  );
}
