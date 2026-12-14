import { AuthClient } from '@supabase/auth-js';

// Public Ravenhold client configuration. Keep tokens out of shared browser storage.
export const key = 'sb_publishable_tcv6X80rFmhRxn54vy0zCw_lRtMeCYw';
export const auth = new AuthClient({
  url: 'https://qbkstjksminxeiwptbmp.supabase.co/auth/v1',
  headers: { apikey: key, Authorization: 'Bearer ' + key },
  persistSession: false,
  detectSessionInUrl: false,
  storageKey: 'kvk-ravenhold-auth',
});
