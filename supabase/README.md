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
