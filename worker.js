// Always-on FamGateway polling worker. Run as a persistent Node process (not inside Vercel's webhook function).
// npm run worker
import { createClient } from '@supabase/supabase-js';
import { Telegraf } from 'telegraf';

const required = ['BOT_TOKEN','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','ADMIN_ID','FAMGATEWAY_API_KEY'];
const missing = required.filter(k => !process.env[k]);
if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const bot = new Telegraf(process.env.BOT_TOKEN);
const ADMIN_ID = String(process.env.ADMIN_ID);
const STATUS_URL = process.env.FAMGATEWAY_STATUS_URL || 'https://famgateway.in/api/checkout-status.php';
const money = n => `₹${Number(n || 0).toFixed(2)}`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function checkOne(order) {
  try {
    const response = await fetch(`${STATUS_URL}?order_id=${encodeURIComponent(order.order_id)}`, {
      headers: { 'X-Api-Key': process.env.FAMGATEWAY_API_KEY },
      signal: AbortSignal.timeout(10000),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    let r = body;
    if (r.data && typeof r.data === 'object') r = { status: r.status, ...r.data };
    if (r.order_id && String(r.order_id) !== String(order.order_id)) throw new Error('Gateway order ID mismatch');

    if (r.status === 'success') {
      if (r.amount !== undefined && r.amount !== null) {
        const paid = Number(r.amount);
        const allowed = [Number(order.amount), Number(order.payable_amount)];
        if (!Number.isFinite(paid) || !allowed.some(v => Math.abs(v - paid) < 0.01)) {
          await db.from('store_fam_orders').update({ status: 'failed', gateway_response: body }).eq('id', order.id).eq('status', 'pending');
          await bot.telegram.sendMessage(order.telegram_id, `⚠️ Payment amount mismatch for order ${order.order_id}. Balance has not been credited. Please contact support.`).catch(() => {});
          await bot.telegram.sendMessage(ADMIN_ID, `⚠️ FamGateway amount mismatch\nOrder: ${order.order_id}\nExpected: ${order.amount} / ${order.payable_amount}\nReported: ${r.amount}`).catch(() => {});
          return;
        }
      }
      const { data, error } = await db.rpc('complete_famgateway_order', {
        p_order_id: String(order.order_id), p_utr: r.utr ? String(r.utr) : null, p_gateway_response: body,
      });
      if (error) throw error;
      const result = Array.isArray(data) ? data[0] : data;
      if (result?.ok && !result?.duplicate) {
        await bot.telegram.sendMessage(order.telegram_id, `✅ <b>Payment Deposited</b>\n\n${money(result.amount)} added to your wallet.\nOrder: <code>${order.order_id}</code>\nTransaction: <code>${result.utr || order.order_id}</code>`, { parse_mode: 'HTML' }).catch(() => {});
        await bot.telegram.sendMessage(ADMIN_ID, `💰 FamGateway deposit success\nUser: ${order.telegram_id}\nAmount: ${money(result.amount)}\nOrder: ${order.order_id}\nUTR: ${result.utr || 'not provided'}`).catch(() => {});
        const logChannel = process.env.LOG_CHANNEL_ID;
        if (logChannel) await bot.telegram.sendMessage(logChannel, `💰 AUTO DEPOSIT\nUser: ${order.telegram_id}\nAmount: ${money(result.amount)}\nOrder: ${order.order_id}\nUTR: ${result.utr || 'not provided'}`).catch(() => {});
      }
    } else if (r.status === 'expired') {
      const { data: updated } = await db.from('store_fam_orders').update({ status: 'expired', gateway_response: body }).eq('id', order.id).eq('status', 'pending').select('id');
      if (updated?.length) await bot.telegram.sendMessage(order.telegram_id, `⌛ FamGateway order ${order.order_id} expired. Please start Add Balance again.`).catch(() => {});
    }
  } catch (e) {
    // Keep the order pending for the next poll; log only a short error and never log secrets.
    console.error(`FamGateway poll failed for order ${order.order_id}:`, e.message);
  }
}

async function poll() {
  const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: oldPending, error: oldErr } = await db.from('store_fam_orders').select('id,order_id,telegram_id,amount,payable_amount,created_at').eq('status','pending').lt('created_at',cutoff).limit(100);
  if (!oldErr && oldPending?.length) {
    for (const order of oldPending) {
      const { data: updated } = await db.from('store_fam_orders').update({ status:'timed_out' }).eq('id',order.id).eq('status','pending').select('id');
      if (updated?.length) await bot.telegram.sendMessage(order.telegram_id, `⌛ Payment verification timed out for order ${order.order_id}. If money was deducted, contact admin with the order ID.`).catch(() => {});
    }
  }
  const { data: pending, error } = await db.from('store_fam_orders').select('id,order_id,telegram_id,amount,payable_amount,created_at').eq('status','pending').gte('created_at',cutoff).order('created_at',{ascending:true}).limit(100);
  if (error) { console.error('Pending order query failed:', error.message); return; }
  for (const order of pending || []) await checkOne(order);
}

console.log('FamGateway worker started; polling pending orders every 5 seconds.');
while (true) {
  await poll().catch(e => console.error('Polling cycle failed:', e.message));
  await sleep(5000);
}
