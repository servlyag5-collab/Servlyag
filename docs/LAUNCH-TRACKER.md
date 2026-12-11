# Servly AG: launch tracker

The daily brief (`/daily-brief`) reads this file every morning. It is your single list of what is
done, what is next, and what is waiting on someone. Tick a box by changing `[ ]` to `[x]` and adding
the date, or just tell Claude "mark X as done" and it will update it.

Marks: `[x]` done · `[ ]` to do · `[?]` not sure yet (please confirm) · `[~]` waiting on someone else

Launch date: **7 January 2027** (owner's decision 2026-11-12)

---

## Stage 1: Finish the app (now)

### Built
- [x] Guest browsing, sign-up/login, password reset screens (2026-10-24)
- [x] Offer a service, edit listing, photos with framing, opening hours, tags (2026-10-28)
- [x] Two-way messages, phone privacy, reviews, support tickets, receipts (2026-10-24)
- [x] Three plans, plan screen, checkout, moving to a smaller plan (2026-10-29)
- [x] Booking app (Business tier or Bookings upgrade) (2026-10-24)
- [x] Admin dashboard, reports, blocking, push notification code (2026-10-26)
- [x] Search as you type, Home swipe rows, full-width website layout (2026-10-29)
- [x] Free trials for Founding Merchants, LAUNCH50 promo codes (2026-11-01)

### Still to build (owner's priorities, in order)
- [x] Deleting a listing (2026-11-12, database v35: merchant and admin)
- [x] Payment connection + webhook that activates plans (first full test payment 2026-11-10)
- [ ] Settings screen
- [x] Listing page designs approved and built 2026-11-17 (Starter clean, Growth showcase, Business feature page; design in docs/design/). Check them in the next test build.

### Database updates run in Supabase
- [x] All updates up to v30 run (v25 on 2026-11-02; v27-v29 on 2026-11-03; v30 on 2026-11-06; check passes)
- [x] Run v31 (fair turns in search) (database check shows it installed, 2026-11-07)
- [x] Run v32 and v33 (card payments, monthly charges) (database check shows both installed, 2026-11-11)
- [x] Run v39 and v40 (search insights, Listed as) (database check shows both installed, 2026-11-18)
- [x] You are an admin (`admins` table, OWNER-GUIDE section 1) (owner confirmed 2026-11-02)
- v21 is replaced by v24/v25 (no need to run it)

---

## Stage 2: Things only you can decide or set up

- [x] **Business registered** (owner, by 2026-11-06)
- [x] **Registered with Inland Revenue** (owner, 2026-11-20). Also registered at the Intellectual Property office.
- [x] **ABST: not needed.** Inland Revenue told the owner (2026-11-20) Servly does not need to charge the 17% sales tax. The ABST switch (v37) stays OFF, so nothing is added to any price or receipt; the "ABST applies" line was removed from the Pricing page. If sales grow a lot, ask Inland Revenue again whether ABST registration becomes required.
- [x] **Went to ACB** (2026-11-06). Payments will run through ACB using **CyberSource**. Fees: 75 USD
  (about 202.50 XCD) a month + 4% of every payment. Full list and gaps: `docs/ACB-REQUIREMENTS.md`
- [ ] **Website ready for ACB's review** (see `docs/ACB-REQUIREMENTS.md`): live servlyag.com, full
  address, support email + phone, public pricing page, delivery + security + restrictions wording, card logos.
  Done: address, email, phone (2026-11-20), pricing, delivery/security/restrictions wording. servlyag.com live
  (Coming soon page, 2026-12-05). Left: official Visa/Mastercard logos (ask ACB).
- [x] Business address: Old Road Village, St. Mary's Parish, Antigua (2026-11-06)
- [x] Support email: servlyag5@gmail.com (2026-11-06)
- [x] **Support phone number**: (268) 773-7859, the business number (2026-11-20). Now on the website's Contact page, the Coming soon page and receipts.
- [ ] **ACB meeting: next week (week of 23 Nov 2026).**
- [ ] **Ask ACB the follow-up questions.** Answered by testing: XCD works, monthly charges work, test account works, webhooks not needed. Still to ask: when the 75 USD monthly fee starts, the official Visa/Mastercard logos, whether Mastercard is accepted, and whether they can review the website from a link after the meeting.
- [x] CyberSource test (sandbox) account created (2026-11-06); Organization ID servlyag_1793983604
- [x] CyberSource test profile "Servly Test": keys created (Profile ID, Access Key, Secret Key in password manager), return and notification addresses filled in (2026-11-07)
- [x] CyberSource confirmed (2026-11-07): profile "Servly Test" active, Secure Acceptance configured, Token Management, Recurring Billing and **XCD** available in the sandbox
- [x] CyberSource webhook digital signature key created and saved in the password manager; rep confirmed webhook security is ready (2026-11-07)
- [x] CyberSource webhook subscription: NOT needed for launch (decided 2026-11-16). Payment results arrive by Merchant POST (working) and the monthly charges get CyberSource's answer directly (working since 2026-11-16).
- [x] CyberSource REST key created and added to Supabase secrets (2026-11-10)
- [x] Put the CyberSource keys into Supabase > Edge Functions > Secrets (2026-11-10: the first test payment through Servly worked, so the keys are in)
- [x] Build the first-payment connection (Claude, 2026-11-07: Pay button, secure card page, return page, webhook, database v32; tests pass; not yet online)
- [x] Run v32 (card payments) in Supabase > SQL Editor (database check shows it installed, 2026-11-07)
- [x] Add the CyberSource secrets in Supabase > Edge Functions > Secrets (2026-11-10, same evidence as above)
- [x] Put the payment functions online, then a test payment (2026-11-10: Growth + bookings, 125.00 XCD, paid)
- [x] Build the automatic monthly charge (Claude, 2026-11-10: database v33 + payment-renewals; online; first real charge waits on CyberSource tokenization)
- [x] CyberSource: XCD outlet ID and terminal ID set up by the rep; first full test payment through Servly worked (2026-11-10)
- [x] Decide how merchants pay in the store apps (2026-12-09): two tracks. A = first submission with website payment only, the apps show no prices, Pay button or website link. B = Apple/Google in-app purchase built now as the backup if A is rejected.
- [x] **In-app purchase plan approved** (2026-12-09, "as recommended": RevenueCat, five products, 7-day trial rule, invite codes website only, refund sentence, install + v48 OK). Built the same day: Track A (apps show no prices or Pay) and Track B (in-app buying, switched OFF). Tests pass.
- [ ] Run v48 (`supabase/upgrade-v48-store-billing.sql`) and deploy `store-events` + `payment-start` (only needed for Track B; safe any time; OWNER-GUIDE 6b)
- [ ] RevenueCat account + project, connected to Apple and Google (after the store accounts)
- [ ] Switch in-app buying ON as soon as the accounts, agreements and products are ready (owner 2026-12-09: the app should do everything, including the bookings upgrade and later Specials; ideally in the first submission)
- [x] In-app prices (owner 2026-12-09): website + about 17% (17.6% keeps the same money): Starter US$21.99, Starter + bookings US$32.99, Growth US$43.99, Growth + bookings US$54.99, Business US$74.99
- [ ] When the Apple/Google accounts exist: Paid Applications Agreement, bank + tax forms, Apple Small Business Program (15%), create the 5 subscriptions, sandbox testers
- [x] Password-reset email through Resend works: test arrived 2026-11-09, from "Servly AG" <noreply@servlyag.com>, signed by servlyag.com, encrypted, landed in the inbox (not spam)
- [x] CyberSource: allow saving cards (Payment Tokenization) on the Servly Test profile; then add Supabase secret CYBS_SAVE_CARD = yes (2026-11-13: test card saved, ACCEPT 100; CYBS_SAVE_CARD = yes)
- [x] Email provider (SMTP): Resend, sending as Servly AG <noreply@servlyag.com>; password reset tested end to end (2026-11-02)
- [ ] Before launch, Supabase > Authentication: change **Site URL** to `https://servlyag.com` (now `http://localhost:8081`) and raise the **email rate limit** (Rate Limits)
- [ ] Supabase paid plan BEFORE 7 January (free projects pause after about a week with no activity, and the free plan allows only about 200 people connected live at once: the most likely cause of a launch-day slowdown)
- [x] Lawyer review of Privacy Policy, Terms, Refund Policy (2026-12-01: lawyer-approved, DRAFT banner removed, commit 25368ae; accounts 18+ only, payment records kept 7 years).
  Asked the lawyer about the consultation fee (2026-11-06): **$409** (EC or US dollars: please confirm)
- [x] Check Apple and Google rules on charging merchants outside their billing (2026-11-09 in docs/STORE-BILLING.md; re-checked 2026-12-09 in docs/IN-APP-PURCHASE-PLAN.md)
- [x] Support email (servlyag5@gmail.com) is on the Contact page and in the footer of the website and the Coming soon page
- [x] **Coming soon page for servlyag.com: ONLINE** (2026-12-05; checked loading 2026-12-07). Before launch (7 Jan 2027): move servlyag.com to the app site and send the launch notice to the sign-up list, then delete the list.
- [ ] Point servlyag.com at the Netlify site and make it public. Owner's decision 2026-11-06: NOT yet;
  only when going back to the bank (ACB needs it live for its review)
- [x] Launch date: **7 January 2027** (owner's decision 2026-11-12)

---

## Launch-day watch (set up in mid-December; agreed 2026-11-16)
- [x] **Crash reporting** (Sentry: installed 2026-11-17, key set 2026-11-18, in the 2026-11-27 builds; test alert email received): records every app crash/error with the screen, phone and code line so Claude can fix it. Needs an install (ask the owner first) and one new app build, so do it BEFORE the store builds.
- [ ] **Launch-day check every 30 minutes** (Claude scheduled task): website loads and how fast, search answers and how fast, listings and business pages open, payment functions respond, database health (read-only: slow queries, busy connections). Tells the owner at once what is wrong and where. Runs only while the laptop is on with the Claude app open.
- [ ] **Practice run** of the check before launch, to fix the checks themselves.
- [ ] **Free website monitor** (e.g. UptimeRobot): checks servlyag.com every 5 minutes and texts/emails the owner if it is down, even with the laptop off.
- [ ] **Launch day:** checks running, owner watches Admin (support tickets, reports), Claude fixes what comes up; most fixes reach phones in minutes as over-the-air updates (native problems need a store build).

## Stage 3: Get ready for the stores

- [x] Expo project linked (EAS project id) (2026-10-28)
- [x] Supabase keys added to EAS: preview and production (production confirmed 2026-11-16), plus the payment page address for both. Launch builds are tracked in **docs/LAUNCH-KIT.md** (owner: everything ready ahead of time)
- [x] Android test build installed and checked on a real phone (2026-11-11, push works)
- [x] Push notifications tested on the real build: Android test push received (2026-11-11; Firebase + FCM V1 set up). iPhone needs the Apple Developer account
- [x] **D-U-N-S number: 815154458** (D&B case 11376881, created 9 Dec 2026; listed as "Servly Ag", Old Road Village, Saint Mary; no phone on the record yet: add (268) 773-7859 through D&B so Apple's checks match)
- 2026-12-11: Apple refused the Organization enrolment ("could not be verified as a legal entity"): Servly AG is a registered BUSINESS NAME (certificate B6963/2026, owner Jensen Anthony), not a company, so Apple needs an Individual enrolment. The App Store will show the seller as Jensen Anthony until Servly becomes a company (Ltd) and the account is converted.
- 2026-12-11: Google Play: Organization account Servly AG created and paid (ID 4770284412740012273); trader status declared; website servlyag.com verified (Search Console TXT record in GoDaddy: keep it); identity documents under review; phone verification unlocks after. Contact email support@servlyag.com (ImprovMX forwarding to servlyag5@gmail.com: 2 MX + SPF records in GoDaddy). Apple: enrolled as Individual (Jensen Anthony), paid, in review.
- [ ] Apple Developer account (US$99/year, enrol as an Organization with the D-U-N-S number) and Google Play account (US$25 once, Organization account): owner, from about 11 Dec (Apple's lookup can take a few business days to see a new number). **Owner's decision 2026-12-09: apply as an Organization for both on Friday 11 Dec. Cut-off 18 Dec: if Apple has not approved by then, enrol as an Individual (Jensen Anthony) that day and convert to Organization later.**
- [x] Trial Android store build OK (2026-11-27, not uploaded) and Expo packages updated
- [ ] Store listings: description, links and privacy form answers DRAFTED 2026-11-27 in docs/STORE-LISTING.md; screenshots: 6 for Apple and 6 for Google made 2026-12-10 in docs/store-screenshots/ (owner to review); iPad: phones only (2026-11-28). Privacy forms (Apple privacy label, Google Data safety): include **Search history: collected, not linked to the user** (search insights, v39), plus the account, messages, payments, call taps and notification data in the Privacy Policy
- [ ] Netlify site switched from Private to Public (just before store submission)
- [ ] Submit Android build · [ ] Submit iPhone build

---

## Stage 4: Launch week

- [ ] Sign up Founding Merchants and start their free trials (Admin > Merchants > Free trial ends on: 8 March 2027 is filled in). Before launch: they message you, sign up on the private website, you start the trial, they create their listing
- [ ] Switch on LAUNCH50 on launch day (Admin > Promos); LAUNCH50B when it runs out
- [ ] Social media launch posts
- [ ] Remove or hide the demo businesses, and reset the owner test account (yonnie J photo media events: Business until 24 Nov 2027 from 2026-10-24 "Owner testing", then Growth; test payments)

---

## Stage 5: Running the business (after launch)

Every day the brief checks: new merchants, plans paid and money in, trials ending, plans ending,
open support tickets, open reports, promo places left.

- [ ] Jobs board (after launch, in a normal app update; plan in CLAUDE.md)
- [ ] One Home row per category (on hold)

---

## Notes and decisions log

Short dated notes the brief should know about (decisions, things you are waiting on, who you spoke to).

- 2026-10-27: Bundle id `com.servlyag.app` decided. Never change after the first store upload.
- 2026-11-02: Daily brief assistant set up; runs every morning at 7:45 (while the Claude app is open). Backed up to GitHub.
- 2026-11-02: Database confirmed up to date (v25). Payment provider: owner will go to ACB, after
  registering the business at the Intellectual Property office and Inland Revenue (aiming for this week).
  Launch date: 15 December 2026 or 7 January 2027.
- 2026-11-02: Email set up with Resend (domain servlyag.com verified, DNS at GoDaddy). Supabase custom SMTP on.
  Redirect URLs: localhost 8081/8082/8083 + 127.0.0.1:8081, servlyag://reset-password, exp://**; add the
  three website ones (servlyag.com, www, Netlify) if not done. Password reset tested and works.
- 2026-11-06: Business registered. Visited ACB: payments via ACB + CyberSource; 75 USD/month + 4% per
  payment, taken at month end. ACB sent a website checklist and developer links (docs/ACB-REQUIREMENTS.md).
  The bank needs servlyag.com live and public for its review (earlier plan: Private until store submission).
- 2026-11-06 (later): The bank is **ACB (Antigua Commercial Bank)**, not ECAB (ECAB doesn't offer this
  service; earlier notes corrected). Inland Revenue: not registered yet. Lawyer: asked about the
  consultation fee. Address: Old Road Village, St. Mary's Parish, Antigua. Support email:
  servlyag5@gmail.com. Support phone: waiting for a separate business number. servlyag.com stays private
  until the owner goes back to the bank. Owner running v30 today.
- 2026-11-06 (later): Address corrected to **Old Road Village**, St. Mary's Parish. Lawyer consultation
  fee: $409. v30 run and checked. New printouts for the lawyer and ACB made (docs/print).
- 2026-11-06: Search decision: Business plan first, and everyone in a plan takes turns at the front,
  rotating every 30 minutes; drop-down = 2 spots top plan + 1 spot shared by the other plans. Built as
  v31 (supabase/upgrade-v31-fair-turns.sql), tested on a practice database. Owner to run it in Supabase.
- 2026-11-07: Daily check shows v31 (fair turns) installed. Never re-run v30 or older search files after it.
- 2026-11-07: CyberSource support: test account still in initial setup; they are doing ownership validation
  and will tell the owner the next steps. Waiting on CyberSource support (since 2026-11-07).
- 2026-11-07: With the CyberSource rep: test profile "Servly Test" set up, keys generated, return/notification
  addresses entered, asked for both payment and recurring billing notifications. Waiting on the rep.
- 2026-11-07: CyberSource confirmed the test profile is active, Secure Acceptance works, and Token Management,
  Recurring Billing and XCD are available in the sandbox. Next: webhook signature key now; the webhook
  subscription once the notification function is reachable.
- 2026-11-10: CyberSource support case **002799226** (reply to the case follow-up). Endpoint confirmed online; owner
  replying to ask for: webhook subscriptions + delivery test, XCD outlet/terminal IDs (reason 150), saving cards. Waiting on CyberSource.
- 2026-11-10: First full test card payment worked (Growth + bookings, 125.00 XCD, paid). Fixes: XCD outlet/terminal IDs (rep),
  Transaction Response Page = Hosted By You -> payment-return, Merchant POST -> payment-webhook (after CyberSource domain
  validation). Still waiting on case 002799226: saving cards (session timeout) and webhook subscriptions + delivery test.
- 2026-11-10: Saving cards fails with reason 102 "This account is not enabled for tokenization" (asked CyberSource on case 002799226).
  Automatic monthly charges BUILT (database v33, not yet run or tested; owner's rules: charge on the end date, retry 3 days with
  listings visible, merchants switch auto-pay off on Account). Waiting on tokenization; steps in docs/CYBERSOURCE-SETUP.md.
- 2026-11-11: New Android test build installed; push notifications work. Microphone and camera permissions removed.
  Promotional notifications (Christmas offers opening a search) left for AFTER launch, in a normal update.
- 2026-11-11: Daily check shows v33 (automatic monthly payments) installed. Ticked the Supabase secrets and test-payment
  items (the 2026-11-10 test payment proves them). Still waiting on CyberSource case 002799226 for saving cards.
- 2026-11-12: Tokenization still refused (reason 102) on two new tries at 02:07 UTC; owner replying on case 002799226 with the new references. CYBS_SAVE_CARD back to no.
- 2026-11-12: Built: deleting a listing (v35), two notification sounds + pop-up (v34, sounds need a new build), and public Pricing and Contact pages plus Delivery, Exchanges and card-security wording for ACB's website review (needs a new dist upload). Still for ACB: business phone number, official Visa/Mastercard logos (ask ACB), confirm Mastercard is accepted.
- 2026-11-12: Tested on the new build: pop-up notifications, deleting a listing, password reset from the email link (fixed: the app now catches the link; Supabase Redirect URLs include servlyag://**). Over-the-air updates work (expo-updates, preview channel). v36 run: reviews stay when their writer deletes their account shown as "Customer" (owner's choice).
- 2026-11-12: Both notification sounds confirmed on the phone (Sound 1 messages, Sound 2 updates). Over-the-air update delivered "Customer" on reviews. New website build (Pricing, Contact, ACB wording) uploaded to Netlify; servlyag.com itself still to be pointed at it and made public.
- 2026-11-13: Tokenization WORKS (CyberSource enabled Payment Tokenization on the Servly Test profile): test sale,create_payment_token ACCEPT 100, ref c1b6bcd6-dd9c-42b0-85ed-670de6631c0c, card saved; CYBS_SAVE_CARD stays yes. Reply sent to case 002799226; next from them: saved-token recurring billing + webhook tests. Renewal test set up: Jojo (yonniejphotography@gmail.com, Starter) plan end moved to 14 Nov 16:00 UTC, so the 6 AM run on 14 Nov should charge 50 XCD (check renewal_charges; reminder task at 6:15). Built (not live yet): after paying, merchants land on Account (payment-result page); needs `npx supabase functions deploy payment-return`, a new dist upload, an app update, and APP_URL = https://startling-crumble-f0ead8.netlify.app (servlyag.com at launch).
- 2026-11-16: AUTOMATIC MONTHLY PAYMENTS WORK (sandbox): Jojo charged 75 XCD by payment-renewals, AUTHORIZED, plan moved to 17 Dec. First try failed INVALID_DATA (Servly sent a CyberSource request id as the network transaction id); fixed and deployed. CyberSource (case 002799226) said to go ahead with recurring billing and webhook tests ourselves; webhook subscription still to set up in the test Business Center.
- 2026-11-16: Card-testing protection (CyberSource pre-live checklist): payment-start allows at most 5 payment attempts per account per hour (429 "Too many payment attempts"), Checkout shows the server message; deployed + app update. Pre-live checklist reviewed: live addresses switch with CYBS_ENV=live; ask CyberSource for Token Management + Payment Tokenization on the LIVE account. Not run yet: v38 (launch list, only with the Coming soon page) and v39 (search insights).
- 2026-11-18: Daily check shows v39 (search insights) and v40 (Listed as) installed; all required updates OK. The unsaved work from 16-17 Nov is now saved in git (commit 4891d1d). Crash reporting (Sentry) code is in and the key is set, but it only works after the next phone build.
- 2026-11-20: Registered with Inland Revenue (and the Intellectual Property office). Inland Revenue: Servly does NOT need to charge ABST, so the switch stays off and the Pricing page line about ABST was removed. Business phone (268) 773-7859 added to the Contact page, Coming soon page and receipts (needs a new website upload; receipts change with the next app update). ACB meeting next week.
- 2026-11-23: DECISION (revised same day): Netlify free plan has no shared password (Private = owner only), so founding businesses use a public, unlisted FOUNDERS site (Pay switched off; payments locked to admins with PAYMENTS_ADMIN_ONLY=yes; free trials only by personal code). Earlier idea: the owner shares the Netlify password with each one (with their personal invite code, if built). Check the Netlify protection is a shared password (not Netlify team login). Personal email-locked invite codes (v41): proposed, waiting for the owner's go-ahead.
- 2026-11-24: Daily check shows v41 (founding invite codes) installed; all required updates OK. Founders site built 23 Nov (founders/web) and a new app website build (dist) made the same afternoon; not confirmed whether either is uploaded to Netlify yet. Work since 18 Nov is still NOT saved in git (last commit 4891d1d).
- 2026-11-25: Work saved in git (commit 3efbe8e, 24 Nov). Founders site online at https://servly-founders.netlify.app (24 Nov). Database check: all required updates OK (v18-v41). ACB meeting outcome not yet known.
- 2026-11-27: Database check: all required updates OK (v18-v41). No commits since 24 Nov; printouts for the lawyer and ACB made 26 Nov. ACB meeting outcome still not known.
- 2026-11-28: Database check: all required updates OK (v18-v41). Two commits (ed158ac, 04170f5): Expo updates, store listing text, phones-only iPhone, iPad setting kept until final store builds. Git clean. ACB meeting outcome still not known.
- 2026-11-29: Database check: all required updates OK (v18-v41). One more commit late on 28 Nov (6f556b1): same-day booking warning, Call/WhatsApp under shared numbers in chat, Switch account for admins. Not known if sent as an over-the-air update. Git clean. ACB meeting outcome still not known.
- 2026-11-30: Database check: all required updates OK (v18-v41); v42 (Away) confirmed installed by a separate read-only query (check script has no v42 line yet). Commits 29 Nov: Away switch (v42), search rows reset to the first card, future plans for specials, ads and tickets. Unsaved change in FirstTimeGuide.tsx (guide outline follows long scrolls). ACB meeting outcome still not known.
- 2026-12-01: Database check: all required updates OK (v18-v41; v42 confirmed 30 Nov, check script still lacks a v42 line). No commits since 29 Nov. FirstTimeGuide.tsx guide fix still unsaved. Apple/Google accounts expected 1-2 Dec. ACB meeting outcome still not known.
- 2026-12-02: Commit 25368ae (1 Dec, late): lawyer-approved legal pages (ticked), fairer search files v43-v45, guide fix saved. Database check: all required updates OK (v18-v41); the check script has no lines for v42-v45, so not confirmed whether v43-v45 are run (asked the owner). Unsaved: the QR sticker "/get" choice page (new files + small changes). ACB meeting outcome still not known.
- 2026-12-03: Commit 012cc59 (2 Dec): menu "Run a business?", founding invite link, /get QR page (saved). Database check: all required updates OK (v18-v41); read-only probe shows v42 (Away) and v46 (invites where they choose a plan) installed. v43-v45 still not confirmed. Unsaved in git: v46 files, ListedAsQuestion, photo upload fix, merchant tour, Starter photo viewer (16 files). Apple/Google accounts and ACB outcome not yet known.
- 2026-12-04: Commit c3d295b (3 Dec) saved all of yesterday's unsaved work (v46 files, ListedAsQuestion, photo upload fix, merchant tour, Starter photo viewer); git clean. Database check: all required updates OK (v18-v41). Apple/Google accounts, ACB outcome and v43-v45 still not confirmed.
- 2026-12-05: No commits since 3 Dec. Database check: all required updates OK (v18-v41). Apple/Google accounts (3 days past expected), ACB outcome and v43-v45 still not confirmed.
- 2026-12-07: servlyag.com online (Coming soon page, 5 Dec) and loading. Commits 5-6 Dec: security v47, plans for Specials, Jobs, Tickets and Servly Stay; all pushed. Database check OK (v18-v41); read-only probe found the v38 and v47 tables. Not confirmed: payment functions deployed after v47, v43-v45, Apple/Google accounts, ACB outcome.
- 2026-12-08: No commits since 6 Dec. servlyag.com and the founders site both load. Database check OK (v18-v41). Still not confirmed: Apple/Google accounts, ACB outcome, store billing decision, v43-v45, payment functions deployed after v47.
- 2026-12-10: Database check OK (v18-v41) on retry; both websites load. Store billing work from 9 Dec (Track A/B, v48, store-events) NOT yet saved in git; v48 not run. Apple/Google sign-ups tomorrow 11 Dec. Still not confirmed: ACB outcome, v43-v45, payment functions deployed after v47.
- 2026-12-11: Database check OK (v18-v41); both websites load. Store screenshots made 10 Dec (6 Apple + 6 Google). Still no commits since 6 Dec (store billing work unsaved). Apple/Google Organization sign-ups today. Top line launch date corrected to 7 January 2027 (decided 12 Nov).
- 2026-12-09: No commits since 6 Dec. Database check OK (v18-v41). D-U-N-S number received; Apple/Google Organization accounts on Fri 11 Dec (cut-off 18 Dec). Still not confirmed: ACB outcome, store billing decision, v43-v45, payment functions deployed after v47.
