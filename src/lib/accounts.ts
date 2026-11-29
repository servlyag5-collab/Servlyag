import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { forgetThisDevice, registerForPush } from './push';

// Switch account (owner 2026-11-28): the owner keeps the Admin account and their business account logged in on
// the same phone and switches with one tap. Only shown when one of the saved accounts is an admin.
// Saved on THIS device only (like the normal login, which Supabase also keeps in AsyncStorage).
// Notifications follow the account in use: switching moves this phone's notifications to the new account.
const KEY = 'servly.accounts';
export type SavedAccount = { id: string; email: string; name: string; admin: boolean; refresh: string };

export async function savedAccounts(): Promise<SavedAccount[]> {
  try { return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]') as SavedAccount[]; } catch { return []; }
}
async function store(list: SavedAccount[]) { try { await AsyncStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ } }

// Add (or refresh) the account that is logged in now.
export async function rememberCurrent(): Promise<SavedAccount[]> {
  const { data: { session } } = await supabase.auth.getSession();
  const list = await savedAccounts();
  if (!session) return list;
  const [{ data: admin }, { data: p }] = await Promise.all([
    supabase.rpc('is_admin'),
    supabase.from('profiles').select('display_name,screen_name').eq('id', session.user.id).maybeSingle(),
  ]);
  const prof = p as { display_name?: string; screen_name?: string } | null;
  const me: SavedAccount = {
    id: session.user.id, email: session.user.email ?? '', admin: !!admin, refresh: session.refresh_token,
    name: (admin ? 'Servly Admin' : '') || prof?.display_name || prof?.screen_name || session.user.email || 'Account',
  };
  const next = [...list.filter((a) => a.id !== me.id), me].sort((a, b) => Number(b.admin) - Number(a.admin));
  await store(next);
  return next;
}

export async function forgetAccount(id: string) { await store((await savedAccounts()).filter((a) => a.id !== id)); }

// Supabase renews the login token now and then; keep the saved copy current so switching back still works.
// Started once from _layout.
let started = false;
export function keepSavedAccountsFresh() {
  if (started) return; started = true;
  supabase.auth.onAuthStateChange(async (_e, s) => {
    if (!s) return;
    const list = await savedAccounts();
    const i = list.findIndex((a) => a.id === s.user.id);
    if (i >= 0 && list[i].refresh !== s.refresh_token) { list[i] = { ...list[i], refresh: s.refresh_token }; await store(list); }
  });
}

// Switch to a saved account without a password. Returns an error message, or '' when it worked.
export async function switchTo(a: SavedAccount): Promise<string> {
  await forgetThisDevice(); // stop the current account's notifications on this phone (the new one registers itself)
  const { error } = await supabase.auth.refreshSession({ refresh_token: a.refresh });
  if (!error) return '';
  await forgetAccount(a.id);
  const { data: { session } } = await supabase.auth.getSession();
  if (session) registerForPush(); // still in the old account: give it its notifications back

  return `Please log in to ${a.name} again (Add another account). Its saved login had expired.`;
}
