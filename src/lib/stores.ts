// Where to get the Servly phone app. Used by the /get page (src/app/get.tsx), which the printed QR stickers open
// (https://servlyag.com/get).
//
// LAUNCH DAY: paste each store link here once Servly is live in that store, then rebuild the website
// (npm run build:web:launch) and upload it. Leave a link empty ('') while the app is not in that store yet:
// the /get page then says the app is on its way and offers the website instead.
//   App Store:   App Store Connect > the Servly app > App Information > "View on App Store" (https://apps.apple.com/...)
//   Google Play: https://play.google.com/store/apps/details?id=com.servlyag.app
export const APP_STORE_URL = '';
export const GOOGLE_PLAY_URL = '';

// Opening day (Antigua time). Before it, /get says "Servly opens Thursday 7 January".
export const LAUNCH_DAY = Date.parse('2027-01-07T00:00:00-04:00');
export const OPENING_LINE = 'Servly opens Thursday 7 January';

export type Device = 'iphone' | 'android' | 'computer';

// Which kind of device opened the page, from the browser's description of itself.
// iPads that call themselves a Mac are caught by the touch screen check.
export function deviceOf(userAgent: string, touchPoints = 0): Device {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'iphone';
  if (/Macintosh/i.test(userAgent) && touchPoints > 1) return 'iphone';
  if (/Android/i.test(userAgent)) return 'android';
  return 'computer';
}
