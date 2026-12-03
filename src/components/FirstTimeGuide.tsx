import { useEffect, useRef, useState, type RefObject } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, Text, View, useWindowDimensions, type ViewInstance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, fonts } from '../lib/theme';
import { measureWithin } from '../lib/measure';
import { resetLogoTip } from './LogoTip';
import { Spotlight } from './Spotlight';

const SEEN = 'servly.guide.seen'; // saved on this device once the guide is finished or skipped
export const MERCHANT_SEEN = 'servly.merchantGuide.seen'; // the merchant welcome tour on Account
const PAD = 8;                    // space around the spotlighted part
const MAX_HOLE = 360;             // tall parts (the listings) are only lit at the top
const WEB = Platform.OS === 'web';

// Website: is a finger on the screen, and when did the person last scroll by hand? (2026-12-03: on real Android
// phones Chrome undid the tour's scroll when it happened while a tap was still finishing, so the page stayed at the
// top while the card waited at the bottom.) The tour waits for the tap to end, and stops re-centring once the person
// scrolls by hand.
let touching = false, handScrollAt = 0;
if (WEB && typeof window !== 'undefined') {
  const opts = { passive: true, capture: true } as AddEventListenerOptions;
  window.addEventListener('touchstart', () => { touching = true; }, opts);
  window.addEventListener('touchend', () => { touching = false; }, opts);
  window.addEventListener('touchcancel', () => { touching = false; }, opts);
  window.addEventListener('touchmove', () => { handScrollAt = Date.now(); }, opts);
  window.addEventListener('wheel', () => { handScrollAt = Date.now(); }, opts);
}
// Website: scroll the box the part sits in, straight from where it really is now (no remembered position).
function webScroll(target: unknown, dy: number) {
  let el = (target as HTMLElement | null)?.parentElement ?? null;
  while (el) {
    const st = getComputedStyle(el);
    if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      el.scrollTop = Math.max(0, el.scrollTop + dy);
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export type GuideStep = { target: RefObject<ViewInstance | null>; title: string; text: string };

// "How to use Servly" (☰ menu, and a link on Home for guests) shows the guide again: Home listens with
// useGuideReplay and opens it when replayGuide() is called.
const replayers = new Set<() => void>();
export function replayGuide() { resetLogoTip(); replayers.forEach((open) => open()); }
export function useGuideReplay(open: () => void) {
  useEffect(() => {
    replayers.add(open);
    return () => { replayers.delete(open); };
  }, [open]);
}

// The merchant welcome tour (Account, Merchant view) has its own replay: "How to use Servly" in Merchant view.
const merchantReplayers = new Set<() => void>();
export function replayMerchantGuide() { merchantReplayers.forEach((open) => open()); }
export function useMerchantGuideReplay(open: () => void) {
  useEffect(() => {
    merchantReplayers.add(open);
    return () => { merchantReplayers.delete(open); };
  }, [open]);
}

// Has this device already seen the guide? (null while checking) `key`: which guide (Home by default).
export function useGuideSeen(key = SEEN) {
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => { AsyncStorage.getItem(key).then((v) => setSeen(v === '1')).catch(() => setSeen(true)); }, [key]);
  return seen;
}

// The first-time guide on Home: the screen dims, one part at a time is lit up (search, area, listings…),
// and a card underneath says what it does. Next / Back / Skip; "Got it" on the last step. It is remembered
// on the device, so it only ever shows once. `root` is the view the guide covers (the targets live inside it);
// `scrollBy(dy)` scrolls Home by dy so the next part comes into view.
export function FirstTimeGuide({ steps, root, scrollBy, onClose, storageKey = SEEN }: {
  steps: GuideStep[]; root: RefObject<ViewInstance | null>; scrollBy: (dy: number, animated: boolean) => void; onClose: () => void;
  storageKey?: string; // where "seen" is saved (the Home guide, or the merchant welcome tour)
}) {
  const [H, setH] = useState(useWindowDimensions().height); // height of the area the guide covers
  const W = useWindowDimensions().width;
  const wide = W >= 900; // computers (website): the card sits beside the lit part instead of across the screen
  const [i, setI] = useState(0);
  const [hole, setHole] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [cardH, setCardH] = useState(230); // the info card's height (measured once it shows)
  const cardHRef = useRef(230);
  const fade = useRef(new Animated.Value(0)).current;
  // Website: heights are read from the page itself (offsetHeight), in the same units the outline and card are placed
  // in. Found 2026-12-03: on a phone whose Chrome scales pages (text size / zoom), onLayout gave bigger numbers, so
  // the part sat too low and the card far above it.
  const overlayRef = useRef<ViewInstance>(null);
  const cardRef = useRef<ViewInstance>(null);
  const HRef = useRef(H);
  const pageH = (ref: { current: unknown }, fallback: number) =>
    (WEB ? (ref.current as HTMLElement | null)?.offsetHeight : 0) || fallback;

  // Light up step i: scroll it into view if needed, then measure where it sits on screen.
  useEffect(() => {
    let alive = true;
    const measure = (then: (r: { x: number; y: number; w: number; h: number }) => void) => {
      const t = steps[i]?.target.current, r = root.current;
      if (!t || !r) return;
      measureWithin(t, r, then); // the part's place inside the guide's area (page-zoom safe on the website)
    };
    // Where the top of the lit part should sit.
    // Website (every screen size; owner 2026-12-02/03: people thought the page was blank when the card was far away
    // or off screen): the lit part and its card, together, go to the middle of the screen.
    // Phone app: between the top area and the card below it (as before).
    const wantFor = (r: { y: number; h: number }) => {
      const together = Math.min(r.h, MAX_HOLE) + PAD * 2 + 14 + cardHRef.current;
      const H = HRef.current;
      return WEB ? Math.max(16 + PAD, (H - together) / 2 + PAD) : Math.max(70, Math.min(r.y, H - Math.min(r.h, MAX_HOLE) - 280));
    };
    const holeOf = (m: { x: number; y: number; w: number; h: number }) =>
      ({ x: m.x - PAD, y: m.y - PAD, w: m.w + PAD * 2, h: Math.min(m.h, MAX_HOLE) + PAD * 2 });
    // Is the lit part (the part that is outlined) fully on the screen?
    const onScreen = (m: { y: number; h: number }) => m.y - PAD >= 0 && m.y + Math.min(m.h, MAX_HOLE) + PAD <= HRef.current;
    setHole(null);
    fade.setValue(0);
    // Move the page by dy. Website: the page JUMPS (never glides), straight from its real position.
    const jump = (dy: number) => {
      if (!WEB) return scrollBy(dy, true);
      if (!webScroll(steps[i]?.target.current, dy)) scrollBy(dy, false);
    };
    const go = (r: { x: number; y: number; w: number; h: number }, attempt: number) => {
      const dy = r.y - wantFor(r);
      const scrolled = Math.abs(dy) > 4;
      // Website: the page JUMPS to the part. Phone browsers often stop a gliding scroll early (found 2026-12-03:
      // the card ended up at one edge and the lit part far away or off screen). Phone app: it glides.
      if (scrolled) jump(dy);
      // Wait until the page has stopped moving (slower phones, or page zoom, can take longer than the usual
      // scroll time), then draw the outline where the part ended up. Gives up waiting after about 2 seconds.
      // A long glide can start late, so "not moving" only counts once the part has moved, or after about a second.
      let last: { x: number; y: number; w: number; h: number } | null = null, tries = 0;
      const settle = () => {
        if (!alive) return;
        measure((m) => {
          if (!alive) return;
          const moved = WEB || !scrolled || Math.abs(m.y - r.y) > 4 || tries >= 10;
          const still = moved && last && Math.abs(m.y - last.y) < 1 && Math.abs(m.x - last.x) < 1;
          if (!still && tries++ < 20) { last = m; setTimeout(settle, WEB ? 60 : 100); return; }
          // Website: still not fully on screen (the page moved again, or the browser bar changed size)? Try again.
          if (WEB && attempt < 2 && scrolled && !onScreen(m)) { go(m, attempt + 1); return; }
          setHole(holeOf(m));
          Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: false }).start();
          AccessibilityInfo.announceForAccessibility?.(`${steps[i].title}. ${steps[i].text}`);
          // Then keep the outline (and its card) on the part, in case the page moves again. Phone app: 2 seconds.
          // Website: for as long as the step shows (found 2026-12-03: Account was still loading banners, receipts and
          // photos, which pushed the part away from its card). A part that ends up off screen is brought back, until
          // the person scrolls by hand; then the tour only follows, so it never fights them.
          let follow = 0, rescrolls = 0;
          const shownAt = Date.now();
          const keep = () => {
            if (!alive || (!WEB && follow++ >= 13)) return;
            measure((n) => {
              if (!alive) return;
              if (WEB && !onScreen(n) && rescrolls < 20 && handScrollAt < shownAt) {
                rescrolls++;
                jump(n.y - wantFor(n));
                setTimeout(keep, 80);
                return;
              }
              if (Math.abs(n.y - m.y) >= 1 || Math.abs(n.x - m.x) >= 1) { m = n; setHole(holeOf(n)); }
              setTimeout(keep, WEB ? 200 : 150);
            });
          };
          setTimeout(keep, 150);
        });
      };
      setTimeout(settle, scrolled ? (WEB ? 80 : 250) : 30);
    };
    // Wait for the part to be on the page (found 2026-12-03: the tour could start while Account was still loading,
    // found nothing, and showed its card with nothing lit). Checks for up to 6 seconds; only then shows the card alone.
    const start = (tries: number) => {
      if (!alive) return;
      const again = () => {
        if (tries < 40) { setTimeout(() => start(tries + 1), 150); return; }
        Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: false }).start(); // give up: card on its own
      };
      if (!steps[i]?.target.current || !root.current) return again();
      measure((r) => { if (!alive) return; if (r.h > 0 && r.w > 0) go(r, 0); else again(); });
    };
    // Website: wait until the finger is off the screen (the tap on Next or the menu), then a moment more.
    const whenTouchEnds = (then: () => void, waited = 0) => {
      if (!alive) return;
      if (touching && waited < 3000) { setTimeout(() => whenTouchEnds(then, waited + 50), 50); return; }
      setTimeout(then, 120);
    };
    if (WEB) whenTouchEnds(() => start(0));
    else measure((r) => go(r, 0)); // phone app: unchanged (owner 2026-12-03: the app works well as it is)
    return () => { alive = false; };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  function finish() {
    AsyncStorage.setItem(storageKey, '1').catch(() => {});
    onClose();
  }

  const step = steps[i];
  const last = i === steps.length - 1;
  const shade = 'rgba(11, 58, 99, 0.82)'; // harbour blue, dimmed
  // The card goes under the lit part, or above it when there's no room underneath. It is always kept fully on
  // the screen (never pushed off the top or bottom), and sits in the middle while the next part is being found.
  const below = !hole || hole.y + hole.h + 14 + cardH + 16 <= H;
  const rawTop = !hole ? (H - cardH) / 2 : below ? hole.y + hole.h + 14 : hole.y - 14 - cardH;
  const cardPos = { top: Math.max(16, Math.min(rawTop, H - cardH - 16)) };
  // Phones: across the screen (16 from each side). Computers: 440 wide, lined up with the lit part's left edge.
  const CARD_W = 440;
  const cardX = wide
    ? { left: Math.max(16, Math.min(hole ? hole.x : (W - CARD_W) / 2, W - CARD_W - 16)), width: CARD_W }
    : { left: 16, right: 16, maxWidth: 480, alignSelf: 'center' as const };

  return (
    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} accessibilityViewIsModal ref={overlayRef}
      onLayout={(e) => { const h = pageH(overlayRef, e.nativeEvent.layout.height); HRef.current = h; setH(h); }}>
      {/* The dimmed screen, in four pieces around the lit part (taps on it do nothing). */}
      {hole ? (
        <>
          {/* The dim, with a hole whose corners match the gold ring (no square corners showing). */}
          <Spotlight hole={hole} radius={18} color={shade} />
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: hole.x, top: hole.y, width: hole.w, height: hole.h,
            borderRadius: 18, borderWidth: 3, borderColor: colors.gold, opacity: fade }} />
          {/* Taps inside the lit part are blocked too, so the guide can't be lost halfway. */}
          <View style={{ position: 'absolute', left: hole.x, top: hole.y, width: hole.w, height: hole.h }} />
        </>
      ) : <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: shade }} />}

      <Animated.View ref={cardRef} onLayout={(e) => { const h = pageH(cardRef, e.nativeEvent.layout.height); if (h > 0) { cardHRef.current = h; setCardH(h); } }}
        style={[{ position: 'absolute', ...cardX, opacity: WEB || hole ? fade : 1,
        backgroundColor: colors.card, borderRadius: 20, padding: 18, gap: 8, boxShadow: '0px 16px 40px rgba(0, 0, 0, 0.3)' }, cardPos]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {steps.map((_, n) => (
            <View key={n} style={{ width: n === i ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: n === i ? colors.blue : colors.border }} />
          ))}
          <Text style={{ marginLeft: 'auto', color: colors.muted, fontSize: 13 }}>{i + 1} of {steps.length}</Text>
        </View>
        <Text style={{ fontFamily: fonts.title, fontSize: 20, color: colors.ink }}>{step.title}</Text>
        <Text style={{ fontSize: 16, lineHeight: 23, color: colors.ink }}>{step.text}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
          {!last && (
            <Pressable onPress={finish} hitSlop={8} accessibilityRole="button">
              <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 15 }}>Skip</Text>
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
          {i > 0 && (
            <Pressable onPress={() => setI(i - 1)} accessibilityRole="button"
              style={{ height: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
              <Text style={{ fontWeight: '700', fontSize: 15, color: colors.ink }}>Back</Text>
            </Pressable>
          )}
          <Pressable onPress={() => (last ? finish() : setI(i + 1))} accessibilityRole="button"
            style={{ height: 44, paddingHorizontal: 20, borderRadius: 12, backgroundColor: colors.blue, justifyContent: 'center' }}>
            <Text style={{ fontWeight: '800', fontSize: 15, color: '#fff' }}>{last ? 'Got it' : 'Next'}</Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}
