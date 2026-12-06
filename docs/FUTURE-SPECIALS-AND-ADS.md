# Specials and advertising: future plan (AFTER LAUNCH, NOT BUILT)

Agreed with the owner on 2026-11-29. Nothing here is built.
Owner 2026-12-05: Specials go live about a week after the founding free trials end (trials end 8 March 2027, so about
15 March 2027). When the owner says "build special", build it straight away from this plan (database change and app
update included, already approved by that instruction); keep it out of any store review build until the owner switches it on. Building it needs database changes: ask the owner first.
Order after launch (owner 2026-11-29): Jobs board, then Specials, then Tickets and event adverts built together (once Servly has
visitor numbers to show). The owner researches the numbers after launch, then talks to ACB, then tickets are built.

## The two products (kept apart on purpose)

Specials are cheap and easy for every merchant. Advertising spots are where the bigger money is, sold to big companies.
They must never look alike, or a big company would pay for a special instead of an advert.

| | Special | Advertising spot |
|---|---|---|
| For | Merchants with a Servly listing | Big companies, brands, events (they don't need a listing) |
| Must be | A real deal on THAT listing's own service, with an end date | A brand, product, event or campaign (within the rules) |
| Shows | Listing page chip, "Special" tag on the Home card, and (higher level) a normal-size card in the Specials row | Big, exclusive spots: wide banner on Home under the hero, top of search for chosen words; later the opening screen or a notification to people who opted in |
| Size | Same as a normal listing card | Full width, much bigger |
| Links | Only "Ask about this offer" (a note to the merchant) | Event ads: "Get tickets", bought inside Servly. Other ads: their website or WhatsApp |
| How many | Many; they take turns in the Specials row, one per business | 1-2 per spot per week |
| Bought | In the app / website by the merchant (Checkout) | Sold by the owner directly, with a contract and invoice (no app button) |
| Price | EC$10 / month, or EC$25 / month with the Specials row | About EC$200-300 / week |

A special can never get a banner, an outside link or a top-of-search spot. An advertising spot can never be bought
with a self-serve button. That is what stops a big company paying EC$10 to advertise.

## Specials

**Prices (owner 2026-11-29: low so it feels easy to say yes):**
- **EC$10 / month:** the special chip on the listing page + a small gold "Special" tag on the listing's Home card.
- **EC$25 / month:** the same, plus a card in the **Specials row** on Home (e.g. "This week's specials").
- **Business plan:** 1 free special a month (owner's choice C, 2026-11-29).

**Customers:**
- Listing page, beside the rating/price (the empty space next to the stars): a gold chip with a tag icon and the
  merchant's own title ("Christmas special", "Carnival nails special") and "Ends 24 Dec".
- It glows softly 3 times when the page opens, then stays still (like the Home sun). Not non-stop: motion starting
  grabs the eye (Abrams & Christ, 2003), but constant animation is ignored and feels annoying (Burke et al., 2005).
  Reduce-motion phones show it still.
- Tap: the offer full screen (offer image, short description, end date) and a button **"Ask about this offer"**, which
  starts a note already saying "Hi, I'm interested in your Christmas special."
- The end date always shows: offers with a deadline get used more as the deadline nears (Inman & McAlister, 1994).
- Nothing says the merchant paid for it.

**Merchants:**
- Edit listing: **"Add a special offer · EC$10 / month"** -> title (about 30 characters), offer image (framed like other
  photos), short description, end date, and a choice to also appear in the Specials row (EC$25) -> Checkout -> Pay -> live.
- Ends by itself on the end date or when the paid month runs out; renew or swap in a new special.
- Where merchants find it (owner 2026-12-05): Account, on each listing card, a small **"Add a special"** button (Business
  plan: "Add your free special", no Checkout). Once a special exists, the button becomes its status line ("Special on
  until 12 Dec" / "Special off · switch back on"), and that is where they switch it off or back on. Edit listing keeps
  the same entry. The merchant welcome tour gets one extra step pointing at it. Nothing new in the ☰ menu.
- Only merchants with an active plan, only on live listings (not paused, deleted or away).
- Approved demo of the flow (not the app): `docs/design/specials-demo.html` (2026-12-05). Build what it shows.

**Days on, days off, and the lock (owner 2026-12-05):**
- The payment buys one special for one month (from the day paid). When publishing, the merchant picks how many days it
  runs (e.g. 7). After those days it switches off by itself.
- While the paid month lasts, the merchant can switch the SAME special off early or back on (choosing more days, never
  past the end of the paid month). Unused days never roll over: everything stops at the end of the paid month.
- Once published, a special is LOCKED: photo, title and description can never be changed by the merchant (otherwise
  one EC$10 payment could carry a new special every week). A new special = a new payment.
- Spelling mistakes: the merchant messages Servly (Contact support) and the owner fixes it in Admin.
- The free Business-plan special follows exactly the same rules.

**Rules:**
- One special per listing at a time; per LISTING, not per business.
- Must be a deal on a service that listing offers; own image only; Report button and Admin hide work on specials.
- Specials row: normal card size, one per business, takes turns fairly (like search turns). Owner 2026-12-05: which
  specials come FIRST in the row changes every half hour; when more than 10 specials run, every 15 minutes, so
  everyone still gets time at the front. Like the adverts, it never moves while someone is looking.

## Advertising spots
- For big companies (phone companies, banks, drinks brands, event promoters), with or without a listing.
- Spots (first ideas): wide Home banner under the hero; top of search for chosen words; later the opening screen and
  opted-in notifications (Apple 4.5.4: marketing pushes only with opt-in).
- About EC$200-300 a week, 1-2 advertisers per spot per week, sold by the owner with a contract and invoice. Selling
  directly also avoids app-store billing.
- Sales pitch: visitor numbers and Admin > Searches (what people look for, where).

## Event adverts sell tickets inside Servly (owner 2026-11-29)
- A fête or event advert on Home has a **"Get tickets"** button. Everything happens in Servly: event page (flyer,
  date, venue, lineup, ticket types such as Early bird / General / VIP, how many left), card payment on the Servly
  payment page, the ticket in **My tickets** with a QR code that keeps changing (screenshots don't work), a **Scan**
  mode for the promoter's staff at the gate (each ticket works once), live sales for the promoter, and payout after
  the event minus a small per-ticket fee. Servly earns from the advert AND from every ticket.
- Event tickets are a real-world service, so Apple/Google allow Servly's own card payments for them.
- Before building (AFTER launch, after the owner has researched the numbers): ask ACB whether Servly may collect money
  for promoters and pay them out, how refunds/chargebacks work if an event is cancelled, and what ticket fee leaves a
  profit after their 4%.

## Tickets are their own system; the advert is only a doorway (owner 2026-11-29)
- Tickets (event pages, payment, My tickets, Scan, payouts) are separate from adverts. A paid Home banner is just one way
  to reach an event page; others: search ("fete", "boat ride"), an Events list, the host's business profile, and a link
  the host shares on WhatsApp/Instagram.
- **"Host an event"** (☰ menu, anyone with an account), for small parties too, with no advert needed:
  1. Flyer, name, date and time, venue.
  2. Ticket types, prices and how many (e.g. General EC$50, 100 tickets).
  3. Publish: a link to share, plus a place in search and the Events list.
  4. On the night: Scan mode on the host's phone or a helper's.
  5. Live sales; paid after the event.
- Servly earns: small hosts = a small fee per ticket only; big promoters = the ticket fee PLUS the paid Home banner.
- Why: fêtes, boat rides, brunches, church concerts and school fundraisers happen every weekend; many small hosts still
  use paper tickets or bank transfers. It brings new people into Servly, who then find DJs, caterers and photographers.
- Trust rules to plan: payouts only after the event; a limit on new hosts at first; an ID check before a first payout;
  cancelled events refunded automatically from the held money. Same ACB questions (after launch), more important here
  because of many payouts.

## Home with specials, events and adverts together (APPROVED by the owner 2026-12-05, demo `docs/design/tickets-demo.html`)
When the owner says **"build tickets"**, build Servly Tickets + adverts straight away from this file and that demo
(database change approved by that instruction; still ask about the open points: ticket fee amount and who pays it,
advert price, and the ACB questions above). Order after launch: Specials (~15 Mar 2027), then Jobs, then Tickets.
Recommended order on Home (phones), shown side by side with a "too busy" version in the demo:
1. Hero + search, unchanged and always first (people open Servly to look for something): search box, Parish, Village,
   Search services, "Clear search and show everything", the gold sun top-right with its glow (SunGlow), flag ribbon.
   Nothing about the current hero changes. Then "Run a business?", made SLIMMER when adverts are built (owner
   2026-12-05): one line, "Run a business?" with "List your services on Servly" beside it to the right, less height.
   WHILE SEARCHING (2+ letters, or a Parish/Village chosen) the Sponsored advert and Home rows step aside and only results
   show; events matching the words (fete, boat ride...) appear as a normal-size "Events" row above the results. Clearing
   the search brings Home (and the advert) back.
   OWNER'S RULES (2026-12-05): Servly is a listings app/website first (search always on top; the advert steps aside
   while searching). The paid advert sits directly UNDER "Run a business?", above Popular picks, because advertisers
   pay a lot and it must be seen; this is also the spot where an event advert sells tickets ("Get tickets").
2. ONE advert card: still (no auto-rotating slideshow), marked "Sponsored", flyer + name + date/venue + "Get tickets"
   (or a company's picture + "Learn more"). Sold as "near the top of Home, just under the search".
   More than one advert in a week (owner 2026-12-05): people can SWIPE right to see the next one (dots under it show
   how many; tapping a dot goes there), and which advert shows FIRST changes every half hour, like search turns, so
   every advertiser gets equal time at the front. It never slides by itself while someone is looking (self-moving
   slideshows are rarely tapped past the first picture; the half-hour turn is what makes the first place fair).
3. Popular picks. 4. This week's specials (only when there are any; normal card size). 5. More local services.
6. "Events near you · See all" low on the page: small hosts' events live here, in search and in the Events list, never on top.
No extra ad strips. Nothing moves except the specials chip glow (3 times) already planned.
NO EMPTY GAPS (owner 2026-12-05): a section that has nothing this week is simply not there. No adverts = no advert
space and no dots (Run a business? goes straight to Popular picks); one advert = one card, no dots; no specials = no
"This week's specials" heading or space. The page closes up to the normal spacing and fills in again when there is one.

Why (sources kept here; the owner prefers plain reasons in chat):
- People on a task skip things that look like adverts, especially at the top: "banner blindness" (Benway & Lane, 1998;
  later studies found mixed results, so it is a tendency, not a rule).
- Auto-rotating home carousels are hardly ever clicked, and nearly all clicks go to the first slide (Runyon, University of
  Notre Dame homepage data, 2013; similar results elsewhere).
- More visual clutter makes it slower to find things on a screen (Rosenholtz, Li & Nakano, 2007, Journal of Vision), and
  ad clutter makes each advert less effective and more annoying (Ha & McCann, 2008, International Journal of Advertising).
- More options at once make choosing harder (Iyengar & Lepper, 2000).
- People rarely recognise ads that aren't clearly labelled; a clear label helps recognition (Wojdynski & Evans, 2016,
  Journal of Advertising). So paid adverts say "Sponsored"; specials stay unlabelled (they are a merchant's own offer on
  its own listing, the same size as any card).

## Tickets flow shown in the demo (APPROVED 2026-12-05)
- Event page: flyer, host, date/time, venue, lineup; ticket types with price, "Only N left" when 10 or fewer, "Sold out";
  + / - per type (max 10 each); "Refunded automatically if the event is cancelled."
- Checkout: tickets + Servly fee per ticket (amount NOT decided: the demo uses EC$2.50 as a placeholder) -> Pay by card
  (bank's secure page) -> My tickets (also ☰ -> My tickets): one ticket at a time with a code that changes every few seconds.
- At the gate: Scan tickets -> green "Let them in" / red "Do not let in" (already used at <time>, or an old code from a
  screenshot); counts let in, tickets sold, sales so far; host paid after the event minus the fee.
- Host an event (☰): 3 steps (the event; tickets and how many; publish + Share on WhatsApp). Found via search, the Events
  list, the business page and the shared link; top of Home only as a paid advert arranged with Servly.
- Host step 2: each ticket type has its own name (typed, or quick picks General / Early bird / VIP / Kids / Table for 6),
  price and how many; "+ Add another ticket type" adds an empty one; Remove; can't continue with anything missing.
- **My events** (☰ → My events, and "Go to My events" after publishing): a list of the host's events (sold of total);
  each opens a page with "See it as customers do" (the real event page with a gold "Preview" bar, buy buttons off),
  Scan tickets, Share link, sales per ticket type with bars and "Sold out", sales so far, the payout date, and the
  **Home advert** section: the exact Sponsored card and its dates when one is booked (changes via Servly), or "Ask Servly
  about a Home advert". "Cancel this event" asks first; buyers are refunded automatically.

## How big adverts are sold and put up (APPROVED 2026-12-05, in the same demo)
- Never a self-serve button. Advertisers reach the owner (owner reaches out with visitor numbers and Admin > Searches; or
  they use the public **servlyag.com/advertise** page (footer + ☰), WhatsApp 773-7859; or a promoter taps "Ask Servly
  about a Home advert" in My events).
- Promoters set up their own event with Host an event (flyer, ticket types); companies need no account or listing,
  they just send a picture and the link a tap should open.
- **Admin > Adverts** (owner only): week-by-week list (up to 2 per week; each Home visit shows one), "+ Add an advert":
  an event on Servly (pick it; tap opens its ticket page) or a company (name, uploaded picture, link), the week (full
  weeks can't be picked), how they pay (invoice / bank transfer, or a one-time card payment link), price, a live preview
  of the Sponsored card; status Invoice sent / Link sent / Paid with "Mark as paid". It shows only once Paid, goes up on
  its Monday and comes down by itself after Sunday.
- Advertise page: Home advert (from EC$ X a week: price NOT set, the demo uses 250) and Events and fêtes (tickets + optional
  Home advert), "what you get to see" (views and taps after the week; no numbers until Servly is open), advert rules in
  the Terms, Message us on WhatsApp.
- Still open: the advert price per week. For tickets: who pays the ticket fee (buyer on top, or taken from the host's price), and the fee amount (after ACB).

## Still to decide / check later
- App-store billing for specials (a digital extra sold to merchants): follow the plan-payment decision.
- ABST, if Servly ever has to charge it.
- Ad content rules (what is not allowed) for the Terms.
