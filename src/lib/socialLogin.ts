import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { clearAuthLink } from './authLink';
import { supabase } from './supabase';

// "Continue with Google" / "Continue with Apple" (owner 2026-12-11).
// Both stay hidden until switched on, because Supabase must have each provider set up first
// (Authentication > Sign In / Providers). Switches (in .env and in EAS for phone builds):
//   EXPO_PUBLIC_GOOGLE_LOGIN=on   Google (website, Android, iPhone)
//   EXPO_PUBLIC_APPLE_LOGIN=on    Sign in with Apple (iPhone app only, needs the Apple Developer account)
// Apple rule 4.8: an iPhone app that offers Google login must also offer Sign in with Apple,
// so on iPhones Google only shows when Apple is on too.
const APPLE_ON = process.env.EXPO_PUBLIC_APPLE_LOGIN === 'on';
const GOOGLE_ON = process.env.EXPO_PUBLIC_GOOGLE_LOGIN === 'on';

export const appleLoginShown = APPLE_ON && Platform.OS === 'ios';
export const googleLoginShown = GOOGLE_ON && (Platform.OS !== 'ios' || APPLE_ON);

// Where Google sends people back to: the app's /auth-callback screen.
// Must be allowed in Supabase > Authentication > URL Configuration > Redirect URLs
// (servlyag://** already is; the website needs https://servlyag.com/** and the founders/Netlify addresses).
export const callbackLink = () =>
  Platform.OS === 'web' ? `${window.location.origin}/auth-callback` : Linking.createURL('/auth-callback');

// Reads the tokens Supabase puts after # (or ?) in the callback address and signs in with them.
export async function finishFromLink(url: string): Promise<string | null> {
  const part = url.includes('#') ? url.split('#')[1] : url.split('?')[1] ?? '';
  const p = new URLSearchParams(part);
  const err = p.get('error_description') || p.get('error');
  if (err) return err.replace(/\+/g, ' ');
  const access_token = p.get('access_token');
  const refresh_token = p.get('refresh_token');
  if (!access_token || !refresh_token) return 'Google sign-in did not finish. Please try again.';
  const { error } = await supabase.auth.setSession({ access_token, refresh_token });
  clearAuthLink(); // so the password reset screen never tries to use this link
  return error ? error.message : null;
}

// Result: null = signed in, 'cancel' = the person closed the window, 'leaving' = the website page is on its way
// to Google (do nothing else: going Home now would stop it), or an error message.
export async function signInWithGoogle(): Promise<string | null> {
  const redirectTo = callbackLink();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: Platform.OS !== 'web', queryParams: { prompt: 'select_account' } },
  });
  if (error) return error.message;
  if (Platform.OS === 'web') return 'leaving'; // the page goes to Google and comes back to /auth-callback
  if (!data?.url) return 'Google sign-in is not available right now.';
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type !== 'success') return 'cancel';
  return finishFromLink(res.url);
}

// Sign in with Apple (iPhone). Apple shares the name only the FIRST time, so it is returned for the screen name step.
export async function signInWithApple(): Promise<{ error: string | null; name?: string }> {
  try {
    const cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    if (!cred.identityToken) return { error: 'Apple did not send a sign-in token. Please try again.' };
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
    return { error: error ? error.message : null, name: cred.fullName?.givenName ?? undefined };
  } catch (e: unknown) {
    if ((e as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return { error: 'cancel' };
    return { error: e instanceof Error ? e.message : 'Sign in with Apple did not work. Please try again.' };
  }
}

// After a Google/Apple sign-in: the name to suggest for the screen name, or null when one is already set.
export async function screenNameNeeded(hint?: string): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from('profiles').select('screen_name').eq('id', user.id).maybeSingle();
  if ((data?.screen_name ?? '').trim()) return null;
  const m = user.user_metadata ?? {};
  const full = String(m.full_name || m.name || '').trim();
  return (hint || full.split(/\s+/)[0] || '').slice(0, 40);
}

export async function saveScreenName(name: string): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'Please log in again.';
  const { error } = await supabase.from('profiles').update({ screen_name: name.trim() }).eq('id', user.id);
  return error ? error.message : null;
}
