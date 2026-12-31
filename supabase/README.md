# Shared projects: going live

Until `js/site-config.js` has a Supabase address and key, the Invite button runs as a
**preview**: everything stays in the one browser, any 6 numbers work as the sign-in code and
no email is sent. Open the invite link in a second tab of the same browser to play the invited person.

To turn it on for real:

1. **Supabase project** (free plan): New project, region **Canada (Central)**.
2. **Database**: SQL editor, paste `supabase/schema.sql`, Run. It makes the tables, the
   row-level security rules (people only see projects they own or joined) and the two invite functions.
3. **Sign-in by code**: Authentication > Email templates > "Magic Link": put `{{ .Token }}` in the
   body so the email carries the 6-digit code. Authentication > URL configuration: Site URL
   `https://letterstage.com`.
4. **Email sender**: Supabase's built-in sender only mails the project's own team, 2 an hour.
   Authentication > SMTP: add a sender (for example Resend's free plan, 3,000 emails a month),
   which needs its DNS records added for letterstage.com.
5. **Keys**: Project settings > API: copy the Project URL and the `anon` public key into
   `window.LETTERSTAGE_SHARE` in `js/site-config.js`. The anon key is meant to be public;
   the security rules in schema.sql are what protect the data. Never put the `service_role` key in the site.

Notes
- Photos uploaded into a shared project are stored in the database as they are in the browser
  today. The free plan has 500 MB of database; move uploads to Supabase Storage if that fills.
- A free project pauses after a week with no use and wakes when someone opens it from the dashboard.
- Two people editing the same piece at the same moment: the last save of that piece wins.
  The app shows who is on which piece, which keeps this rare.

# Paper shop sales: going live

Nothing is for sale until `window.LETTERSTAGE_SHOP` in `js/site-config.js` has a `verifyUrl` and a card has a
price and a Stripe Payment Link. Until then every card stays free to print. `?shoptest` on any copy shows the whole
journey with example prices and a pretend checkout (nothing is charged, nothing leaves the browser).

1. **Stripe account** for Letterstage (Canada), then turn on Managed Payments (Stripe's seller-of-record option; Stripe
   reviews the account first), so Stripe is the seller of record and handles GST/HST, EU and UK VAT, fraud and disputes.
2. **One Payment Link per paid card**: a product with the card's name, its price, tax code `txcd_10505001`
   (Digital finished artwork, downloaded, permanent rights), Managed Payments on. After payment: redirect to
   `https://letterstage.com/?bought={CHECKOUT_SESSION_ID}&card=<card id>` (card ids are in `js/shop.js`).
3. **Purchase check**: deploy `supabase/functions/verify-purchase` (`supabase functions deploy verify-purchase
   --no-verify-jwt`) and set its secret `STRIPE_KEY` to a restricted key that can only read Checkout Sessions.
4. **Switch on**: put the function's address in `verifyUrl` and each card's price and link in `cards`.

Notes
- A purchase is remembered in the buyer's browser. A buyer on a new device, or one who cleared Safari, writes in and
  gets the card by email; their Stripe receipt shows the purchase.
- The check returns only the card id: no buyer email, name or amount reaches the site.
