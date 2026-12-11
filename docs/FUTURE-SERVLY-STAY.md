# Servly Stay: future plan (AFTER Specials, Jobs and Tickets; NOT BUILT)

Owner 2026-12-05. A stays product (homes, apartments, guesthouse rooms, booked by the night) for Antigua and Barbuda
first, then the wider Caribbean and beyond. Demo: `docs/design/stay-demo.html`.
**The demo's LOOK IS NOT APPROVED** (owner 2026-12-06): the flow, plans, prices and payments are agreed, but the
owner felt the design looked too close to someone else's idea. Before building, ASK the owner about a fresh design
and check it against other booking apps and sites for legal reasons (with the lawyer's name/look check below).
Nothing here is built. Building it needs database changes and new apps: ask the owner first.

## The rule that makes it different
- **No commission, ever.** Hosts pay a monthly plan (like Servly merchants). Guests pay no booking fee.
  The only per-item fee anywhere in Servly stays Servly Tickets.
- Plans priced BY SIZE, not one flat rate (owner agreed 2026-12-06; exact prices still the owner's final call):

  | Plan | For | Proposed range / month | Demo shows |
  |---|---|---|---|
  | Stay Host | 1 place (room, apartment, house) | EC$150 to 200 | EC$175 |
  | Stay Plus | 2 to 3 places | EC$300 to 400 | EC$350 |
  | Stay Pro | 4 to 10 places or rooms (guesthouses) | EC$600 to 900 | EC$750 |
  | Stay Hotel | 11+ rooms, by room bands | 11-30 rooms EC$1,500; 31-80 EC$3,000; 81+ contract | EC$1,500 |

  Hotels count only the rooms they put on Servly. Pay for a year = 2 months free.
- What a "place" is: one thing a guest can book on its own. A whole house or apartment rented as one = 1 place (however
  many bedrooms). A guesthouse renting 6 rooms separately = 6 places. Two apartments = 2 places (Stay Plus).
- Why by size: a flat rate low enough for one room is nearly free for a big hotel; one fair for hotels scares off
  small hosts. Merchant plans already grow with listings.
- Why this range: a typical Antigua rental makes about US$183 a night, booked about half the nights, about US$36K a
  year (Airbtics, Jan 2026; AirROI shows lower occupancy, about 35%, in some areas). At about 15% commission that host
  loses about EC$1,200 a month; a smaller, less-booked place about EC$400-500. Stay Host keeps 75-85% of that for
  the host. Pitch: "One good night pays for the whole month" (EC$175 is about US$65, under one night's rent).
  Hotels: Antigua occupancy 69.1% in 2024 (ABHTA), Caribbean hotel average rate about US$350 (2025); even a small share
  of their bookings through Servly costs far less than 15% commission.
- Founding hosts: a free start in each new island, like Founding Businesses.
- Before launch: check room counts and hotel rates with the Tourism Authority (no official 2025 Antigua figures found).

## Must not look like other booking apps (owner: legal reasons)
Same jobs, Servly's own look and words. Never copy another company's name, logo, colours, layout, icons or terms.
- Look: a dusk harbour (navy sky, sea-blue water) with the flag's gold sun setting on the sea line; Bricolage
  Grotesque headings; flag colours (all five whenever used together); place cards with a sea-coloured edge and one
  squared corner; striped "taken" nights on the calendar.
- Search is a sentence you fill in: "I'm staying in [Antigua] for [3 nights] from [Fri 12 Feb] with [2 people]."
- Words: "Ask to book" (not "Reserve"), "Hosting", "My stays", "Save this place", "Stay Host / Plus / Pro".
  Avoid other platforms' terms (e.g. "Superhost", "Guest favourite", "Experiences").
- Every card shows the TOTAL for the chosen nights with "No booking fee"; the place page shows "Servly fee EC$0" and
  "<host> gets every dollar of this".
- Before launch: a lawyer checks the name, logo and look (and registers "Servly Stay" as a business name / trademark).

## How it works (as in the demo)
1. Guest picks island, nights, date, people -> places in that island (other islands "soon" until they open).
2. Place page: photos, facts, about, host (years on Servly, reply time), Message host (Servly chat), calendar
   (taken nights striped), price breakdown (nights x price + cleaning set by the host + Servly fee EC$0 = total),
   house rules, "Ask <host> to book these nights" (nothing paid until the host says yes), Save.
3. My stays: Asked -> Host said yes (pay the host within 24 h to hold the nights; the host's ways to be paid show
   only now) -> Paid to host (the host marks it paid in Servly); address and check-in details show after that.
4. Hosting: Requests (who, dates, people, where from, their message, "You'll get EC$... All of it"; Say yes / Say no),
   Calendar (tap to close or open nights; booked nights fixed), **Link another calendar** (iCal import/export so a
   night booked on another site closes here by itself; hosts will ask for this first), My place (showing, plan,
   how guests pay you, nights booked this month).

## How guests pay: STRAIGHT TO THE HOST (owner's decision 2026-12-06)
Servly never holds guests' money. Reasons: ACB's 4% card fee on every booking with no commission to cover it (a
EC$1,500 booking = EC$60 loss), the bank would have to approve Servly collecting for others and paying out (maybe
holding money back for chargebacks), refunds and disputes would land on Servly, and payouts need staff and records.
Big sites can do it because they take about 15% of every booking. (Booking.com's common model is the same idea: the
guest pays the hotel, the site bills the hotel separately.)
- Each host picks the ways they accept: their own card payment link, bank transfer, pay on arrival.
- The guest sees them ONLY after the host says yes inside Servly (a stranger can't hand out bank details early).
- The host marks the booking paid in Servly; then the guest sees the address and check-in details. Servly keeps the
  booking, dates and chat as the record.
- Guest safety without holding money: hosts checked before going live (ID, proof they have the place or a Tourism
  licence where needed); warnings "Only pay the host shown on this booking" and "Never send money to someone who
  messages you outside Servly"; reviews only after a real stay; report button and admin hide.
- Later, if Stay is big: ask ACB whether Servly may collect guest payments and pay hosts out; the cost would go into
  the host plans.
5. Money shown in EC$ with US$ beside it for visitors.

## Separate app and website, one account (recommended)
- Visitors from abroad search the web first, so Stay gets **a website** (stay.servlyag.com, later maybe its own
  domain) and **its own app** "Servly Stay" in the App Store and Google Play.
- Same code and same Supabase database as Servly, so **one login works in both** and messages, notifications and
  payments are shared. Built as a second app from the same project (its own app name, icon and bundle id, e.g.
  com.servlyag.stay), not a copy of the code.

## Step by step (when the owner says "build stay")
0. Before building (owner): company structure with a lawyer/accountant (see memory note and below); Tourism Authority
   rules for short stays (licences, guest taxes); insurance; how hosts are checked (ID, proof of the place).
1. Approve this plan and the demo (like Specials, Jobs, Tickets).
2. Database: places, photos, nightly prices, cleaning fee, rules, calendar (open / closed / booked nights), booking
   requests and bookings, linked calendars, host plans, reviews of stays (only after a stay), reports/admin hide.
3. Website first (stay.servlyag.com), tested with a few founding hosts in Antigua.
4. The Servly Stay phone app from the same project, push notifications for requests and payments.
5. Payments: host monthly plans only (reuse CyberSource, like merchant plans). Guests pay hosts directly.
6. Soft launch in Antigua and Barbuda; then one island at a time (island list, currency, local rules).

## Why monthly works, and the risk (sources kept here; plain reasons in chat)
- Big booking sites take a share of every booking (Airbnb moved most hosts to a single host-only fee of about 15.5%
  in late 2025, per its own help pages and host-software providers), so "keep every dollar" is a strong pitch.
- People often prefer a flat fee they can plan for, even when paying per use would cost less ("flat-rate bias",
  Lambrecht & Skiera, 2006, Journal of Marketing Research), and paying out of what you earn on each booking feels
  worse ("pain of paying", Prelec & Loewenstein, 1998, Marketing Science).
- Guests trust a total that doesn't grow at checkout, so every card shows the full price.
- Booking sites' commission: Booking.com about 15% (10-25% by contract), Expedia 15-30% (Cloudbeds, Wise guides);
  Caribbean hotels (CHTA, 2026) object to Booking.com charging commission on government taxes too.
- Risk: Servly's income doesn't grow with bookings, and a host who gets few bookings may stop paying. Vrbo's yearly
  host subscription (US$499-699 per listing) is being phased out for a 12% commission from 29 Oct 2026 (Expedia
  newsroom; Skift), so a subscription only works if the platform brings guests. Stay has to
  bring guests (a website visitors find, share links, founding hosts) and make linked calendars easy.

## How to advertise it (proposed 2026-12-06; estimates, test small first)
Two audiences: HOSTS (in Antigua: Facebook, WhatsApp, TV, radio; cheap) and GUESTS (abroad: US, UK, Canada, Caribbean
diaspora; they search Google first). Hosts first: a site with 3 places loses visitors for good.
1. Founding hosts (little or no cost): WhatsApp, TV/radio, founding invite codes, existing Servly merchants with a place
   to rent. Goal: 20-30 places live in Antigua before any guest ads.
2. Host ads, Facebook/Instagram, Antigua only: "Keep every dollar. One good night pays for the whole month."
   EC$300-600/month for 2-3 months. No Antigua CPM data found; run a small test and read Meta's real cost.
3. Free Google traffic: a website page per area ("Apartments in English Harbour", "Places to stay in St. John's").
   Google's free vacation-rental listings need an approved connectivity partner and exclude individual owners and
   shared rooms (Google Hotel Center help); Servly can apply later via Google's interest form; don't rely on it early.
4. Guest ads, Google Search: searches like "Antigua apartment rental", "villa in Antigua", shown in the US, UK, Canada
   and the Caribbean. Travel search averages about US$2 a click (LocaliQ/WordStream 2026; "Antigua villa" will cost
   more, big booking sites bid too). US$10-20 a day (about EC$800-1,600 a month). Example: US$450 at about US$2.50 =
   about 180 visitors; at 2-3% asking to book = 4-5 requests a month.
5. Guest ads, Facebook/Instagram: show ads again to website visitors (cheaper, better), plus extra 6-8 weeks before
   high season (Dec-Apr), Sailing Week and Carnival. US$5-10 a day, mostly around those dates.
6. Measure one number: cost per "Ask to book" request. Hosts pay Servly, so the test is whether hosts get enough
   requests to keep paying. After 2-4 weeks drop what brings nothing.
7. Next island: same order, hosts then guests.
Full launch budget about EC$1,500-3,000 a month; 20 Stay Host plans (EC$3,500) cover it.
Why this order: people trust a friend's recommendation over an ad (founding hosts sharing their own link); people
usually need to see something a few times before acting (ads again to past visitors); a full price with "No booking
fee" makes people more likely to book.

## Making the ads (production plan, owner's OK 2026-12-06)
- Host ads: upright phone videos of real founding hosts, 15-30 s ("I keep every dollar"); one comparison image
  ("Booking sites take about EC$840. Servly Stay: EC$175", labelled as an example: 20 nights at EC$280, about 15%);
  a WhatsApp Status picture; short TV and radio scripts. Use only what each host really said and experienced.
- Guest ads: Google Search is text (headlines such as "Places to stay in Antigua, no booking fee") plus the area pages;
  Facebook/Instagram use photos of real places with the full price for the nights.
- Who: the owner can shoot it. Idea, not decided: free professional photos of their place for founding hosts (listing
  photos and ads from one shoot). Keep the photography business and Servly separate on paper.
- When, starting 6-8 weeks before Stay opens: weeks 1-2 sign founding hosts and get written permission; weeks 3-4 shoot
  by area; week 5 edit 2-3 versions of each ad, write the Google ads, build the area pages; weeks 6-8 host ads, then
  guest ads only once 20-30 places are live. Afterwards keep the version with the cheapest "Ask to book" requests.
- Legal care: signed permission from everyone on camera and from each place's owner; never name another company or
  show its logo; only claims that can be proved. The final ads wait for the approved Stay design; places and hosts
  can be filmed earlier.

## Still to decide
- Final plan prices (proposed ranges above); deposits and cancellations (host's own policy within Servly's rules); damage and disputes.
- Company structure: one company with two brands (Servly AG, Servly Stay) is the first option to ask the lawyer
  about; a parent company with separate companies later if Stay grows. Decide BEFORE the D-U-N-S number, ACB merchant
  account and store developer accounts are final, because changing the legal owner later means redoing them.
