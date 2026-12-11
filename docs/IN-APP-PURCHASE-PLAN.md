# In-app purchase plan (Apple and Google)

Written 2026-12-09. Claude's reading of the store rules, not legal advice. Re-check the live pages before each
submission.

**APPROVED by the owner 2026-12-09 "as recommended":** RevenueCat; five combined products; in-app buttons only in
the last 7 days of a free trial; invite code box hidden in the phone apps; the refund sentence for store payments;
OK to install `react-native-purchases` and for database v48. **Still open: the in-app prices** (decision 3).

**CHANGED 2026-12-09 (owner):** Track B is no longer only a backup. Switch in-app buying on **as soon as the
store accounts, agreements and products are ready** (ideally the first submission, at the latest before Specials
around 15 March), so merchants can do everything in the app: plans, the bookings upgrade, and later Specials and
job posts (all digital, so all through Apple/Google). The website keeps its own payments for those who prefer it.
In-app prices are US$ (Apple's Antigua storefront uses US$). Apps selling physical goods, such as AllMart (food,
groceries), take their own card payments, so they can show EC$.

**DECIDED 2026-12-09 (owner): in-app price = website price + about 17%**, so the 15% store fee is covered. Exactly
17.6% keeps the same money, rounded up to the nearest store price point (table in decision 3): Starter US$21.99,
Starter with bookings US$32.99, Growth US$43.99, Growth with bookings US$54.99, Business US$74.99. Check the
exact price points in App Store Connect / Play Console when the products are created.

**BUILT 2026-12-09:** Track A is live in the code. Track B is built and switched OFF (`EXPO_PUBLIC_IAP`). Still to do:
v48 not run, `store-events` not deployed, and the Admin "pays through" line not added. Switch-on steps are in
OWNER-GUIDE 6b. Where the build differs from this plan: on every RevenueCat event, the server asks RevenueCat for the
merchant's current subscription rather than trusting the event. Store bookings count while the subscription runs (not
by the 32-day payment rule).

## The two tracks (agreed 2026-12-09)
- **Track A, first store submission:** merchants pay on the website only (ACB / CyberSource). The iPhone and
  Android apps show **no prices, no Pay button and no link or hint to pay on the website**
  (`docs/STORE-BILLING.md`, option 3).
- **Track B, built now and kept ready:** Apple In-App Purchase and Google Play Billing for the merchant plans. If
  Apple (3.1.1 / 3.1.3(b)) or Google rejects Track A, we switch Track B on and resubmit straight away
  (`docs/STORE-BILLING.md`, option 1).
- The website keeps working exactly as today, with its own prices, promo codes and automatic monthly payments.

## Facts this plan rests on (checked 2026-12-09)
- **Store fees:** Apple charges 15% under its Small Business Program (under US$1 million a year; you must apply).
  Without the program it charges 30% in a subscriber's first year. Google charges 15% in total on subscriptions
  (since 2026: 10% service fee + 5% for using Google Play Billing).
- **Currency:** in Antigua and Barbuda, both the App Store and Google Play charge in **US dollars, not XCD**.
  So in-app prices are US$ price points, such as US$21.99.
- **Apple's subscription screen rules (3.1.2):** reviewers ask to see the plan name, how long it lasts, the price,
  and working links to the Terms of Use and the Privacy Policy. There must also be a "Restore purchases" button.
- **Apple bans in-app codes that unlock features without in-app purchase (3.1.1).** That includes our founding
  invite codes typed into the app. See decision 5.
- **Libraries:** `expo-iap` is the current free library (the older `react-native-iap` is being retired).
  RevenueCat (`react-native-purchases`) is free until US$2,500 a month of in-app sales, then 1% of in-app sales.
  Both need a new app build, because they add native code (an over-the-air update can't add them).

## Decisions for the owner (Claude's recommendation first)

**1. How we build it**
- **(Recommended) RevenueCat.** It checks Apple's and Google's receipts, follows renewals, cancellations,
  refunds and failed payments in both stores, and sends Servly one simple message for each change. Servly then
  needs one new small server function instead of three hard ones.
  - Cost: free until US$2,500 a month of in-app sales (about 100 merchants paying in the app), then 1% of
    in-app sales. Website payments don't count.
  - Downsides: one more account for you, and RevenueCat receives each merchant's Servly account number (not
    their name or email) and their purchases. The Privacy Policy needs one line for it, like Sentry.
- **(Alternative) `expo-iap` plus our own server code.** No extra company and no 1%. But Claude would have to
  write the Apple receipt check (signature check in the Supabase server), the Google "real-time developer
  notifications" (a Google Cloud Pub/Sub setup) and every renewal and refund case by hand. That is more to test
  and more that can go wrong before 7 January.

**2. What we sell in the apps**
- **(Recommended) Five monthly subscriptions in one group**, so each merchant can only ever have one:
  - Business
  - Growth with bookings
  - Growth
  - Starter with bookings
  - Starter
- Apple and Google then handle moving between plans themselves:
  - A bigger plan starts at once.
  - A smaller plan starts when the paid month ends. That already matches Servly's rule for moving down.
- A separate "Bookings upgrade" subscription would be a second charge with its own renewal date. That is harder
  to explain and does not match how the website charges, so it is not recommended.
- Promo codes (LAUNCH50) stay **website only**. Apple and Google have their own offer codes, which we could add
  later.

**3. In-app prices: OPEN, owner decides**
- The app can never mention the website price.
- To keep the same money after a 15% store fee, the in-app price must be about **17.6% higher**, not 15% higher
  (50 / 0.85 = 58.82). In US$ at 2.70 XCD = US$1, rounded up to a store price point:

| Product | Website (XCD) | Same money after 15% fee | Nearest US$ price point (example) |
|---|---|---|---|
| Starter | 50 | about 58.82 XCD = US$21.79 | US$21.99 |
| Starter with bookings | 75 | about 88.24 XCD = US$32.68 | US$32.99 |
| Growth | 100 | about 117.65 XCD = US$43.57 | US$43.99 |
| Growth with bookings | 125 | about 147.06 XCD = US$54.47 | US$54.99 |
| Business | 170 | about 200.00 XCD = US$74.07 | US$74.99 |

  The exact price points available are checked in App Store Connect and Play Console when the accounts exist.

**4. Founding businesses on a free trial (until 8 March 2027)**
- Apple and Google start charging on the day of purchase; they can't wait for the trial to end.
- **(Recommended)** The in-app plan buttons only appear once a free trial has **7 days or less** left, with the
  line "Your paid month starts today. Your free trial ends on <date>."
- Founders can also keep paying on the website, as planned.

**5. Founding invite codes in the apps**
- **(Recommended)** Hide the invite code box in the iPhone and Android apps (Apple 3.1.1). Founders redeem codes
  on the website, which is already how the founders site works. The app then shows their trial normally.

**6. Refunds**
- In-app payments are refunded by Apple or Google under their own rules; Servly can't refund them.
- The Refund Policy and Terms need one added sentence for store payments. That changes lawyer-approved text, so
  it is the owner's (and maybe the lawyer's) call.
- Proposed sentence: "If you paid through the App Store or Google Play, refunds are handled by Apple or Google
  under their rules."

**7. Approvals Claude needs before building**
- OK to install the chosen package (RevenueCat's `react-native-purchases`, or `expo-iap`).
- OK for database update **v48** (below).
- OK for the Track A app changes (below).

## Track A: what changes in the phone apps (website unchanged)
One switch in the code, "store billing", decides all of this. On the website nothing changes.
- **Plan screen:**
  - Shows each plan's name and what it gives (listings, place in search, bookings).
  - No prices, no Choose / Renew / Pay buttons, no "+ ABST".
  - A merchant with a plan sees "Your plan: Growth, until 4 February".
  - A merchant without one sees "You don't have an active plan" (no hint about where to pay).
- **Checkout and the /pay page:** can't be opened in the phone apps (they go back to Plan).
- **Plan banner** ("Your plan ends on..."): keeps the date and drops the Renew button.
- **Offer a service:** no "+25 XCD" bookings line. With no plan, the "choose a plan" steps say "You don't have
  an active plan" instead.
- **Account:**
  - The "Automatic monthly payments" card (card on file, next charge in XCD) is hidden in the apps.
  - Past receipts stay: they are records, not offers.
- **Chats:** the dashed "Upgrade to book this customer" chip is hidden in the apps.
- **Invite code box:** hidden in the apps (decision 5).
- **Known risk:** a merchant can't buy anything in the app, so Apple may still reject under 3.1.1 / 3.1.3(b).
  That is why Track B is built at the same time.

## Track B: how in-app buying works
**What the merchant sees**
- Plan screen, phone apps only: the five products with the store's price (in US$, from Apple or Google), what
  each one gives, "Renews every month until you cancel", links to the Terms of Use and Privacy Policy, a
  **Restore purchases** button, and **Manage subscription** (opens the store's own page).
- **KeepListings still comes first:** choosing a smaller plan than the live listings allow asks which listings to
  keep before the purchase starts, as today.
- After paying, the screen waits for Servly's server to confirm the plan, then goes on (to Offer if they have no
  listing yet), like the website.

**On the server (Supabase)**
- Each purchase carries the merchant's Servly account id:
  - RevenueCat's "app user id" = the Supabase user id;
  - with `expo-iap`, Apple's appAccountToken and Google's obfuscated account id.
- Servly never trusts the app's word. The plan changes only after RevenueCat (or Apple/Google directly) confirms it.
- New server function `store-events`: receives each change (bought, renewed, moved up or down, cancelled,
  payment failed, refunded, expired) and calls the database.

**Database update v48 (proposal, needs the owner's OK)**
- New table `store_subscriptions`:
  - one row per merchant subscription: store (apple / google), product, store id, status, renews or not, ends at,
    last event;
  - row-level security on, merchants read only their own, only the server writes.
- New function `store_plan_update(...)`:
  - reuses `apply_plan_change` (pausing extra listings works exactly as today);
  - sets `plan_expires_at` to the **store's end date** (not "+1 month"; the store decides the dates);
  - writes a `payments` row with provider apple / google, the store's transaction id, the amount and currency
    the store reports, and booking yes/no.
  - Because of that `payments` row, `merchant_has_booking` (Business, or bookings upgrade paid in the last 32
    days) works with no change.
- `activate_plan`, promo codes, ABST, trials and invites are **not changed**.
- **Paying twice is blocked in both directions:**
  - `renewals_due()` (website automatic payments) skips merchants with an active store subscription.
  - `payment-start` refuses a website payment while a store subscription is active and set to renew ("You pay
    for Servly through the App Store / Google Play. Manage it there.").
  - The app's buy buttons are hidden while a website-paid plan is running with automatic payments on.
- **Switching from website to app:** turn website automatic payments off and buy in the app in the last 7 days
  of the paid time. The same 7-day rule covers trials.
- **Refunds, failed payments and cancellations from the stores:**
  - A refund ends the plan at once (the same as Admin turning it off).
  - A cancellation keeps the plan to the end date.
  - A failed renewal keeps listings visible during the store's grace period. Owner step: switch on the shortest
    Billing Grace Period, to match the website's 3 days.
- **Receipts:** store payments show in the receipts list as "Paid through the App Store / Google Play" without a
  Servly PDF, because Apple or Google sends the receipt.
- **Admin:** the merchant card shows "Pays through: website / App Store / Google Play".
- **Notifications:** plan-ending reminders say "renews through the App Store" for store payers.

## Owner-only steps (when the accounts exist)
**Apple (App Store Connect)**
1. Accept the Paid Applications Agreement.
2. Add the bank account and tax forms (as a non-US business: W-8BEN-E).
3. Apply for the **App Store Small Business Program** (15%).
4. Create the subscription group and the five products, with their prices and short descriptions.
5. Turn on the Billing Grace Period.
6. Make a sandbox tester account.
7. Make an App Store Connect API key (for RevenueCat). Claude says exactly where.

**Google (Play Console)**
1. Set up the payments profile (bank, tax).
2. Create the five subscriptions, then set the grace period.
3. Add licence testers.
4. Make a service account for RevenueCat (Claude gives the steps).

**RevenueCat (if chosen)**
1. Create a free account and a project.
2. Connect Apple and Google using the keys above.
3. Add the webhook address Claude gives. Never paste secret keys into the chat; Claude says where each one goes.

**Account-type note**
- If Google ends up as an **Individual** account (the 18 Dec fallback), new personal accounts must run a closed
  test with 12 testers for 14 days before going public.
- An Organization account doesn't have this step, so the Friday 11 Dec Organization application matters.

## Timeline to 7 January (dates are targets)
| When | Who | What |
|---|---|---|
| 9-10 Dec | Owner | Approve this plan: decisions 1-7 |
| 10-15 Dec | Claude | Track A app changes, package install, v48 file, `store-events` function, tests; one new preview build to check on the phone |
| Fri 11 Dec | Owner | Apply for Apple and Google Organization accounts with D-U-N-S 815154458 (Individual fallback 18 Dec) |
| As soon as accounts exist | Owner | Agreements, bank, tax, Small Business Program, products, testers, RevenueCat connection |
| About 16-19 Dec | Claude + owner | Final store builds (they include the in-app package, switched off for Track A); submit both. Reviews slow down over Christmas. |
| Late Dec - early Jan | Claude + owner | Sandbox test of Track B (buy, renew, move up and down, cancel, refund) once the agreements are active |
| If rejected | Claude | Switch Track B on, then resubmit with the products attached for review |
| 7 Jan | Everyone | Launch. Website payments as planned; founders' trials run to 8 March, so in-app buying isn't urgent on day one |

Why the in-app package goes into the first store build even though Track A doesn't use it: it is native code.
If it is in from the start, switching Track B on later is a normal app update plus resubmission, not a new
native build. It also keeps over-the-air fixes working.

## Sources (checked 2026-12-09)
- Apple App Review Guidelines 3.1.1, 3.1.2, 3.1.3(b): https://developer.apple.com/app-store/review/guidelines/
- Apple price-increase thresholds table (Antigua and Barbuda = USD):
  https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/auto-renewable-subscription-price-increase-thresholds/
- Google Play service fees: https://support.google.com/googleplay/android-developer/answer/112622 and
  https://android-developers.googleblog.com/2026/03/a-new-era-for-choice-and-openness.html
- Google Play buyer currency (Antigua and Barbuda = USD): https://support.google.com/googleplay/android-developer/answer/9306917
- Google real-time developer notifications: https://developer.android.com/google/play/billing/rtdn-reference
- Apple App Store Server Notifications: https://developer.apple.com/documentation/appstoreservernotifications/receiving-app-store-server-notifications
- RevenueCat pricing: https://www.revenuecat.com/pricing
- expo-iap: https://hyochan.github.io/expo-iap ; Expo guide: https://docs.expo.dev/guides/in-app-purchases/
