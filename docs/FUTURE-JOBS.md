# Jobs board: future plan (AFTER LAUNCH, NOT BUILT)

Agreed with the owner (first plan in CLAUDE.md "Not built yet" item 6; pricing changed 2026-11-29). Nothing here is built.
Owner 2026-12-05: when the owner says **"build jobs"**, build it straight away from this plan (database change and app
update included, already approved by that instruction). Keep it out of any store review build until the owner switches it on
(the owner does not want a hidden feature in the first store review). Order: Specials goes live first (~15 March 2027),
then Jobs (date not set yet).

**Approved demo (owner 2026-12-05): `docs/design/jobs-demo.html`.** Build what it shows. Open it in a browser
to see the exact screens: Home ☰ menu, Jobs list, job page + Send resume email, Create form, Checkout, Pay by card,
My job listings. (The Specials demo is `docs/design/specials-demo.html`.)

## Where people find it (approved)
- ☰ menu item **"Jobs"** with a small gold **"New"** tag and the line **"Find work or post a job"**, for customers and
  merchants alike (placed after Bookings / Messages, before Merchant view or "Run a business?").
- The Jobs list has ← Back to Home (it is an inner screen with TopBar).

## Paying (approved)
- Business plan merchant, first job of the month: button "Post my free job", no Checkout.
- Everyone else (and Business after their free one): "Continue to payment" -> Checkout ("Job listing, 1 month",
  EC$25.00) -> Pay -> the Servly payment page (ACB / CyberSource) where they type their card. The amount is set by
  Servly; nobody types it. After payment: My job listings, showing the job as live.

## Customers and everyone logged in
- ☰ menu item **"Jobs"** for anyone logged in.
- Top: **"Create your own job listing"**. Below: filters All / Full-time / Part-time / Temporary, then every open job.
- Each job shows who posted it (business name for merchants, the person's name for others), type, pay (if given),
  town/village and "Closes <date>".
- Job page: description and **"Send resume"**, which opens the applicant's own email app (mailto) to the job's
  application email, subject "Job application via Servly AG: <job>", ending "Sent from Servly AG" + a link to the job.
  No resume files are stored in Servly. **Report this job** button; the owner can hide a job in Admin.

## Posting a job
- Fields: title, type (full-time / part-time / temporary), pay (optional), town or village, description,
  application email, closing date.
- Price: **EC$25 per job per month** (one job per payment), paid through Checkout before it goes live.
- **Business plan** (`premium`) merchants with an active plan: **1 free job a month**; after that EC$25 like everyone else.
- A job hides by itself on its closing date or when its paid month ends (unless renewed for another month).
- "My job listings": shows each job as Showing / Not showing with the reason; **Switch off (position filled)** any time;
  **Renew for another month · EC$25** once the month has ended.

## Still to decide (ask the owner before building)
- Can a job be edited after it is posted? (Specials are locked so one payment can't carry many different specials.)
- Can a job that was switched off be switched back on within its paid month?
- When Jobs goes live.

## Cautions
- Needs a new `jobs` table (with RLS) and payment changes (payment-start / activate flow for a job order).
- App-store billing: jobs are paid on the Servly payment page, like plans; check the store rules again before publishing.
