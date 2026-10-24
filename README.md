# Techno Aabid Store — Bot + Supabase Admin Website

This is an updated copy of the uploaded project. The original archive was not overwritten.

## Included
- Existing Telegram bot project (`api/bot.js`) and existing SQL kept as the base.
- `/admin` database dashboard (`admin/index.html`, also copied to `admin.html` for Vercel).
- Additive SQL for an allowlisted Supabase Auth admin, RLS policies, broadcast log, and persistent session table.
- Engine catalogue corrected to Snake: Carrom + 8 Ball Pool; KOS: Carrom + 8 Ball Pool; AimAI: Carrom + 8 Ball Pool; Shinigami: Carrom only.
- Additional runtime diagnostics in the bot logs.

## Important limitation before production
The uploaded `api/bot.js` does **not** contain the documented FamGateway create-order + 5-second polling implementation. Its current Add Balance route is the manual screenshot-review flow. The dashboard can toggle FamGateway settings, but this alone does not implement gateway payments or polling. Do not enable FamGateway deposits until a server-side gateway integration/worker is implemented and tested.

The bot also uses an in-memory `Map` for chat UI state. That is not durable across Vercel serverless invocations; a persistent-session refactor is still needed before relying on multi-step menus in production. The added `store_sessions` table is groundwork only.

## 1. Configure the Telegram bot
In Vercel Project Settings → Environment Variables configure:
- `BOT_TOKEN`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_ID` (your Telegram numeric user ID)

Optional:
- `NOTIFY_ID`

Never put the Supabase service-role key in frontend code or in a public repository. If any key/token was previously exposed, rotate it.

## 2. Apply the database SQL carefully
1. Back up your existing Supabase database first.
2. Open Supabase → SQL Editor.
3. Review `supabase_setup.sql` against your existing schema, then apply it.
4. Do not drop/replace existing tables. The SQL is intended to be additive, but legacy schema differences may require adjustment.

## 3. Enable website admin login
1. In Supabase → Authentication, create an admin user with email/password.
2. Copy that user's Auth UID.
3. In SQL Editor, run (replace the UUID):
   `insert into public.store_admins(user_id) values ('YOUR-AUTH-USER-UUID');`
4. Deploy the project to Vercel.
5. Open `https://YOUR-DEPLOYMENT.vercel.app/admin`.
6. Enter your Supabase Project URL, anon/publishable key, and admin email/password.

Only Auth users allowlisted in `public.store_admins` pass `is_store_admin()`. The service-role key is never needed in the website.

## 4. Website dashboard features
- Dashboard counts and recent orders
- Product catalogue: seed missing variants, edit customer prices, enable/disable products
- Bulk key import with duplicate filtering
- View stock, orders, users/resellers
- Change user/reseller role
- Review manual screenshot top-ups (approve through the SQL RPC)
- Toggle FamGateway/manual QR settings and edit manual payment instructions
- Broadcast log view if the optional table exists

The website does not expose a bot token and does not send Telegram broadcasts itself. Broadcast sending remains a bot-side responsibility.

## 5. Verify deployment
- Run `npm install`
- Run `npm run check`
- Deploy to Vercel.
- Open `/admin` and sign in.
- Test product/stock changes with a test account before using real customer funds.

## Payment safety
Manual screenshot submissions must be verified against the actual UPI/bank transaction before approval. Never credit funds based only on an image. Test payment success, pending, expired, duplicate status checks, and API failures in a sandbox/test account before enabling live payments.
