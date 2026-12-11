# Notes for the Apple and Google app reviewers

Both stores ask for a working login and short notes so their reviewers can test the app. Paste the text below at
submission. The **password is not in this file** (this file goes to GitHub): it is in
`supabase/store-review/review-login.local.txt` on this computer only.

## 1. Create the test login (once, before submitting)
1. Open `supabase/store-review/review-account.local.sql`, copy all of it.
2. Supabase > SQL Editor > New query > paste > Run.
3. The last result shows one row: review@servlyag.com, App Review, Business, active until 2027-03-31.

The account has a Business plan as a free trial (bookings on) until 31 March 2027, so the reviewer can use both the
customer side and the business side (Offer a service, Account, Bookings). It has no listing of its own: the reviewer
can create one, which then shows to customers. **Before launch (7 Jan), check Admin > Merchants for review@servlyag.com
and turn off any listing a reviewer created.** Do not delete the account while a review or update review may still
come (Apple reviews every update).

## 2. Where to paste
- **Apple** (App Store Connect > your app > the version > App Review Information): Sign-in required = Yes,
  User name `review@servlyag.com`, Password (from the .local.txt file), Contact = Jensen Anthony,
  phone +1 268 773 7859, email support@servlyag.com. Notes = the text in section 3.
- **Google** (Play Console > App content > App access): "All or some functionality is restricted", Add instructions:
  name "Test account", user name and password as above, "Any other information" = the text in section 3.

## 3. Notes text (paste as it is)

```
Servly AG is a marketplace for local service businesses in Antigua and Barbuda (photographers, hairdressers, caterers, tutors and more). Anyone can browse listings, view business profiles and call businesses without an account.

Test account: review@servlyag.com (password in the sign-in fields). It is set up as a business, so you can try both sides:
- Customer side: search on Home, open a listing, and use "Send a note" to message the business. Replies arrive in Messages (menu, top right).
- Business side: open the menu and choose "Run a business?" to create a listing (name, description, price, photos). After publishing, the app switches to Merchant view: Account shows the plan and listings, and the menu has Messages and Bookings.
- Account deletion: menu > Account > "Delete my account" (bottom of the page).

The app does not sell anything. Businesses arrange their listing plan with Servly directly; the app shows no prices, payment buttons or links to buy. Customers never pay through Servly.

Servly opens to the public on 7 January 2027, so most listings you see now are sample businesses.
```

## 4. When Google and Apple sign-in are switched on
Add one line to the notes: "You can also sign in with Google or Sign in with Apple; the test account uses email and
password." Apple requires that "Sign in with Apple" is offered on iPhone whenever Google sign-in is (guideline 4.8),
which the app does.
