'use client';

import React, { useEffect, useState } from 'react';
import { Role } from '@academy/shared';
import { useAuth } from '../../../providers/auth-provider';
import { useToast } from '../../../providers/toast-provider';
import { apiClient } from '../../../lib/api';
import { Card, CardTitle } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { DevicesCard } from '../../../components/account/devices-card';
import { OtpStep } from '../../../components/auth/otp-step';
import type { OtpChallenge } from '../../../providers/auth-provider';
import { LockKeyhole, ShieldCheck, CheckCircle2 } from 'lucide-react';

const PROTECTED = [
  'Changing course prices',
  'Refunding a payment',
  'Creating staff, instructor or admin accounts, changing roles, suspending accounts',
  'Deleting courses, modules, lessons or live classes',
  'Revoking certificates and changing system settings',
];

export default function AdminSecurityPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [status, setStatus] = useState<{ hasPin: boolean } | null>(null);
  const [password, setPassword] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  // Forgot PIN: password + new PIN, then an OTP to the admin's own mobile/email
  const [forgot, setForgot] = useState(false);
  const [resetChallenge, setResetChallenge] = useState<OtpChallenge | null>(null);
  const isAdmin = user?.role === Role.ADMIN;

  const load = () => apiClient<{ hasPin: boolean }>('/admin/security').then(setStatus).catch(() => undefined);
  useEffect(() => {
    load();
    if (new URLSearchParams(window.location.search).get('forgot') === '1') setForgot(true);
  }, []);

  const clearForm = () => {
    setPassword('');
    setCurrentPin('');
    setPin('');
    setConfirm('');
  };

  const startReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin !== confirm) return toastError('PINs do not match', 'Enter the same PIN twice.');
    setBusy(true);
    try {
      setResetChallenge(await apiClient<OtpChallenge>('/admin/security/pin/forgot', { method: 'POST', body: JSON.stringify({ password }) }));
    } catch (err: any) {
      toastError('Could not send the code', err.message);
    } finally {
      setBusy(false);
    }
  };

  const finishReset = async (code: string) => {
    await apiClient('/admin/security/pin/reset', { method: 'POST', body: JSON.stringify({ challengeId: resetChallenge!.challengeId, code, pin }) });
    success('New PIN saved', 'Use it the next time a protected action asks for your PIN.');
    clearForm();
    setResetChallenge(null);
    setForgot(false);
    load();
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin !== confirm) return toastError('PINs do not match', 'Enter the same PIN twice.');
    setBusy(true);
    try {
      await apiClient('/admin/security/pin', { method: 'PUT', body: JSON.stringify({ pin, password, currentPin: currentPin || undefined }) });
      success('Security PIN saved', 'Protected actions will ask for this PIN and an OTP.');
      clearForm();
      load();
    } catch (err: any) {
      toastError('Could not save PIN', err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">My security</h1>
        <p className="text-sm text-slate-400 mt-1">Your signed-in devices{isAdmin ? ' and the PIN that protects sensitive admin actions' : ''}.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {isAdmin && (
          <Card className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <LockKeyhole className="w-4 h-4 text-violet-400" /> Security PIN
              </CardTitle>
              {status && <Badge variant={status.hasPin ? 'success' : 'warning'}>{status.hasPin ? 'PIN set' : 'Not set'}</Badge>}
            </div>
            <div className="rounded-xl bg-cream-100 p-4 text-sm text-slate-400 space-y-2">
              <p className="font-semibold text-ink">These actions ask for your PIN and an OTP:</p>
              <ul className="space-y-1">
                {PROTECTED.map((t) => (
                  <li key={t} className="flex gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> {t}
                  </li>
                ))}
              </ul>
              <p className="text-xs">After confirming once, you won't be asked again for 10 minutes.</p>
            </div>
            {forgot && status?.hasPin ? (
              resetChallenge ? (
                <OtpStep
                  challenge={resetChallenge}
                  title="Enter the code"
                  description="We sent a 6-digit code to your registered mobile/email"
                  submitLabel="Save new PIN"
                  onVerify={finishReset}
                  onResend={() => apiClient<OtpChallenge>('/admin/security/pin/forgot', { method: 'POST', body: JSON.stringify({ password }) })}
                  onCancel={() => setResetChallenge(null)}
                />
              ) : (
                <form onSubmit={startReset} className="space-y-3" aria-label="Reset forgotten PIN">
                  <p className="text-sm font-semibold text-ink">Forgot your PIN? Set a new one</p>
                  <p className="text-xs text-slate-500">Enter your account password and a new PIN. We then send a code to your registered mobile/email to confirm it's you.</p>
                  <Input label="Account password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="New PIN (4–6 digits)" type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} required />
                    <Input label="Repeat PIN" type="password" inputMode="numeric" maxLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ''))} required />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit" variant="primary" isLoading={busy} disabled={pin.length < 4 || !password}>
                      <ShieldCheck className="w-4 h-4" /> Send code
                    </Button>
                    <button type="button" className="text-sm font-semibold text-slate-500 hover:text-ink" onClick={() => { setForgot(false); clearForm(); }}>
                      I remember my PIN
                    </button>
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={save} className="space-y-3">
              <Input label="Account password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              {status?.hasPin && (
                <div>
                  <Input label="Current PIN" type="password" inputMode="numeric" maxLength={6} value={currentPin} onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))} required />
                  <button type="button" className="mt-1 text-xs font-semibold text-adblue underline underline-offset-2 hover:text-adred" onClick={() => { setForgot(true); clearForm(); }}>
                    Forgot your PIN?
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Input label="New PIN (4–6 digits)" type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} required />
                <Input label="Repeat PIN" type="password" inputMode="numeric" maxLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ''))} required />
              </div>
              <Button type="submit" variant="primary" isLoading={busy} disabled={pin.length < 4}>
                <ShieldCheck className="w-4 h-4" /> {status?.hasPin ? 'Change PIN' : 'Set PIN'}
              </Button>
              </form>
            )}
          </Card>
        )}
        <DevicesCard showLimit={false} />
      </div>
    </div>
  );
}
