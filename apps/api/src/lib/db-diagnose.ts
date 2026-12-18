/**
 * Turns a database connection error into a short, safe reason (no host names, users or passwords),
 * so the health check and the error message say why the database cannot be used.
 */
export function describeDbError(err: any): { reason: string; hint: string } {
  const code = String(err?.code || err?.errorCode || '');
  const msg = String(err?.message || '');
  if (/max client|too many (clients|connections)|remaining connection slots|connection pool|P2024/i.test(msg) || code === 'P2024') {
    return {
      reason: 'too_many_connections',
      hint: 'The database connection limit is full. Use the Supabase transaction pooler (port 6543, ?pgbouncer=true&connection_limit=1) in DATABASE_URL.',
    };
  }
  if (/tenant or user not found/i.test(msg)) {
    return { reason: 'project_paused_or_wrong_ref', hint: 'Supabase does not recognise the project: it may be paused, restricted or the project reference in DATABASE_URL is wrong.' };
  }
  if (/circuit breaker/i.test(msg)) {
    return { reason: 'pooler_blocked', hint: 'Supabase blocked connections after repeated failed logins. Check the password in DATABASE_URL, then wait a few minutes.' };
  }
  if (code === 'P1000' || /authentication failed|password authentication/i.test(msg)) {
    return { reason: 'wrong_password', hint: 'The database password in DATABASE_URL is wrong or was reset in Supabase.' };
  }
  if (code === 'P1001' || /can't reach database|ENOTFOUND|ECONNREFUSED|ETIMEDOUT/i.test(msg)) {
    return { reason: 'host_unreachable', hint: 'The database server does not answer: the Supabase project may be paused, restricted or down.' };
  }
  if (code === 'P1017' || /server has closed the connection/i.test(msg)) {
    return { reason: 'connection_closed', hint: 'The database closed the connection (restart, maintenance or connection limit). It usually comes back by itself within a minute.' };
  }
  if (code === 'P1002' || code === 'P1008' || /timed out/i.test(msg)) {
    return { reason: 'timeout', hint: 'The database took too long to answer.' };
  }
  if (/restricted|exceed|quota/i.test(msg)) {
    return { reason: 'project_restricted', hint: 'Supabase restricted the project (plan limits). Check the Supabase dashboard.' };
  }
  return { reason: code || err?.name || 'unknown', hint: 'Check the Supabase dashboard and the Vercel function logs.' };
}
