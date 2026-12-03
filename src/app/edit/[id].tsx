import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoverTag, photoUrl } from '../../components/Cover';
import { PhotoFramer } from '../../components/PhotoFramer';
import { cleanFocus, focusOf, position, type FocusMap } from '../../lib/focus';
import { WideSplit } from '../../components/WideSplit';
import { PlacePicker } from '../../components/PlacePicker';
import { PARISHES, VILLAGES } from '../../lib/places';
import { TagRules } from '../../components/TagRules';
import { parseTags, tagsProblem } from '../../lib/tags';
import { TopBar } from '../../components/Menu';
import { PhoneToggle } from '../../components/PhoneToggle';
import { PriceInput } from '../../components/PriceInput';
import { HoursEditor } from '../../components/HoursEditor';
import { AwayEditor } from '../../components/AwayEditor';
import { antiguaToday, isAway } from '../../lib/away';
import { DEFAULT_HOURS, hoursProblem, normalizeHours, type Hours } from '../../lib/hours';
import { useMode } from '../../lib/mode';
import { uploadListingPhoto } from '../../lib/photos';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';
import { colors, ui } from '../../lib/theme';
import { PinLoader } from '../../components/PinLoader';
import { DeleteListing } from '../../components/DeleteListing';
import { ListedAsQuestion } from '../../components/ListedAsQuestion';

// One photo in the order shown: already saved (path) or newly picked (asset). The first is the cover.
type Photo = { path?: string; asset?: ImagePicker.ImagePickerAsset };
const keyOf = (p: Photo) => p.path ?? p.asset!.uri;
const uriOf = (p: Photo) => (p.path ? photoUrl(p.path) : p.asset!.uri);

// Edit one of my listings: business details, service fields and photos (max 5).
export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  const uid = session?.user.id;
  const merchant = useMode() === 'merchant';
  const [b, setB] = useState({ name: '', bio: '', phone: '' });
  const [showPhone, setShowPhone] = useState(true);
  const [f, setF] = useState({ title: '', description: '', tags: '', price: '', city: '', village: '', listedAs: '' });
  const [others, setOthers] = useState(0);
  const [priceFrom, setPriceFrom] = useState(false); // "From EC$..." starting price
  const [showHours, setShowHours] = useState(false); // opening hours switch (hours stay saved when off)
  const [hours, setHours] = useState<Hours>(DEFAULT_HOURS);
  const [away, setAway] = useState({ on: false, back: '', note: '' }); // "On vacation / away" (v42)
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [removed, setRemoved] = useState<string[]>([]); // saved photos to delete on Save
  const [focus, setFocus] = useState<FocusMap>({}); // chosen part of each photo, by keyOf(photo)
  const [framing, setFraming] = useState<Photo | null>(null); // the photo being positioned
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const setBiz = (k: keyof typeof b) => (v: string) => setB((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!uid) return;
    Promise.all([
      supabase.from('services').select('title,description,tags,price,price_from,show_hours,hours,city,village,photos,photo_focus,listed_as,away,away_back,away_note').eq('id', id).eq('merchant_id', uid).is('deleted_at', null).maybeSingle(), // deleted listings (v35) can't be edited
      supabase.from('profiles').select('display_name,bio,show_phone').eq('id', uid).single(),
      supabase.rpc('my_phone'), // the real number is private; only its owner can read it
      supabase.from('services').select('id', { count: 'exact', head: true }).eq('merchant_id', uid).neq('id', id).is('deleted_at', null),
    ]).then(([s, p, ph, o]) => {
      setOthers(o.count ?? 0); // the business's other listings: the "different business?" question needs at least one
      if (!s.data) return setErr('This listing could not be found, or it is not yours.');
      setF({
        title: s.data.title, listedAs: s.data.listed_as ?? '', description: s.data.description, tags: (s.data.tags as string[]).join(', '),
        price: s.data.price != null ? String(s.data.price) : '', city: s.data.city, village: s.data.village ?? '',
      });
      setPriceFrom(!!s.data.price_from);
      setShowHours(!!s.data.show_hours);
      setHours(normalizeHours(s.data.hours));
      // A back-on date that has come means the listing is back: the switch shows off.
      const on = isAway(s.data);
      setAway({ on, back: on ? s.data.away_back ?? '' : '', note: s.data.away_note ?? '' });
      const data = s.data;
      const saved = (data.photos ?? []) as string[];
      setPhotos(saved.map((path) => ({ path })));
      setFocus(Object.fromEntries(saved.map((path) => [path, focusOf(data.photo_focus, path)])));
      if (p.data) {
        setB({ name: p.data.display_name, bio: p.data.bio, phone: (ph.data as string | null) ?? '' });
        setShowPhone(p.data.show_phone);
      }
      setLoaded(true);
    });
  }, [id, uid]);

  const count = photos.length;

  async function pick() {
    const left = 5 - count;
    if (left <= 0) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: left, quality: 0.7 });
    if (!r.canceled) setPhotos((p) => [...p, ...r.assets.map((asset) => ({ asset }))].slice(0, 5));
  }
  function remove(p: Photo) {
    if (p.path) setRemoved((r) => [...r, p.path!]);
    setPhotos((all) => all.filter((x) => x !== p));
  }
  const makeCover = (p: Photo) => setPhotos((all) => [p, ...all.filter((x) => x !== p)]);

  async function save() {
    if (!b.name.trim()) return setErr('Add your business name.');
    if (showPhone && !b.phone.trim()) return setErr('Add a phone or WhatsApp number so customers can call you, or turn off "Show my phone number".');
    if (!f.title.trim() || !f.city.trim()) return setErr('Please add a service name and a city or parish.');
    if (tagsProblem(f.tags)) return setErr(tagsProblem(f.tags)!);
    if (f.price.trim() && isNaN(Number(f.price))) return setErr('Price must be a number.');
    if (showHours && hoursProblem(hours)) return setErr(hoursProblem(hours)!);
    if (away.on && away.back && away.back <= antiguaToday()) return setErr('Pick a "Back on" date after today, or tap No date.');
    setBusy(true); setErr('');
    try { await saveAll(); } catch (e) { setBusy(false); setErr((e as Error).message || 'Something went wrong. Please try again.'); }
  }

  async function saveAll() {
    const up = await supabase.from('profiles').update({ display_name: b.name.trim(), bio: b.bio.trim(), phone: b.phone.trim() || null, show_phone: showPhone }).eq('id', uid!);
    if (up.error) { setBusy(false); return setErr(up.error.message); }

    // Keep the order shown (first = cover). New photos get a unique name so they never clash.
    const paths: string[] = [];
    const byPath: FocusMap = {};
    let failed = 0;
    const kept: Photo[] = []; // what is saved now (a photo that didn't upload drops out, so Save again won't repeat the others)
    for (const [i, p] of photos.entries()) {
      if (p.path) { paths.push(p.path); kept.push(p); if (focus[p.path]) byPath[p.path] = focus[p.path]; continue; }
      const a = p.asset!;
      const path = await uploadListingPhoto(a, `${uid}/${id}/${Date.now()}-${i}`); // resized + compressed; null = didn't upload
      if (path) { paths.push(path); kept.push({ path }); if (focus[a.uri]) byPath[path] = focus[a.uri]; } else failed++;
    }

    const { error } = await supabase.from('services').update({
      title: f.title.trim(),
      listed_as: f.listedAs.trim() || null,
      description: f.description.trim(),
      tags: parseTags(f.tags),
      price: f.price.trim() ? Number(f.price) : null,
      price_from: priceFrom,
      show_hours: showHours,
      away: away.on,
      away_back: away.on && away.back ? away.back : null,
      away_note: away.note.trim() || null,
      hours,
      city: f.city.trim(),
      village: f.village.trim() || null,
      photos: paths,
      photo_focus: cleanFocus(byPath, paths),
    }).eq('id', id);
    if (error) { setBusy(false); return setErr(error.message); }

    if (removed.length) await supabase.storage.from('service-photos').remove(removed);
    setBusy(false);
    // Stay here when a new photo didn't upload, so the merchant can add it again.
    if (failed) { setPhotos(kept); setRemoved([]); setFocus((m) => ({ ...m, ...byPath })); }
    if (failed) return setErr(`Saved, but ${failed === 1 ? '1 photo' : failed + ' photos'} didn't upload. Tap + to add ${failed === 1 ? 'it' : 'them'} again, then Save.`);
    router.back();
  }

  return (
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled">
        <TopBar />
        <WideSplit>
        <Text style={ui.h1}>Edit listing</Text>
        {!merchant ? <Text style={ui.muted}>Switch to merchant view (in the ☰ menu) to edit your listings.</Text>
          : !loaded ? (err ? <Text style={ui.error}>{err}</Text> : <PinLoader />) : (
          <>
            <Text style={ui.h2}>Your business</Text>
            <Text style={ui.muted}>These details show on all your listings.</Text>
            <TextInput placeholderTextColor={colors.muted} style={ui.field} placeholder="Business name" value={b.name} onChangeText={setBiz('name')} />
            <TextInput placeholderTextColor={colors.muted} style={[ui.field, { height: 90, paddingTop: 14, textAlignVertical: 'top' }]} placeholder="About your business (optional)" multiline value={b.bio} onChangeText={setBiz('bio')} />
            <TextInput placeholderTextColor={colors.muted} style={ui.field} placeholder="Phone or WhatsApp number" keyboardType="phone-pad" value={b.phone} onChangeText={setBiz('phone')} />
            <PhoneToggle value={showPhone} onChange={setShowPhone} />

            <Text style={[ui.h2, { marginTop: 8 }]}>The service</Text>
            <TextInput placeholderTextColor={colors.muted} style={ui.field} placeholder="Service name" value={f.title} onChangeText={set('title')} />
        {/* "Listed as" (v40), as a question, only when the business has 2+ listings or this one already has a name (owner 2026-12-02). */}
        {(others > 0 || !!f.listedAs.trim()) && <ListedAsQuestion business={b.name} title={f.title} value={f.listedAs} onChange={set('listedAs')} />}
            <TextInput placeholderTextColor={colors.muted} style={[ui.field, { height: 110, paddingTop: 14, textAlignVertical: 'top' }]} placeholder="Describe what you offer" multiline value={f.description} onChangeText={set('description')} />
            <TextInput placeholderTextColor={colors.muted} style={ui.field} placeholder="Search tags, separated by commas" autoCapitalize="none" value={f.tags} onChangeText={set('tags')} />
            <TagRules count={parseTags(f.tags).length} />
            <PriceInput value={f.price} onChange={set('price')} from={priceFrom} onFromChange={setPriceFrom} />
            {/* Pick a parish and village from the lists (src/lib/places.ts), or type one that isn't listed. */}
            <PlacePicker label="City or parish" placeholder="City or parish" value={f.city} onChange={set('city')} options={PARISHES} />
            <PlacePicker label="Village" placeholder="Village (optional)" value={f.village} onChange={set('village')} options={VILLAGES} />
            <HoursEditor show={showHours} onShow={setShowHours} hours={hours} onChange={setHours} />
            <AwayEditor on={away.on} onOn={(on) => setAway((a) => ({ ...a, on }))} back={away.back} onBack={(back) => setAway((a) => ({ ...a, back }))}
              note={away.note} onNote={(note) => setAway((a) => ({ ...a, note }))} />

            <Text style={[ui.h2, { marginTop: 8 }]}>Photos ({count} of 5)</Text>
            <Text style={ui.muted}>The cover (your logo or best photo) shows in search results. The other photos show your work on the listing page. Tap a photo to choose which part shows, × to remove it, or Make cover to move it to the front. Changes are saved when you tap Save.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {photos.map((p, i) => (
                <View key={keyOf(p)} style={{ width: 96, gap: 4 }}>
                  <View>
                    <Pressable onPress={() => setFraming(p)} accessibilityLabel="Position photo">
                      <Image source={{ uri: uriOf(p) }} contentFit="cover" contentPosition={position(focusOf(focus, keyOf(p)))} style={{ width: 96, height: 96, borderRadius: 10 }} />
                    </Pressable>
                    <Pressable onPress={() => remove(p)} hitSlop={6} style={{ position: 'absolute', top: 2, right: 2 }} accessibilityLabel="Remove photo">
                      <Ionicons name="close-circle" size={22} color={colors.red} />
                    </Pressable>
                    {i === 0 && <CoverTag />}
                  </View>
                  {i > 0 && (
                    <Pressable onPress={() => makeCover(p)}>
                      <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 13, textAlign: 'center' }}>Make cover</Text>
                    </Pressable>
                  )}
                </View>
              ))}
              {count < 5 && (
                <Pressable onPress={pick} style={[ui.field, { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' }]}>
                  <Ionicons name="add" size={32} color={colors.blue} />
                </Pressable>
              )}
            </View>

            {!!err && <Text style={ui.error}>{err}</Text>}
            <Pressable style={[ui.btn, ui.primary]} onPress={save} disabled={busy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={[ui.btnText, { color: '#fff' }]}>Save changes</Text>}
            </Pressable>

            <View style={{ marginTop: 24, gap: 8, borderTopWidth: 1, borderColor: colors.border, paddingTop: 16 }}>
              <Text style={ui.h2}>Delete this listing</Text>
              <DeleteListing serviceId={id} title={f.title || 'this listing'} removePhotos
                onDeleted={() => router.replace('/account')} />
            </View>
          </>
        )}
        </WideSplit>
      </ScrollView>
      <PhotoFramer uri={framing ? uriOf(framing) : null} focus={focusOf(focus, framing ? keyOf(framing) : undefined)} onClose={() => setFraming(null)}
        onDone={(f) => { setFocus((m) => ({ ...m, [keyOf(framing!)]: f })); setFraming(null); }} />
    </SafeAreaView>
  );
}
