// Paper shop purchase check (Dec 31). The site sends the Stripe checkout session it came back with; this asks Stripe
// whether that checkout was paid and for which card, so the download opens only after a real payment.
// Secret: STRIPE_KEY, a Stripe *restricted* key that can only read Checkout Sessions (Developers > API keys >
// Create restricted key > Checkout Sessions: Read). It stays here, never in the site.
// Deploy: supabase functions deploy verify-purchase --no-verify-jwt ; supabase secrets set STRIPE_KEY=rk_live_...
const KEY = Deno.env.get('STRIPE_KEY') ?? '';
const ORIGINS = ['https://letterstage.com', 'https://www.letterstage.com'];

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') ?? '';
  const cors = {
    'access-control-allow-origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'vary': 'origin',
  };
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST' || !KEY) return json({ paid: false, final: false }, 400);

  let session = '';
  try { session = String((await req.json()).session ?? ''); } catch { /* bad body */ }
  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(session)) return json({ paid: false, final: true }, 400);

  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${session}`, { headers: { authorization: `Bearer ${KEY}` } });
  if (r.status === 404) return json({ paid: false, final: true });
  if (!r.ok) return json({ paid: false, final: false }, 502);
  const s = await r.json();
  // only the card id goes back: no email, name or amount leaves Stripe
  return json({ paid: s.payment_status === 'paid', final: s.status === 'expired', card: s.client_reference_id ?? null });
});
