import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CARD_W, GAP, ListingRow, type CardListing } from '../components/ListingRow';
import { splitRows } from '../lib/rows';
import { LegalLinks } from '../components/LegalLinks';
import { SunGlow } from '../components/SunGlow';
import { SearchSuggestions } from '../components/SearchSuggestions';
import { noteSearch, SETTLE_MS } from '../lib/searchLog';
import { FirstTimeGuide, replayGuide, useGuideReplay, useGuideSeen, type GuideStep } from '../components/FirstTimeGuide';
import { useIntroDone } from '../lib/intro';
import { MenuButton } from '../components/Menu';
import { PlacePicker } from '../components/PlacePicker';
import { PlanBanner } from '../components/PlanBanner';
import { fetchListingRatings, type Rating } from '../lib/reviews';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';
import { useMode } from '../lib/mode';
import { PARISHES, VILLAGES } from '../lib/places';
import { customerName } from '../lib/names';
import { colors, flag, fonts, ui } from '../lib/theme';

type Row = CardListing & { priority: number };
const EMPTY = { q: '', city: '', village: '' };
const PAGE = 30; // results loaded at a time
const LIVE_WAIT = 300; // search as you type: milliseconds after the last key press before searching
// City / Village boxes inside the dark hero: see-through white with white text.
// Search boxes in the computer search bar: light grey, no border.
const wideField = { height: 56, borderRadius: 14, borderWidth: 0, backgroundColor: colors.field, fontSize: 17, width: '100%' as const, minWidth: 0 };
const heroField = { backgroundColor: 'rgba(255, 255, 255, 0.12)', borderColor: 'rgba(255, 255, 255, 0.22)', color: '#fff', borderRadius: 14, minWidth: 0 };
const LOGO_W = 240;             // width of the logo at the top of Home
const LOGO_RATIO = 549 / 2066;  // logo.png height / width

export default function Home() {
  const session = useSession();
  const merchantView = useMode() === 'merchant';
  const uid = session?.user.id;
  const [name, setName] = useState('');
  const [f, setF] = useState(EMPTY);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [ratings, setRatings] = useState<Record<string, Rating>>({});
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState(false); // a new search is loading (spinner in the search box)
  const [err, setErr] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [query, setQuery] = useState(EMPTY); // the search the results belong to (for "Show more")
  const sc = useRef<ScrollViewInstance>(null);
  const resultsY = useRef(0);
  // First-time guide (once per device, phones AND computers since 2026-11-20): the parts it points at, and how far Home is scrolled.
  const guideRoot = useRef<ViewInstance>(null);
  const searchRef = useRef<ViewInstance>(null);
  const areaRef = useRef<ViewInstance>(null);
  const inviteRef = useRef<ViewInstance>(null);
  const listRef = useRef<ViewInstance>(null);
  const menuRef = useRef<ViewInstance>(null);
  const scrollY = useRef(0);
  const guideSeen = useGuideSeen();
  const introDone = useIntroDone();
  const [guideOpen, setGuideOpen] = useState(false);
  const latest = useRef(0); // only the newest search may show its results (older ones can arrive late)
  const started = useRef(false);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null); // waits to count a finished search (v39)
  useEffect(() => () => { if (settle.current) clearTimeout(settle.current); }, []);
  const set = (k: keyof typeof EMPTY) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  // Suggestions under the search box show while it's being typed in (hidden a moment after leaving it, so a tap still lands).
  const [typing, setTyping] = useState(false);
  const pickSuggestion = (text: string) => { setF((p) => ({ ...p, q: text })); setTyping(false); Keyboard.dismiss(); };

  useEffect(() => { run(EMPTY, false); }, []);

  // Search as you type: a moment after the last key press (or a Parish/Village pick), the results update.
  // One letter is too short to search, so it shows everything; deleting letters widens the results again.
  useEffect(() => {
    if (!started.current) { started.current = true; return; } // the first load is above
    const x = f.q.trim().length < 2 ? { ...f, q: '' } : f;
    const t = setTimeout(() => run(x, false), LIVE_WAIT);
    return () => clearTimeout(t);
  }, [f.q, f.city, f.village]); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-runs when someone logs in or out, so the header always matches.
  useEffect(() => {
    if (!session) { setName(''); return; }
    supabase.from('profiles').select('display_name,screen_name').eq('id', session.user.id).single()
      .then(({ data: p }) => setName(customerName(p, merchantView, session.user.email || '')));
  }, [uid, merchantView]);

  // Search in the database (search_services): name, description and hidden tags, tolerant of small
  // spelling mistakes; Business first, then Growth, then Starter. Loads PAGE results at a time.
  async function run(x: typeof EMPTY, scroll: boolean, more = false) {
    const me = ++latest.current;
    setErr('');
    setBusy(true);
    if (!more) setLooking(true);
    const from = more ? (rows?.length ?? 0) : 0;
    const { data, error } = await supabase
      .rpc('search_services', { p_q: x.q.replace(/[%_\\]/g, ' ').trim(), p_city: x.city.trim(), p_village: x.village.trim() })
      .select('id,merchant_id,title,photos,photo_focus,price,price_from,show_hours,hours,priority,city,village,listed_as,away,away_back,profiles(display_name)')
      .range(from, from + PAGE - 1);
    if (me !== latest.current) return; // a newer search has started; ignore this one
    setBusy(false);
    setLooking(false);
    if (error) return setErr('Something went wrong. Please try again.');
    const page = (data as unknown as Row[]) ?? [];
    const list = more ? [...(rows ?? []), ...page] : page;
    setRows(list);
    setHasMore(page.length === PAGE);
    setQuery(x);
    fetchListingRatings(list.map((r) => r.id)).then(setRatings);
    if (scroll) setTimeout(() => sc.current?.scrollTo({ y: resultsY.current, animated: true }), 60);
    // Search insights (v39): count it once it's finished: Search pressed now, or nothing changed for a moment.
    if (!more) {
      if (settle.current) clearTimeout(settle.current);
      const note = { q: x.q, city: x.city, village: x.village, results: page.length };
      if (scroll) noteSearch(note);
      else settle.current = setTimeout(() => noteSearch(note), SETTLE_MS);
    }
  }
  const search = () => { setTyping(false); run(f, true); };
  // A real search is showing (2+ letters, or a Parish/Village), not the everything-list of browsing.
  const searching = query.q.trim().length >= 2 || !!query.city.trim() || !!query.village.trim();
  const clear = () => setF(EMPTY); // the live search above then shows everything again
  const filtered = !!(query.q || query.city || query.village); // the results shown are a search, not everything
  const screenW = useWindowDimensions().width;
  const narrow = screenW < 430; // phones: smaller headline and sun, so they never overlap
  const wide = screenW >= 900;  // computers: full-width hero, one-line search, content from the left edge

  // Show the guide once the opening animation has finished and the listings have loaded. Every screen size: the
  // phone layout and the computer layout each mark their own search, area, invitation, listings and ☰.
  const showGuide = guideSeen === false && introDone && !!rows?.length;
  useEffect(() => { if (showGuide) setGuideOpen(true); }, [showGuide]);
  // "How to use Servly" (☰ menu, or the link at the bottom for guests) plays it again.
  // It starts from the top of Home (the link sits at the bottom), so step 1 lights up the real search box.
  useGuideReplay(useCallback(() => {
    sc.current?.scrollTo({ y: 0, animated: false }); scrollY.current = 0;
    setTimeout(() => setGuideOpen(true), 60);
  }, []));
  const guideSteps: GuideStep[] = [
    { target: searchRef, title: 'Search for any service', text: 'Type what you need, like "photographer" or "plumber". The listings below change as you type.' },
    { target: areaRef, title: 'Pick your area', text: 'Choose a parish or village to see services near you. Leave them empty to see all of Antigua and Barbuda.' },
    { target: inviteRef, title: 'Run a business?', text: `${wide ? 'Click' : 'Tap'} here to list your own services on Servly, so customers can find you.` },
    { target: listRef, title: 'Browse the listings', text: wide
      ? 'Use the ‹ › arrows on each row to see more. Click a card for photos, prices, opening hours and reviews, then message or call the business.'
      : 'Swipe each row left and right to see more. Tap a card for photos, prices, opening hours and reviews, then message or call the business.' },
    session
      ? { target: menuRef, title: 'Your menu', text: (wide ? 'Click' : 'Tap') + ' ☰ for your Messages, Account and Bookings. If you run a business, switch to Merchant view here.' }
      : { target: menuRef, title: 'Log in or sign up', text: 'Browsing is free and needs no account. Log in to message businesses, leave reviews or list your own services.' },
  ];

  // The pieces of the page (laid out below for phones or computers).
  const topBar = (
    <>
        {/* Top bar: the logo (full pin + the name cropped below its flag underline) and Log in / ☰. */}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: LOGO_W * 0.05 }}>
            <View style={{ width: LOGO_W * 0.215, height: LOGO_W * LOGO_RATIO, overflow: 'hidden' }}>
              <Image source={require('../../assets/logo.png')} style={{ width: LOGO_W, height: LOGO_W * LOGO_RATIO }} />
            </View>
            <View style={{ width: LOGO_W * 0.725, height: LOGO_W * LOGO_RATIO * 0.63, overflow: 'hidden' }}>
              <Image source={require('../../assets/logo.png')} style={{ width: LOGO_W, height: LOGO_W * LOGO_RATIO, marginLeft: -LOGO_W * 0.275 }} />
            </View>
          </View>
          <View ref={menuRef} collapsable={false}>
            {session ? <MenuButton /> : (
              <Pressable onPress={() => router.push('/login')} style={[ui.row, { alignItems: 'center', gap: 6 }]}>
                <Ionicons name="log-in-outline" size={20} color={colors.blue} />
                <Text style={{ fontWeight: '700', fontSize: 16, color: colors.blue }}>Log in</Text>
              </Pressable>
            )}
          </View>
        </View>
    </>
  );
  const invite = (
    <>
        {/* For businesses: a quiet invitation under the hero. */}
        {/* Computers: the box hugs the button, so the guide's gold outline is exactly the button's size. */}
        <View ref={inviteRef} collapsable={false} style={wide ? { alignSelf: 'flex-start' } : undefined}>
        <Pressable onPress={() => (session ? router.push('/offer') : router.push({ pathname: '/login', params: { mode: 'up' } }))}
          style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: '#EAF3FB' },
            // Computers: ends exactly where the second listing card below ends.
            wide && { alignSelf: 'flex-start', width: CARD_W * 2 + GAP }]}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="storefront" size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.ink }}>Run a business?</Text>
            <Text style={{ color: colors.muted, fontSize: 14 }}>List your services on Servly</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.blue} />
        </Pressable>
        </View>
    </>
  );
  const results = (
    <>
        <View ref={listRef} collapsable={false} onLayout={(e) => { resultsY.current = e.nativeEvent.layout.y; }} style={{ gap: 12 }}>
          {/* Only while searching (owner 2026-11-28): browsing Home never says how many listings Servly has. */}
          {rows && searching && rows.length > 0 && (
            <Text style={ui.muted}>{rows.length}{hasMore ? '+' : ''} {rows.length === 1 && !hasMore ? 'service' : 'services'} found</Text>
          )}
          {rows?.length === 0 && (
            <View style={[ui.card, { borderColor: colors.red, borderWidth: 2 }]}>
              <Text style={ui.muted}>No services found. Check the spelling, or delete a few letters to see more.</Text>
            </View>
          )}
          {/* Two swipe rows (see splitRows): the highest-paying plan in these results is "Popular picks", the rest
              "More local services". The headings never name a tier and are never empty. */}
          {rows && splitRows(rows).map((r) => <ListingRow key={r.title} title={r.title} rows={r.list} ratings={ratings} />)}
          {hasMore && (
            <Pressable style={[ui.btn, ui.outline]} onPress={() => run(query, false, true)} disabled={busy}>
              {busy ? <ActivityIndicator color={colors.blue} /> : <Text style={[ui.btnText, { color: colors.ink }]}>Show more services</Text>}
            </Pressable>
          )}
        </View>
    </>
  );
  const legal = <View style={{ marginTop: 16 }}><LegalLinks /></View>;

  // Computers: everything runs edge to edge. Content starts at the left (people read left to right); the ☰ sits far right.
  if (wide) {
    const column = { width: '100%' as const, paddingHorizontal: 56 };
    return (
      <SafeAreaView style={ui.screen}>
        <View ref={guideRoot} collapsable={false} style={{ flex: 1 }}>
        <ScrollView ref={sc} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled"
          onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={32}>
          <View style={[column, { paddingVertical: 16, gap: 12 }]}>
            {topBar}
            {session && <PlanBanner />}
          </View>

          {/* Full-width hero: big headline left, the flag's gold sun rising on the right, one-line search. */}
          <View style={{ backgroundColor: colors.harbour, overflow: 'hidden' }}>
            {/* The sun's faded glow breathes a few times when the page opens, then rests. */}
            <SunGlow style={{ position: 'absolute', right: -120, top: -150, width: 560, height: 560, borderRadius: 280, backgroundColor: 'rgba(252, 209, 22, 0.14)' }} />
            <View pointerEvents="none" style={{ position: 'absolute', right: -40, top: -70, width: 380, height: 380, borderRadius: 190, backgroundColor: colors.gold }} />
            <View style={[column, { paddingTop: 64, paddingBottom: 56, gap: 18 }]}>
              {!!session && !!name && <Text style={{ color: '#BFD8EE', fontSize: 17, fontWeight: '600' }} numberOfLines={1}>Welcome back, {name}</Text>}
              <Text style={{ fontFamily: fonts.heading, fontSize: 60, lineHeight: 62, color: '#fff', letterSpacing: -1.5, maxWidth: 680 }}>
                Whatever you need, someone's ready.
              </Text>
              <Text style={{ color: '#CFE3F5', fontSize: 19, lineHeight: 27, maxWidth: 560 }}>
                Find trusted local services across Antigua and Barbuda, and message or call them directly.
              </Text>
              {/* One-line search bar: what, city, village, Search. */}
              <View style={{ marginTop: 14, flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 20, padding: 8, maxWidth: 1000,
                boxShadow: '0px 18px 40px rgba(0, 0, 0, 0.25)' }}>
                <View ref={searchRef} collapsable={false} style={{ flex: 2, minWidth: 0 }}>
                  <TextInput style={[ui.field, wideField, { paddingLeft: 46, paddingRight: 44 }]} placeholder="What do you need? e.g. photographer" placeholderTextColor={colors.muted}
                    value={f.q} onChangeText={set('q')} onSubmitEditing={search} returnKeyType="search" autoCorrect={false}
                    onFocus={() => setTyping(true)} onBlur={() => setTimeout(() => setTyping(false), 200)} />
                  <View pointerEvents="none" style={{ position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
                    <Ionicons name="search" size={21} color={colors.blue} />
                  </View>
                  {looking && <ActivityIndicator color={colors.blue} pointerEvents="none" style={{ position: 'absolute', right: 16, top: 0, bottom: 0 }} />}
                </View>
                {/* Parish and village pick from lists (src/lib/places.ts), or use what they type. */}
                <View ref={areaRef} collapsable={false} style={{ flex: 2, minWidth: 0, flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1, minWidth: 0 }}><PlacePicker label="Parish" placeholder="Parish" value={f.city} onChange={set('city')} options={PARISHES} boxStyle={wideField} /></View>
                  <View style={{ flex: 1, minWidth: 0 }}><PlacePicker label="Village" placeholder="Village" value={f.village} onChange={set('village')} options={VILLAGES} boxStyle={wideField} /></View>
                </View>
                <Pressable style={[ui.btn, { backgroundColor: colors.gold, height: 56, borderRadius: 14, paddingHorizontal: 28 }]} onPress={search} disabled={busy}>
                  {busy ? <ActivityIndicator color={colors.ink} /> : <Text style={{ fontFamily: fonts.title, fontSize: 18, color: colors.ink }}>Search services</Text>}
                </Pressable>
              </View>
              <View style={{ maxWidth: 640 }}><SearchSuggestions q={f.q} show={typing} onSearch={pickSuggestion} /></View>
              {!!err && <Text style={{ color: '#FFD3D8', fontSize: 15 }}>{err}</Text>}
              {filtered && (
                <Pressable onPress={clear} disabled={busy} style={{ alignSelf: 'flex-start' }}>
                  <Text style={{ color: '#CFE3F5', fontWeight: '700', textDecorationLine: 'underline' }}>Clear search and show everything</Text>
                </Pressable>
              )}
            </View>
            <View style={{ flexDirection: 'row', height: 8 }}>
              {flag.map((st, i) => <View key={i} style={{ flex: st.flex, backgroundColor: st.color }} />)}
            </View>
          </View>

          <View style={[column, { paddingTop: 28, gap: 28 }]}>
            {invite}
            {results}
            {/* Guests have no ☰ menu, so the guide's replay link sits here for them. */}
            {!session && (
              <Pressable onPress={replayGuide} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
                <Ionicons name="help-circle-outline" size={18} color={colors.blue} />
                <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 15 }}>How to use Servly</Text>
              </Pressable>
            )}
            {legal}
          </View>
        </ScrollView>
        {guideOpen && (
          <FirstTimeGuide steps={guideSteps} root={guideRoot}
            scrollBy={(dy, animated) => sc.current?.scrollTo({ y: Math.max(0, scrollY.current + dy), animated })}
            onClose={() => { setGuideOpen(false); sc.current?.scrollTo({ y: 0, animated: true }); }} />
        )}
        </View>
      </SafeAreaView>
    );
  }

  // Phones and small screens.
  return (
    <SafeAreaView style={ui.screen}>
      <View ref={guideRoot} collapsable={false} style={{ flex: 1 }}>
      <ScrollView ref={sc} contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled"
        onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={32}>
        {topBar}

        {session && <PlanBanner />}

        {/* Hero: harbour blue with the flag's gold sun rising in the corner, the tagline as the headline,
            and the search right inside it (searching is what most people come for). Flag ribbon along the bottom. */}
        <View style={{ backgroundColor: colors.harbour, borderRadius: 28, overflow: 'hidden', marginTop: 4, boxShadow: '0px 14px 32px rgba(11, 58, 99, 0.28)' }}>
          {/* The sun's faded glow breathes a few times when the page opens, then rests. */}
          <SunGlow style={{ position: 'absolute', right: -70, top: narrow ? -80 : -70, width: narrow ? 190 : 230, height: narrow ? 190 : 230, borderRadius: 115, backgroundColor: 'rgba(252, 209, 22, 0.16)' }} />
          <View pointerEvents="none" style={{ position: 'absolute', right: narrow ? -46 : -34, top: narrow ? -52 : -34, width: narrow ? 120 : 150, height: narrow ? 120 : 150, borderRadius: 75, backgroundColor: colors.gold }} />
          <View style={{ padding: 22, paddingTop: 26, gap: 14 }}>
            {!!session && !!name && <Text style={{ color: '#BFD8EE', fontSize: 15, fontWeight: '600', maxWidth: '68%' }} numberOfLines={1}>Welcome back, {name}</Text>}
            <Text style={{ fontFamily: fonts.heading, fontSize: narrow ? 30 : 36, lineHeight: narrow ? 33 : 39, color: '#fff', letterSpacing: -0.8, maxWidth: narrow ? '80%' : '82%', marginTop: narrow ? 18 : 0 }}>
              Whatever you need, someone's ready.
            </Text>
            <Text style={{ color: '#CFE3F5', fontSize: 16, lineHeight: 22, maxWidth: 420 }}>
              Find trusted local services across Antigua and Barbuda, and message or call them directly.
            </Text>
            {/* The whole box is the text field (so any tap starts typing); the icon sits on top and ignores taps. */}
            <View ref={searchRef} collapsable={false} style={{ marginTop: 6 }}>
              <TextInput style={[ui.field, { paddingLeft: 46, paddingRight: 44, height: 56, borderRadius: 16, borderWidth: 0, backgroundColor: '#fff', fontSize: 17, width: '100%', minWidth: 0 }]}
                placeholder="What do you need? e.g. photographer" placeholderTextColor={colors.muted}
                value={f.q} onChangeText={set('q')} onSubmitEditing={search} returnKeyType="search" autoCorrect={false}
                    onFocus={() => setTyping(true)} onBlur={() => setTimeout(() => setTyping(false), 200)} />
              <View pointerEvents="none" style={{ position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
                <Ionicons name="search" size={21} color={colors.blue} />
              </View>
              {looking && <ActivityIndicator color={colors.blue} pointerEvents="none" style={{ position: 'absolute', right: 16, top: 0, bottom: 0 }} />}
            </View>
            <SearchSuggestions q={f.q} show={typing} onSearch={pickSuggestion} />
            <View ref={areaRef} collapsable={false} style={ui.row}>
              {/* Parish and village pick from lists (src/lib/places.ts), or use what they type. */}
              <View style={{ flex: 1, minWidth: 0 }}><PlacePicker label="Parish" placeholder="Parish" value={f.city} onChange={set('city')} options={PARISHES} boxStyle={heroField} textColor="#fff" placeholderColor="#9FBCD6" /></View>
              <View style={{ flex: 1, minWidth: 0 }}><PlacePicker label="Village" placeholder="Village" value={f.village} onChange={set('village')} options={VILLAGES} boxStyle={heroField} textColor="#fff" placeholderColor="#9FBCD6" /></View>
            </View>
            {!!err && <View style={ui.row}><Text style={{ flex: 1, color: '#FFD3D8', fontSize: 14 }}>{err}</Text>{err.startsWith('Something') && <Pressable onPress={search}><Text style={{ color: colors.gold, fontWeight: '700' }}>Try again</Text></Pressable>}</View>}
            <Pressable style={[ui.btn, { backgroundColor: colors.gold, height: 54, borderRadius: 16 }]} onPress={search} disabled={busy}>
              {busy ? <ActivityIndicator color={colors.ink} /> : <Text style={{ fontFamily: fonts.title, fontSize: 18, color: colors.ink }}>Search services</Text>}
            </Pressable>
            {filtered && (
              <Pressable onPress={clear} disabled={busy} style={{ alignSelf: 'center' }}>
                <Text style={{ color: '#CFE3F5', fontWeight: '700', textDecorationLine: 'underline' }}>Clear search and show everything</Text>
              </Pressable>
            )}
          </View>
          <View style={{ flexDirection: 'row', height: 6 }}>
            {flag.map((st, i) => <View key={i} style={{ flex: st.flex, backgroundColor: st.color }} />)}
          </View>
        </View>

        {invite}

        {results}
        {/* Guests have no ☰ menu, so the guide's replay link sits here for them (phone-sized screens). */}
        {!session && (
          <Pressable onPress={replayGuide} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 }}>
            <Ionicons name="help-circle-outline" size={18} color={colors.blue} />
            <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 15 }}>How to use Servly</Text>
          </Pressable>
        )}
        {legal}
      </ScrollView>
      {guideOpen && (
        <FirstTimeGuide steps={guideSteps} root={guideRoot}
          scrollBy={(dy, animated) => sc.current?.scrollTo({ y: Math.max(0, scrollY.current + dy), animated })}
          onClose={() => { setGuideOpen(false); sc.current?.scrollTo({ y: 0, animated: true }); }} />
      )}
      </View>
    </SafeAreaView>
  );
}
