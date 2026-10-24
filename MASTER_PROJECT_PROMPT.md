# TECHNO AABID STORE BOT — MASTER PROJECT PROMPT

## 1. Project Overview

Build a complete Telegram Store Bot named **Techno Aabid Store** with:
- Telegram Bot as the customer interface.
- Telegram Bot ke andar hi Main Admin Panel.
- Supabase as the permanent database.
- FamGateway automatic deposits.
- Manual QR payment fallback.
- Customer and reseller wallets.
- Product catalogue and activation-key inventory.
- Automatic key delivery after successful wallet purchase.
- Separate customer and reseller pricing.
- Order management, reports and broadcasts.

**IMPORTANT:** Initially, only planning and requirement finalization are allowed. Do not write code, create files, deploy anything or modify the existing bot until the owner explicitly says to begin coding.

## 2. Product Catalogue

All prices must initially be ₹0. The main admin must be able to edit customer and reseller prices later without changing code.

### Snake Engine
Games:
- Carrom
- 8 Ball Pool (8BP)

Durations for both games:
- 3 Days
- 10 Days
- 30 Days
- 90 Days

### KOS Engine
Games:
- Carrom
- 8 Ball Pool (8BP)

Durations for both games:
- 1 Day
- 7 Days
- 15 Days
- 30 Days

### AimAI
Games:
- Carrom
- 8 Ball Pool (8BP)

Durations for both games:
- 1 Day
- 3 Days
- 7 Days
- 15 Days
- 30 Days
- 90 Days

### Shinigami Engine
Currently available:
- Carrom only

Durations:
- 1 Day
- 3 Days
- 7 Days
- 15 Days
- 30 Days
- 90 Days

8 Ball Pool is not currently available for Shinigami. Do not display it until the owner enables it.

### Product menu
Use this navigation structure:

Engine → Game → Duration → Product details → Purchase

Each engine/game/duration combination must have its own:
- Customer price
- Reseller price
- Available stock
- Sold-key records
- Order records

All prices initially equal ₹0 and must be editable by the main admin.

## 3. Main Admin and Access Control

The Admin Panel must exist inside the Telegram bot only. No separate website Admin Panel is currently required.

Only the main admin is authorized. Identify the main admin using a configured Telegram User ID.

Requirements:
- No additional admins or sub-admins.
- All admin commands and callbacks must verify authorization server-side.
- Unauthorized users must not be able to access admin functions.
- Sensitive credentials must never be exposed in messages or logs.
- Store configuration and permissions securely.

## 4. Supabase Database

Use Supabase for persistent storage.

Plan appropriate tables for:
- Users and Telegram IDs
- Customer/reseller roles
- Wallet balances
- Wallet transactions
- Deposit orders
- Manual payment submissions
- Products and product variants
- Customer and reseller prices
- Activation keys and inventory
- Purchase orders
- Delivered-key records
- Refunds and balance adjustments
- Admin settings
- Broadcast records and results

Use proper relationships, constraints, access controls and database transactions where appropriate.

Do not rely solely on in-memory state or Bots.Business properties for financial records.

## 5. Wallet System

Both customers and resellers have separate wallet balances.

Minimum deposit: ₹1.

Wallet requirements:
- Balance must be stored persistently in Supabase.
- Every credit and debit must have an internal transaction record.
- Do not credit the same payment twice.
- Do not debit a failed purchase.
- Prevent concurrent purchases from overspending the same wallet.
- Do not allow negative wallet balances.
- Keep internal transaction records for accounting and audit.

Customers and resellers do not currently require a separate user-facing transaction-history feature.

## 6. FamGateway Automatic Deposit

Reuse the existing documented FamGateway polling approach from the owner's old Bots.Business code.

Existing flow:
1. User enters the deposit amount.
2. Validate that the amount is at least ₹1.
3. Create an order through the FamGateway API.
4. Receive the QR URL and order ID.
5. Display the QR, payable amount, order ID and payment instructions.
6. Check the order status every 5 seconds.
7. Continue for approximately 5 minutes, subject to order expiry and gateway status.
8. Credit the wallet only after a verified successful payment.
9. Save the payment and wallet transaction records.
10. Notify the user and main admin; send a channel log if configured.

Handle:
- Order creation errors
- Pending/processing payments
- Successful payments
- Expired orders
- Timeouts
- Gateway/API errors
- Delayed payment confirmations

The existing implementation checks payment status using the FamGateway checkout-status endpoint. Verify the actual API response format before implementing.

Important safeguards:
- Verify the order ID, amount and payment status.
- Prevent duplicate credit using database-level idempotency and unique transaction identifiers.
- Do not trust an unverified user-supplied payment result.
- Do not assume an API field or response structure without checking the gateway documentation.

Webhook is not required for the current plan. Use the polling flow.

## 7. Payment Mode Controls

The main admin must be able to independently control:
- FamGateway Auto System: ON/OFF
- Manual QR Payment: ON/OFF

### FamGateway ON
Show the FamGateway deposit flow. Start polling only after a FamGateway order has been created.

### FamGateway OFF and Manual QR ON
Show the manually configured QR and instructions. Do not run FamGateway polling for manual QR payments.

### Both OFF
Deposits are unavailable. Show a clear message to the user.

Record the selected payment mode for each deposit request so changing the global settings does not confuse existing orders.

## 8. Manual QR Deposit

The main admin can:
- Upload or change the manual QR image.
- Edit payment instructions.
- Enable or disable manual payments.
- View pending manual payment requests.
- Review submitted screenshots.
- Approve or reject requests.

User flow:
1. User chooses Add Balance.
2. Bot displays the configured manual QR and instructions.
3. User pays and uploads a payment screenshot.
4. Bot sends the screenshot and relevant user/request details to the main admin.
5. Admin verifies the payment independently.
6. Admin approves or rejects the request.
7. Only after approval is the wallet credited.
8. The transaction is recorded and the user is notified.

Do not credit the wallet merely because a screenshot was uploaded. Prevent duplicate approval and duplicate credit.

## 9. Quick Admin Balance Command

Support this command for the main admin only:

`/addbalance USER_ID AMOUNT`

Example:

`/addbalance 123456789 500`

Expected behavior:
- Validate the user ID and amount.
- Confirm the target user exists.
- Credit the correct wallet.
- Save an admin-adjustment transaction record.
- Notify the user of the credited amount.
- Prevent unauthorized access and accidental duplicate execution.

The command must be restricted to the configured main admin.

## 10. Activation-Key Stock Management

Stock will be managed using bulk paste/upload.

Main admin workflow:
1. Select engine.
2. Select game.
3. Select duration.
4. Paste or upload multiple activation keys.
5. Validate and import the keys.
6. Show import results and updated stock count.

Requirements:
- Detect duplicate keys.
- Reject or skip duplicate entries safely.
- Never assign one key to two orders.
- Maintain separate stock for every engine/game/duration.
- Track available, reserved, delivered and otherwise invalidated keys.
- Do not return a delivered key to available stock automatically.
- Provide stock counts and low/out-of-stock indicators to the admin.

## 11. Automatic Purchase and Key Delivery

Purchase flow:

1. Customer or reseller selects an engine.
2. Selects a game.
3. Selects a duration.
4. Bot displays the applicable price.
5. User confirms the purchase.
6. Server checks wallet balance and stock.
7. Deduct the correct amount atomically.
8. Reserve and assign one unique activation key.
9. Deliver the key to the buyer.
10. Record the completed order and update stock.

Rules:
- Insufficient balance: display “Insufficient Balance” and an Add Balance button.
- Insufficient stock: stop the purchase and display an out-of-stock message.
- Failed purchase: no unintended wallet debit.
- Duplicate requests must not create duplicate orders or key delivery.
- If key delivery fails after payment, record the failure and provide a safe retry/refund-resolution path without issuing a second key.
- Customer prices apply to customers.
- Custom reseller prices apply to approved reseller accounts.

## 12. Reseller System

Only the main admin can create reseller accounts.

Requirements:
- Link each reseller to their Telegram User ID.
- Maintain a separate reseller role and wallet.
- Allow the main admin to create and manage reseller accounts.
- Resellers use the same catalogue and stock system.
- Resellers purchase from their own wallet.
- Resellers receive automatic activation-key delivery after successful purchase.
- Record reseller purchases and sales-related data internally.
- Allow the main admin to view reseller accounts and their activity.

No automatic reseller registration and no public self-activation.

## 13. Customer and Reseller Pricing

Each product variant has two independent prices:
- Customer price
- Reseller price

The main admin can edit the prices separately for every engine, game and duration.

Initial price for every variant: ₹0.

Do not hardcode prices throughout the bot. Store prices in Supabase and retrieve the current applicable price when showing and processing a purchase.

## 14. Insufficient Balance

When a user does not have enough wallet balance:
- Show “Insufficient Balance”.
- Display the product price and, where useful, the shortfall.
- Show an Add Balance button.
- Allow the user to return and retry the purchase after adding funds.

This applies to both customers and resellers.

No purchase debit should occur when the balance check fails.

## 15. Order Management and Cancellation

The main admin needs access to order records and their statuses.

Suggested statuses:
- Pending Payment
- Payment Received
- Processing
- Completed
- Cancelled
- Payment Rejected
- Delivery Failed
- Refund Pending
- Refunded

Admin should be able to view:
- Order ID
- Customer/reseller ID
- Product, game and duration
- Amount
- Order date
- Payment status
- Key-delivery status

Cancellation rules:
- Pending orders can be cancelled when safe.
- Orders with a debit but no delivered key require a safe retry or verified refund/adjustment path.
- Successfully delivered keys cannot be normally cancelled or returned to available stock.
- Completed-order complaints should be handled as a separate resolution process.
- Refunds must be verified, recorded and protected against duplicate execution.
- Keep an audit trail of all status changes and adjustments.

## 16. Sales Reports

Provide the main admin with:
- Daily reports
- Weekly reports
- Monthly reports
- Total sales
- Successful orders
- Pending payments
- Customer deposits
- Reseller deposits
- Product-wise sales
- Stock summary

Reports must be based on persistent records in Supabase.

Clearly distinguish wallet deposits from product sales so they are not incorrectly counted as the same revenue.

## 17. Customer Broadcast and Reseller Broadcast

Provide two separate admin broadcast functions:
1. Customer Broadcast
2. Reseller Broadcast

Supported message types:
- Text messages
- Photos with captions
- Videos
- Inline buttons and links

Requirements:
- Select the correct audience.
- Preview the message before sending.
- Require confirmation before dispatch.
- Process large audiences safely.
- Handle Telegram rate limits and blocked users.
- Track successful and failed deliveries where possible.
- Do not expose private user information in broadcast messages.
- Only the main admin may initiate broadcasts.

## 18. Admin Panel Menu

Proposed Telegram Admin Panel sections:

- Dashboard
- Products and Pricing
- Stock Management
- Customer Management
- Reseller Management
- Wallet and Balance Adjustments
- FamGateway Settings
- Manual QR Settings
- Pending Manual Payments
- Order Management
- Refunds and Adjustments
- Sales Reports
- Customer Broadcast
- Reseller Broadcast
- Configuration

All financial and inventory actions must be validated server-side.

## 19. Security and Reliability

The implementation must include:
- Main-admin authorization by Telegram User ID.
- Secure secret/configuration management.
- Supabase row-level security and appropriate server-side access.
- Atomic wallet updates.
- Unique payment/order identifiers.
- Idempotent payment processing.
- Unique activation-key assignment.
- Protection against duplicate callbacks and requests.
- Input validation.
- Error handling and audit records.
- No secrets in screenshots, public code, messages or logs.
- Safe handling of timeouts and partial failures.

Never trust a Telegram button or client-provided value as proof of admin authorization or payment success.

## 20. Development Rules

Work in stages.

Stage 1: Finalize all requirements and resolve unanswered questions.

Stage 2: Design the database schema and payment/purchase state flows.

Stage 3: Confirm the hosting environment, bot framework and integration details.

Stage 4: Implement and test the system in small, verifiable stages.

Stage 5: Test payments, duplicate protection, wallet concurrency, stock assignment, key delivery, admin permissions and failure scenarios.

Stage 6: Deploy only after the owner approves.

Do not assume the old Bots.Business scripts can be copied directly into another runtime. Reuse the existing documented FamGateway behavior while adapting it safely to the final architecture.

Do not invent API endpoints, response fields, secrets or credentials.

**Current instruction: Planning only. Do not start coding until the owner explicitly approves.**
