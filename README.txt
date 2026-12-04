GODZILLA SCALPING VIP — ZERO-BUDGET STARTER
===========================================

WHAT THIS VERSION DOES
- Google sign-in through Supabase Auth
- User dashboard and membership expiry display
- USDT payment request submission (manual verification)
- Admin approval/rejection screen
- Approval adds 30 days to membership expiry
- Renewal requests use the same payment form
- Supabase Row Level Security protects member data

IMPORTANT LIMITATIONS
- Payment is NOT automatically detected on-chain. Admin must verify the transaction on the correct blockchain explorer before approving.
- This starter does not automatically invite members to Telegram.
- No trading results or profits are promised.
- Free-tier providers can change limits, pause inactive projects, or require upgrades.
- This is a starter implementation; test with a small amount and a test account before accepting real payments.

STEP 1 — CREATE SUPABASE PROJECT
1. Open https://supabase.com/dashboard
2. Create a new project (or use a separate new project for this site).
3. Save the database password privately. Never send it in chat.
4. Open Project Settings > API (or Connect/API keys).
5. Copy the Project URL and the publishable/anon public key.
6. Open SQL Editor, create a new query, paste all of supabase.sql and click Run.

STEP 2 — ENABLE GOOGLE LOGIN
1. Supabase Dashboard > Authentication > Sign In / Providers > Google.
2. Enable Google provider.
3. Follow Supabase's current Google provider guide to create a Google OAuth client in Google Cloud.
4. Add the Google Client ID and Client Secret to Supabase's Google provider settings.
5. In Authentication > URL Configuration, set Site URL to your deployed website URL.
6. Add your deployed website URL to Redirect URLs. During local testing, add http://localhost:5500 too if needed.
7. Do not paste OAuth client secret into config.js or GitHub.

STEP 3 — CONFIGURE THE WEBSITE
1. Open config.js.
2. Replace SUPABASE_URL and SUPABASE_ANON_KEY with the public values from your Supabase project.
3. Replace WALLET_ADDRESS with your own USDT receiving address.
4. Confirm NETWORK_LABEL matches the exact network of that wallet (default is BEP20 / BNB Smart Chain).
5. Set MONTHLY_PRICE_USDT to your actual monthly price.
6. Never put a service_role key, database password, private key, or seed phrase in website files.

STEP 4 — MAKE YOURSELF ADMIN
1. Deploy or preview the site and sign in once with your own Google account.
2. In Supabase > SQL Editor, run:
   update public.profiles
   set is_admin = true
   where email = 'YOUR_GOOGLE_EMAIL@gmail.com';
3. Refresh the website. The Admin payment approvals panel should appear.
4. Do not make any other user an admin unless you trust them.

STEP 5 — PUBLISH
Recommended: GitHub repository + Cloudflare Pages.
1. Create a GitHub repository named godzilla-scalping-vip.
2. Upload index.html, style.css, app.js, config.js and README.txt. Keep supabase.sql in the repo only if you are comfortable making the schema public; it contains no passwords.
3. Open https://dash.cloudflare.com/ and create a Workers/Pages project connected to your GitHub repository.
4. Choose the static site option / Pages Git integration. Build command: leave blank. Output directory: / (root) if asked.
5. Deploy. Copy the public URL.
6. Put that URL into Supabase Authentication > URL Configuration as Site URL and Redirect URL.
7. If you change config.js in GitHub, Cloudflare automatically redeploys.

PAYMENT SAFETY
- Confirm the transaction hash on a trusted explorer for the selected network.
- Check token is the correct USDT contract, correct receiving address, amount, confirmations, and that the transaction has not already been used.
- Never approve based only on a screenshot.
- Never ask users for seed phrases or private keys.
- The browser uses only the Supabase publishable/anon key. Database RLS policies protect access; do not disable RLS.

CURRENT PLAN
- One plan: Monthly VIP, 30 days.
- Edit price in config.js.
- To add different plans, change the database and app logic deliberately; do not just change the displayed price.
