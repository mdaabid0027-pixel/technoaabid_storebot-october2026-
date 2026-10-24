# Techno Aabid Store Bot

Telegram store bot using Telegraf, Supabase and a separate FamGateway polling worker.

## Important architecture note

`api/bot.js` is a Vercel webhook handler. Vercel serverless functions are not a reliable place to keep a loop alive every 5 seconds. For that reason, FamGateway polling is implemented in `worker.js`, which must run as an always-on Node process. The worker polls persisted pending orders every 5 seconds and credits only verified successful payments via a Supabase RPC.

## Setup

1. Back up the current Supabase project before applying schema changes.
2. In Supabase SQL Editor, review and run `supabase_setup.sql`. It creates/adds the store tables, seeds the product variants at ₹0, and creates atomic RPCs. The bot deliberately blocks purchases while the price remains the ₹0 placeholder, to prevent accidental free delivery.
3. Copy `.env.example` values into your deployment environment. Never commit `.env`, the bot token, Supabase service-role key, or FamGateway API key.
4. Install dependencies with `npm install` (Node.js 20+).
5. Deploy the webhook app to Vercel and configure the Telegram webhook to `https://YOUR_DOMAIN/api/bot` using your bot token. Set `BOT_TOKEN`, `ADMIN_ID`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel environment variables.
6. Deploy `worker.js` on an always-on Node host (for example, a small VPS or another persistent worker service) using the same environment variables. Start it with `npm run worker`. Do not run the polling worker as a Vercel serverless function.
7. In the bot, use `/admin`, turn FamGateway/manual modes on or off, set the manual QR using **Set Manual QR**, and optionally configure instructions with `/setmanualinstructions Your instructions`.
8. Set product prices before enabling purchases. All catalogue variants are seeded at ₹0; a ₹0 price is treated as “not configured” and cannot be purchased until the admin sets a positive price.

## Current features in this package

- Telegram-only main admin panel restricted by `ADMIN_ID`.
- Product catalogue for Snake, KOS, AimAI and Shinigami with the confirmed game/duration matrix.
- Supabase product/stock/wallet/order records and atomic purchase RPC.
- Bulk activation-key paste, duplicate skipping, stock counts.
- Customer and reseller pricing; reseller accounts created by `/addreseller USER_ID`.
- `/addbalance USER_ID AMOUNT`, manual QR screenshot approval, `/pendingmanual`.
- FamGateway order creation and QR; persisted 5-second polling is handled by `worker.js` for up to about five minutes.
- Independent FamGateway and manual QR switches in Payment Settings.
- Customer/reseller broadcasts with text, photo, video and URL buttons, preview and confirmation.
- Daily/weekly/monthly sales/deposit reports and stock summary.

## Commands

- `/start` — user menu
- `/admin` — main admin panel
- `/addbalance USER_ID AMOUNT` — manual admin credit, main admin only
- `/addreseller USER_ID` — promote an existing user to reseller, main admin only
- `/setmanualinstructions ...` — save manual QR instructions
- `/paymentsettings` — payment mode switches
- `/reports` — reports
- `/pendingmanual` — pending manual payment requests
- `/cancel` — cancel current interactive step

## Notes

- The old Bots.Business export is retained in `commands/` for reference. `api/bot.js` is the Telegraf/Vercel bot implementation in this archive; the BB command files do not automatically run as part of the Vercel app.
- FamGateway API response fields should be checked against the current gateway documentation and a test order before real-money launch.
- Take a database backup and test in a staging Supabase project before switching the live bot.
