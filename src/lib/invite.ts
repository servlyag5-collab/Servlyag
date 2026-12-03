import AsyncStorage from '@react-native-async-storage/async-storage';

// Founding invite links (owner 2026-12-02): the WhatsApp message carries a tappable link with the code inside,
// e.g. https://servly-founders.netlify.app/plan?code=SRV-7KQ4. Opening it fills in the code on the Plan screen.
// The code still only works for the email it was made for (the database checks). On launch day the founders site
// sends every path on to servlyag.com, so old links keep working.
export const FOUNDERS_SITE = 'https://servly-founders.netlify.app';
export const inviteLink = (code: string) => `${FOUNDERS_SITE}/plan?code=${encodeURIComponent(code)}`;

// A code opened before signing up is remembered on this device, so it is still filled in after
// sign-up and email confirmation (which can land on another page).
const KEY = 'servly.invite.code';
export const cleanCode = (v: string | undefined | null) => (v ?? '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
export async function rememberInvite(code: string) { try { if (cleanCode(code)) await AsyncStorage.setItem(KEY, cleanCode(code)); } catch {} }
export async function savedInvite() { try { return cleanCode(await AsyncStorage.getItem(KEY)); } catch { return ''; } }
// Website: an invite link (/plan?code=...) is caught as the page loads. The code is saved, and someone who isn't
// logged in goes to Create your account first (Plan is for logged-in people only, so they'd land on Home).
export function catchInviteLink() {
  if (typeof window === 'undefined' || !window.location || window.location.pathname.replace(/\/+$/, '') !== '/plan') return;
  const code = cleanCode(new URLSearchParams(window.location.search).get('code'));
  if (!code) return;
  try {
    window.localStorage.setItem(KEY, code);
    const loggedIn = Object.keys(window.localStorage).some((k) => /^sb-.*-auth-token$/.test(k));
    if (!loggedIn) window.location.replace('/login?mode=up'); // a fresh page load (the app has already read /plan by now)
  } catch {}
}
export async function forgetInvite() { try { await AsyncStorage.removeItem(KEY); } catch {} }
