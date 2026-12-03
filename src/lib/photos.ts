import { Platform } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import { supabase } from './supabase';

// Photos are shrunk before upload: at most MAX_WIDTH pixels wide, saved as JPEG at QUALITY.
// A typical 4 MB phone photo becomes about 200-500 KB, so listings load fast on mobile data.
export const MAX_WIDTH = 1600;
export const QUALITY = 0.7;
const MAX_ORIGINAL = 5 * 1024 * 1024; // a photo that can't be shrunk is sent as it is, up to 5 MB (the storage limit, v4)

// Website: shrink with the browser itself. The image tool first draws the WHOLE photo, and phone browsers run out of
// room with today's big camera photos (found 2026-12-03: every photo failed). Here only the small copy is drawn.
async function shrinkOnWeb(uri: string) {
  const img = new (globalThis as unknown as { Image: new () => HTMLImageElement }).Image();
  img.src = uri;
  await img.decode();
  const scale = Math.min(1, MAX_WIDTH / img.naturalWidth, (MAX_WIDTH * 2) / img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', QUALITY));
  if (!blob) throw new Error('This photo could not be prepared.');
  return { buf: await blob.arrayBuffer(), contentType: 'image/jpeg', ext: 'jpg' };
}

type Picked = { uri: string; width?: number; mimeType?: string | null };

export async function shrinkPhoto(photo: Picked) {
  if (Platform.OS === 'web') { try { return await shrinkOnWeb(photo.uri); } catch {} } // then the usual way below
  try {
    const actions = photo.width && photo.width > MAX_WIDTH ? [{ resize: { width: MAX_WIDTH } }] : [];
    const out = await ImageManipulator.manipulateAsync(photo.uri, actions, { compress: QUALITY, format: ImageManipulator.SaveFormat.JPEG });
    const buf = await (await fetch(out.uri)).arrayBuffer();
    return { buf, contentType: 'image/jpeg', ext: 'jpg' };
  } catch (e) {
    // Some phone browsers can't shrink a photo (found 2026-12-03: Publish kept spinning). Send the original instead.
    const buf = await (await fetch(photo.uri)).arrayBuffer();
    if (buf.byteLength > MAX_ORIGINAL) throw e;
    const type = photo.mimeType && photo.mimeType.startsWith('image/') ? photo.mimeType : 'image/jpeg';
    const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
    return { buf, contentType: type, ext };
  }
}

function withTimeout<T>(p: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([Promise.resolve(p), new Promise<T>((_, no) => setTimeout(() => no(new Error('Timed out')), ms))]);
}

// Shrink and upload one listing photo. Never throws and never hangs: returns the stored path, or null when this
// photo couldn't be uploaded (the listing is still saved; the merchant can add the photo again from Edit listing).
export async function uploadListingPhoto(photo: Picked, pathNoExt: string): Promise<string | null> {
  try {
    const small = await withTimeout(shrinkPhoto(photo), 60_000);
    const path = `${pathNoExt}.${small.ext}`;
    const up = await withTimeout(supabase.storage.from('service-photos').upload(path, small.buf, { contentType: small.contentType }), 90_000);
    return up.error ? null : path;
  } catch {
    return null;
  }
}
