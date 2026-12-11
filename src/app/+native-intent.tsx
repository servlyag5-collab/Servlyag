// Phones: tidy links that open the app before expo-router looks for a screen.
// "Continue with Google" comes back as servlyag:///auth-callback#access_token=... (or exp://.../--/auth-callback#... in
// Expo Go). The sign-in details after # made the router show "Unmatched route", so the auth-callback link is sent to the
// plain /auth-callback screen. The login screen still reads the full link itself (expo-web-browser hands it over).
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (/auth-callback/.test(path)) return '/auth-callback';
  } catch {}
  return path;
}
