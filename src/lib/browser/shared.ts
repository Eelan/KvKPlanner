import { auth, key } from './auth';
import { parsePlan, type Plan } from '../domain/plan';
async function request(path: string, token: string, body?: object) {
  const response = await fetch(
    'https://qbkstjksminxeiwptbmp.supabase.co/rest/v1/' + path,
    {
      method: body ? 'PATCH' : 'GET',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (!response.ok) throw Error('Request failed');
  return response.json();
}
export async function readShared(token: string) {
  const [plans, roles] = await Promise.all([
    request('kvk_plans?kingdom=eq.284&select=plan,revision', token),
    request('kvk_editors?kingdom=eq.284&select=user_id', token),
  ]);
  const row = plans[0];
  if (!Number.isInteger(row?.revision)) throw Error('Missing plan');
  return {
    editor: roles.length === 1,
    revision: Number(row.revision),
    plan: row.plan === null ? null : parsePlan(JSON.stringify(row.plan)),
  };
}
export async function publishShared(
  plan: Plan,
  revision: number,
  owner: string,
) {
  const {
    data: { session },
  } = await auth.getSession();
  if (!session || session.user.id !== owner || plan.agreement.home !== 284)
    throw Error('Invalid session');
  const rows = await request(
    'kvk_plans?kingdom=eq.284&revision=eq.' + revision + '&select=revision',
    session.access_token,
    { plan, revision: revision + 1 },
  );
  if (rows.length !== 1) throw Error('Conflicting revision');
}
