import { Telegraf, Markup } from 'telegraf';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const required = ['BOT_TOKEN', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_ID'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
const bot = new Telegraf(process.env.BOT_TOKEN);

// Apply Telegram Bot API button styles globally without changing callback data or business logic.
// Supported styles: success (green), primary (blue), danger (red).
function buttonStyle(text) {
  const t = String(text || '').toLowerCase();
  if (/cancel|reject|delete|remove|ban|deny|❌/.test(t)) return 'danger';
  if (/yes, purchase|approve|credit|confirm|save|add balance|all stock|✅|📦/.test(t)) return 'success';
  if (/snake engine/.test(t)) return 'success';
  if (/shinigami/.test(t)) return 'danger';
  // Engine/game choices, navigation, quantities and ordinary actions use blue.
  return 'primary';
}
function styleReplyMarkup(markup) {
  if (!markup || typeof markup !== 'object') return markup;
  if (Array.isArray(markup.inline_keyboard)) {
    markup.inline_keyboard = markup.inline_keyboard.map(row => row.map(button => {
      if (!button || typeof button !== 'object') return button;
      return { ...button, style: button.style || buttonStyle(button.text) };
    }));
  }
  if (Array.isArray(markup.keyboard)) {
    markup.keyboard = markup.keyboard.map(row => row.map(button => {
      if (typeof button === 'string') return { text: button, style: buttonStyle(button) };
      if (!button || typeof button !== 'object') return button;
      return { ...button, style: button.style || buttonStyle(button.text) };
    }));
  }
  return markup;
}
const originalCallApi = bot.telegram.callApi.bind(bot.telegram);
bot.telegram.callApi = (method, payload = {}, signal) => {
  if (payload && payload.reply_markup) {
    payload = { ...payload, reply_markup: styleReplyMarkup({ ...payload.reply_markup }) };
  }
  return originalCallApi(method, payload, signal);
};
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ADMIN_ID = String(process.env.ADMIN_ID);
const NOTIFY_ID = String(process.env.NOTIFY_ID || ADMIN_ID);
const FAMGATEWAY_API_KEY = process.env.FAMGATEWAY_API_KEY || '';
const FAMGATEWAY_CREATE_URL = process.env.FAMGATEWAY_CREATE_URL || 'https://famgateway.in/api/create-order';
const FAMGATEWAY_STATUS_URL = process.env.FAMGATEWAY_STATUS_URL || 'https://famgateway.in/api/checkout-status.php';
const ENGINES = {
  snake: { name: '🐍 Snake Engine', games: ['8 Ball Pool', 'Carrom'], days: [3, 10, 30, 90] },
  kos: { name: '🚀 Kos Engine', games: ['8 Ball Pool', 'Carrom'], days: [1, 7, 15, 30] },
  aimai: { name: '🎯 AimAI Engine', games: ['8 Ball Pool', 'Carrom'], days: [1, 3, 7, 15, 30, 90] },
  shinigami: { name: '👹 Shinigami', games: ['Carrom'], days: [1, 3, 7, 15, 30, 90] },
};
const HOME = Markup.keyboard([
  ['🛒 Purchase Product', '💰 Price List'],
  ['➕ Add Balance', '📦 Check Stock'],
  ['🏆 Leaderboard', 'ℹ️ Help'],
]).resize();
const ADMIN_MENU = Markup.keyboard([
  ['➕ Add Stock', '💵 Set Price'],
  ['👥 Add Reseller', '💳 Add Balance to User'],
  ['🧾 Set Manual QR', '⚙️ Payment Settings'],
  ['📊 Reports', '📦 Stock Summary'],
  ['📣 Customer Broadcast', '📣 Reseller Broadcast'],
  ['🔔 Start Notifications', '🏠 Main Menu'],
]).resize();
const BACK = Markup.inlineKeyboard([[Markup.button.callback('⬅️ Back', 'back'), Markup.button.callback('🏠 Main Menu', 'home')]]);
const sessions = new Map(); // UI-only state; purchase/payment records themselves are persisted in Supabase.
const key = (id) => String(id);
const admin = (ctx) => key(ctx.from?.id) === ADMIN_ID;
const safe = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[c]));
const money = (n) => `₹${Number(n || 0).toFixed(2)}`;
function engineKb(prefix) { return Markup.inlineKeyboard([
  [{ text: ENGINES.snake.name, callback_data: `${prefix}:snake` }, { text: ENGINES.kos.name, callback_data: `${prefix}:kos` }],
  [{ text: ENGINES.aimai.name, callback_data: `${prefix}:aimai` }, { text: ENGINES.shinigami.name, callback_data: `${prefix}:shinigami` }],
  [{ text: '🏠 Main Menu', callback_data: 'home' }],
]); }
async function ensureUser(ctx) {
  const id = key(ctx.from.id);
  const row = { telegram_id: id, full_name: [ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(' '), username: ctx.from.username || null };
  const { data, error } = await db.from('store_users').select('*').eq('telegram_id', id).maybeSingle();
  if (error) throw error;
  if (!data) {
    const { error: ie } = await db.from('store_users').insert({ ...row, balance: 0, role: id === ADMIN_ID ? 'admin' : 'user' });
    if (ie) throw ie;
    return { ...row, balance: 0, role: id === ADMIN_ID ? 'admin' : 'user' };
  }
  await db.from('store_users').update({ full_name: row.full_name, username: row.username, ...(id === ADMIN_ID ? { role: 'admin' } : {}) }).eq('telegram_id', id);
  return data;
}
async function getSetting(name) {
  const { data, error } = await db.from('store_settings').select('value').eq('key', name).maybeSingle();
  if (error) throw error;
  return data?.value ?? null;
}
async function setSetting(name, value) {
  const { error } = await db.from('store_settings').upsert({ key: name, value }, { onConflict: 'key' });
  if (error) throw error;
}
async function home(ctx) {
  const u = await ensureUser(ctx);
  await ctx.replyWithHTML(`✨ <b>TECHNO AABID STORE</b>\n👤 ${safe(u.full_name || ctx.from.first_name)}\n🆔 <code>${ctx.from.id}</code>\n\nChoose an option below.`, HOME);
}
async function getProduct(engine, game, days) {
  const { data, error } = await db.from('store_products').select('*').eq('engine', engine).eq('game', game).eq('duration_days', days).eq('active', true).maybeSingle();
  if (error) throw error;
  return data;
}
async function effectivePrice(product, telegramId) {
  const { data: u, error: ue } = await db.from('store_users').select('role').eq('telegram_id', key(telegramId)).maybeSingle();
  if (ue) throw ue;
  if (u?.role === 'reseller') {
    const { data: rp, error: re } = await db.from('store_reseller_prices').select('price').eq('telegram_id', key(telegramId)).eq('product_id', product.id).maybeSingle();
    if (re) throw re;
    if (rp) return Number(rp.price);
  }
  return Number(product.price);
}
async function availableCount(productId) {
  const { count, error } = await db.from('store_stock').select('id', { count: 'exact', head: true }).eq('product_id', productId).eq('status','available').is('sold_to', null);
  if (error) throw error;
  return count || 0;
}
async function showPrices(ctx) {
  const { data, error } = await db.from('store_products').select('id,engine,game,duration_days,price').eq('active', true).order('engine').order('game').order('duration_days');
  if (error) throw error;
  if (!data?.length) return ctx.reply('Price list abhi set nahi hui. Admin se contact karein.', HOME);
  const u = await ensureUser(ctx);
  const lines = [];
  for (const p of data) lines.push(`${ENGINES[p.engine]?.name || p.engine} | ${p.game} | ${p.duration_days} days — ${money(await effectivePrice(p, ctx.from.id))}`);
  await ctx.reply((u.role === 'reseller' ? '💰 RESELLER PRICE LIST' : '💰 PRICE LIST') + '\n\n' + lines.join('\n'), HOME);
}
async function beginBuy(ctx) {
  sessions.set(key(ctx.from.id), { flow: 'buy_engine' });
  await ctx.reply('🛒 Select engine:', Markup.keyboard([
    [ENGINES.snake.name, ENGINES.kos.name],
    [ENGINES.aimai.name, ENGINES.shinigami.name],
    ['❌ Cancel Purchase'],
  ]).resize());
}
function gameKeyboard(engine) {
  const games = ENGINES[engine].games;
  const rows = [];
  for (let i=0; i<games.length; i+=2) rows.push(games.slice(i,i+2));
  rows.push(['❌ Cancel Purchase']);
  return Markup.keyboard(rows).resize();
}
function daysKeyboard(engine) {
  const days = ENGINES[engine].days.map(d => `${d} Days`);
  const rows = [];
  // Compact, balanced 2-column layout (e.g. Snake: 3/10 then 30/90).
  for (let i=0; i<days.length; i+=2) rows.push(days.slice(i,i+2));
  rows.push(['❌ Cancel Purchase']);
  return Markup.keyboard(rows).resize();
}
function resellerQuantityKeyboard(max) {
  const nums = Array.from({length: Math.min(10, max)}, (_,i)=>String(i+1));
  const rows = [];
  for (let i=0; i<nums.length; i+=5) rows.push(nums.slice(i,i+5));
  rows.push(['📦 All Stock', '❌ Cancel Purchase']);
  return Markup.inlineKeyboard(rows.map(row=>row.map(label=>Markup.button.callback(label, label==='📦 All Stock'?'qty:all':`qty:${label}`))));
}
async function askGame(ctx, prefix, engine) {
  const e = ENGINES[engine]; if (!e) return ctx.reply('Invalid engine.');
  sessions.set(key(ctx.from.id), { ...(sessions.get(key(ctx.from.id)) || {}), flow: prefix, engine });
  await ctx.reply(`${e.name}\nSelect game:`, Markup.inlineKeyboard([
    ...e.games.map((g, i) => [{ text: g, callback_data: `${prefix}game:${engine}:${i}` }]),
    [{ text: '❌ Cancel Purchase', callback_data: 'purchase_cancel' }],
  ]));
}
async function askDays(ctx, prefix, engine, game) {
  const e = ENGINES[engine];
  await ctx.reply(`${game}\nSelect duration:`, Markup.inlineKeyboard([
    ...e.days.map(d => [{ text: `${d} Days`, callback_data: `${prefix}day:${engine}:${encodeURIComponent(game)}:${d}` }]),
    [{ text: '❌ Cancel Purchase', callback_data: 'purchase_cancel' }],
  ]));
}
async function beginTopup(ctx) {
  sessions.set(key(ctx.from.id), { flow: 'topup_amount' });
  await ctx.reply('Kitna balance add karna hai? Amount INR mein bhejein (₹1 se ₹10,000).');
}
async function notifyAdmin(text, extra = {}) {
  try { await bot.telegram.sendMessage(ADMIN_ID, text, extra); } catch (e) { console.error('Admin notification failed', e.message); }
}
async function createFamGatewayOrder(ctx, amount) {
  if (!FAMGATEWAY_API_KEY) throw new Error('FAMGATEWAY_API_KEY is not configured.');
  const resp = await fetch(FAMGATEWAY_CREATE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': FAMGATEWAY_API_KEY },
    body: JSON.stringify({ amount, customer_name: ctx.from.first_name || 'Customer' }),
    signal: AbortSignal.timeout(15000),
  });
  const payload = await resp.json().catch(() => ({}));
  if (!resp.ok || payload.status !== 'success' || !payload.data?.order_id || !payload.data?.qr_url) {
    throw new Error(payload.message || `FamGateway order failed (HTTP ${resp.status}).`);
  }
  const d = payload.data;
  const { error } = await db.from('store_fam_orders').insert({
    order_id: String(d.order_id), telegram_id: key(ctx.from.id), amount,
    payable_amount: Number(d.payable_amount ?? amount), qr_url: d.qr_url,
    status: 'pending', payment_mode: 'famgateway', expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  });
  if (error) throw error;
  await ctx.replyWithPhoto(d.qr_url, { caption: `💳 FamGateway Deposit\n\nAmount: ${money(d.payable_amount ?? amount)}\nOrder: ${d.order_id}\n\nQR scan karke payment karein. Payment status automatically check hoga (har 5 second, lagbhag 5 minute tak).` });
  await ctx.reply('⏳ Payment verification start ho chuki hai. Payment successful hone par balance automatically add hoga. Order ID save rakhein.');
}
async function startTopup(ctx) {
  const autoOn = (await getSetting('famgateway_enabled')) !== false;
  const manualOn = (await getSetting('manual_qr_enabled')) === true;
  if (!autoOn && !manualOn) return ctx.reply('Deposits abhi temporarily disabled hain. Baad mein try karein.', HOME);
  sessions.set(key(ctx.from.id), { flow: 'topup_amount' });
  await ctx.reply(`Kitna balance add karna hai? Amount INR mein bhejein (₹1 se ₹10,000).\nPayment mode: ${autoOn ? 'FamGateway automatic' : 'Manual QR'}.`);
}
async function beginBroadcast(ctx, audience) {
  if (!admin(ctx)) return ctx.reply('Admin only.');
  sessions.set(key(ctx.from.id), { flow: 'broadcast_compose', audience });
  await ctx.reply(`📣 ${audience === 'reseller' ? 'Reseller' : 'Customer'} broadcast ke liye text, photo ya video bhejein. Caption aur inline links ke liye baad mein buttons configure kar sakte hain. /cancel se cancel karein.`);
}
bot.start(async (ctx) => {
  try {
    await home(ctx);
    const enabled = await getSetting('start_notifications');
    if (enabled !== false && key(ctx.from.id) !== NOTIFY_ID) await bot.telegram.sendMessage(NOTIFY_ID, `🔔 New start\nName: ${safe(ctx.from.first_name)}\nID: ${ctx.from.id}`).catch(() => {});
  } catch (e) { console.error(e); await ctx.reply('Temporary database error. Please try again later.'); }
});
bot.command('admin', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); await ctx.reply('🛠 Admin Panel', ADMIN_MENU); });
bot.command('cancel', async ctx => { sessions.delete(key(ctx.from.id)); await ctx.reply('Cancelled.', HOME); });
bot.command('setqr', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); sessions.set(key(ctx.from.id), { flow: 'set_qr' }); await ctx.reply('Ab payment QR image bhejo.'); });
bot.command('setmanualinstructions', async ctx => { if(!admin(ctx)) return ctx.reply('Admin only.'); const instructions=ctx.message.text.replace(/^\/setmanualinstructions\s*/,'').trim(); if(!instructions) return ctx.reply('Use: /setmanualinstructions UPI ID / instructions'); await setSetting('manual_qr_instructions',instructions); await ctx.reply('Manual QR instructions saved.',ADMIN_MENU); });
bot.command('paymentsettings', async ctx => {
  if (!admin(ctx)) return ctx.reply('Admin only.');
  const autoOn = (await getSetting('famgateway_enabled')) !== false;
  const manualOn = (await getSetting('manual_qr_enabled')) === true;
  await ctx.reply(`⚙️ Payment Settings\nFamGateway: ${autoOn ? 'ON' : 'OFF'}\nManual QR: ${manualOn ? 'ON' : 'OFF'}`, Markup.inlineKeyboard([
    [Markup.button.callback(`FamGateway ${autoOn ? 'OFF' : 'ON'}`, 'paytoggle:famgateway')],
    [Markup.button.callback(`Manual QR ${manualOn ? 'OFF' : 'ON'}`, 'paytoggle:manual')],
  ]));
});
bot.command('reports', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); await showReport(ctx, 'day'); });
bot.command('orders', async ctx => {
  if(!admin(ctx)) return ctx.reply('Admin only.');
  const {data,error}=await db.from('store_purchases').select('id,telegram_id,product_id,quantity,total_price,status,created_at').order('created_at',{ascending:false}).limit(20);
  if(error) return ctx.reply('Could not load orders.');
  if(!data?.length) return ctx.reply('No orders yet.');
  const lines=[];
  for(const o of data){const {data:p}=await db.from('store_products').select('engine,game,duration_days').eq('id',o.product_id).maybeSingle(); lines.push(`#${o.id} | ${o.telegram_id} | ${p?`${p.engine}/${p.game}/${p.duration_days}d`:'product unavailable'} | qty ${o.quantity} | ${money(o.total_price)} | ${o.status}`);}
  await ctx.reply('🧾 RECENT ORDERS\n\n'+lines.join('\n')+'\n\nDetailed records remain in Supabase. Delivered-key orders cannot be normally cancelled.');
});
bot.command('order', async ctx => {
  if(!admin(ctx)) return ctx.reply('Admin only.'); const id=ctx.message.text.trim().split(/\s+/)[1]; if(!/^\d+$/.test(id||'')) return ctx.reply('Use: /order ORDER_ID');
  const {data:o,error}=await db.from('store_purchases').select('*').eq('id',id).maybeSingle(); if(error||!o) return ctx.reply('Order not found.');
  const {data:p}=await db.from('store_products').select('engine,game,duration_days').eq('id',o.product_id).maybeSingle();
  const {data:keys}=await db.from('store_stock').select('license_key,status').eq('purchase_id',o.id);
  await ctx.reply(`ORDER #${o.id}\nUser: ${o.telegram_id}\nProduct: ${p?`${p.engine} / ${p.game} / ${p.duration_days} days`:'unknown'}\nQuantity: ${o.quantity}\nAmount: ${money(o.total_price)}\nStatus: ${o.status}\nCreated: ${o.created_at}\nDelivered keys: ${(keys||[]).length}\nKey status: ${(keys||[]).map(k=>k.status).join(', ')||'none'}`);
});
bot.command('pendingmanual', async ctx => { if(!admin(ctx)) return ctx.reply('Admin only.'); const {data,error}=await db.from('store_topups').select('id,telegram_id,amount,created_at').eq('status','pending').order('created_at',{ascending:true}).limit(20); if(error) return ctx.reply('Could not load pending manual payments.'); if(!data?.length) return ctx.reply('No pending manual payments.'); await ctx.reply('Pending manual payments:\n'+data.map(r=>`#${r.id} | ${r.telegram_id} | ${money(r.amount)} | ${new Date(r.created_at).toLocaleString('en-IN')}`).join('\n')); });
bot.command('addbalance', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); const parts=ctx.message.text.trim().split(/\s+/); if(parts.length!==3) return ctx.reply('Use: /addbalance USER_ID AMOUNT'); const [,uid,amountText]=parts; const amount=Number(amountText); if(!/^\d+$/.test(uid)||!Number.isFinite(amount)||amount<=0) return ctx.reply('Use: /addbalance USER_ID AMOUNT'); const {data:user,error}=await db.from('store_users').select('telegram_id').eq('telegram_id',uid).maybeSingle(); if(error||!user) return ctx.reply('User not found. User must /start first.'); const ref=`admin:${ctx.from.id}:${uid}:${amount}:${Math.floor(Date.now()/60000)}`; const {data:creditData,error:creditError}=await db.rpc('admin_credit_balance',{p_telegram_id:uid,p_amount:amount,p_reference:ref}); if(creditError) return ctx.reply(`Credit failed: ${creditError.message}`); const creditResult=Array.isArray(creditData)?creditData[0]:creditData; if(creditResult?.duplicate) return ctx.reply('⚠️ Same balance command already processed in this minute; no second credit was added.'); await ctx.reply(`✅ ${money(amount)} added to ${uid}.`); await bot.telegram.sendMessage(uid,`💰 Admin credited ${money(amount)} to your wallet.`).catch(()=>{}); });
bot.command('setprice', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); sessions.set(key(ctx.from.id), { flow: 'setprice_engine' }); await ctx.reply('Select engine:', engineKb('price')); });
bot.command('addstock', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); await ctx.reply('Select engine:', engineKb('stock')); });
bot.command('addreseller', async ctx => {
  if (!admin(ctx)) return ctx.reply('Admin only.');
  const uid = ctx.message.text.trim().split(/\s+/)[1];
  if (!/^\d+$/.test(uid || '')) return ctx.reply('Use: /addreseller USER_ID');
  const { data, error } = await db.from('store_users').select('telegram_id').eq('telegram_id', uid).maybeSingle();
  if (error || !data) return ctx.reply('User not found. Ask user to /start first.');
  const { error: e } = await db.from('store_users').update({ role: 'reseller' }).eq('telegram_id', uid);
  if (e) return ctx.reply('Could not update role.');
  sessions.set(key(ctx.from.id), { flow: 'reseller_engine', target: uid }); await ctx.reply('Reseller enabled. Choose engine to set reseller prices:', engineKb('reseller'));
});
// Reply keyboard text routes
bot.hears('🏠 Main Menu', home);
bot.hears('🛒 Purchase Product', beginBuy);
bot.hears('💰 Price List', async ctx => { try { await showPrices(ctx); } catch (e) { console.error(e); await ctx.reply('Could not load price list.'); } });
bot.hears('➕ Add Balance', startTopup);
bot.hears('📦 Check Stock', async ctx => {
  try { const { data, error } = await db.from('store_stock').select('id', { count: 'exact' }).eq('status','available').is('sold_to', null); if (error) throw error; await ctx.reply(`📦 Available keys: ${data?.length ?? 0}`, HOME); }
  catch (e) { console.error(e); await ctx.reply('Could not load stock.'); }
});
bot.hears('🏆 Leaderboard', async ctx => {
  try { const { data, error } = await db.from('store_purchases').select('telegram_id,quantity,status').eq('status','completed'); if (error) throw error;
    const totals = {}; for (const r of data || []) totals[r.telegram_id] = (totals[r.telegram_id] || 0) + Number(r.quantity || 0);
    const top = Object.entries(totals).sort((a,b)=>b[1]-a[1]).slice(0,10); if (!top.length) return ctx.reply('Leaderboard empty.', HOME);
    await ctx.reply('🏆 TOP KEY BUYERS\n' + top.map(([id,n],i)=>`${i+1}. ${id} — ${n} keys`).join('\n'), HOME);
  } catch (e) { console.error(e); await ctx.reply('Could not load leaderboard.'); }
});
bot.hears('ℹ️ Help', ctx => ctx.reply('Purchase: select engine, game and duration, then confirm. Add Balance follows the enabled payment mode. Manual QR screenshots are reviewed by admin. Never send OTP or UPI PIN.', HOME));
bot.hears('➕ Add Stock', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); await ctx.reply('Select engine:', engineKb('stock')); });
bot.hears('💵 Set Price', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); await ctx.reply('Select engine:', engineKb('price')); });
bot.hears('👥 Add Reseller', ctx => admin(ctx) ? ctx.reply('Use /addreseller USER_ID') : ctx.reply('Admin only.'));
bot.hears('💳 Add Balance to User', ctx => admin(ctx) ? ctx.reply('Use: /addbalance USER_ID AMOUNT\nExample: /addbalance 123456789 500') : ctx.reply('Admin only.'));
bot.hears('🧾 Set Manual QR', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); sessions.set(key(ctx.from.id), { flow: 'set_qr' }); await ctx.reply('Manual payment QR image bhejein.'); });
bot.hears('⚙️ Payment Settings', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); const a=(await getSetting('famgateway_enabled'))!==false, m=(await getSetting('manual_qr_enabled'))===true; await ctx.reply(`FamGateway: ${a?'ON':'OFF'}\nManual QR: ${m?'ON':'OFF'}`,Markup.inlineKeyboard([[Markup.button.callback(`FamGateway ${a?'OFF':'ON'}`,'paytoggle:famgateway')],[Markup.button.callback(`Manual QR ${m?'OFF':'ON'}`,'paytoggle:manual')]])); });
bot.hears('📊 Reports', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); await showReport(ctx,'day'); });
bot.hears('📦 Stock Summary', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); const {data,error}=await db.from('store_products').select('id,engine,game,duration_days,price').eq('active',true).order('engine').order('game').order('duration_days'); if(error) return ctx.reply('Stock query failed.'); const lines=[]; for(const p of data||[]) lines.push(`${p.engine} / ${p.game} / ${p.duration_days}d: ${await availableCount(p.id)} keys | customer ${money(p.price)}`); await ctx.reply(lines.join('\n')||'No products configured.',ADMIN_MENU); });
bot.hears('📣 Customer Broadcast', ctx => beginBroadcast(ctx,'customer'));
bot.hears('📣 Reseller Broadcast', ctx => beginBroadcast(ctx,'reseller'));
bot.hears('📊 Stats', async ctx => {
  if (!admin(ctx)) return ctx.reply('Admin only.');
  try { const [{ count: users, error: ue }, { count: stock, error: se }, { count: purchases, error: pe }] = await Promise.all([
    db.from('store_users').select('*',{count:'exact',head:true}), db.from('store_stock').select('*',{count:'exact',head:true}).eq('status','available').is('sold_to',null), db.from('store_purchases').select('*',{count:'exact',head:true})]);
    if (ue||se||pe) throw ue||se||pe; await ctx.reply(`📊 Stats\nUsers: ${users||0}\nAvailable keys: ${stock||0}\nPurchase records: ${purchases||0}`, ADMIN_MENU);
  } catch(e) { console.error(e); await ctx.reply('Stats failed.'); }
});
bot.hears('🔔 Start Notifications', async ctx => { if (!admin(ctx)) return ctx.reply('Admin only.'); const v = await getSetting('start_notifications'); await setSetting('start_notifications', v === false); await ctx.reply(`Start notifications ${v === false ? 'ON' : 'OFF'}`, ADMIN_MENU); });

// Inline selection routes
bot.action('home', async ctx => { await ctx.answerCbQuery(); await home(ctx); });
bot.action('buyback', async ctx => { await ctx.answerCbQuery(); await beginBuy(ctx); });
bot.action('adminback', async ctx => { await ctx.answerCbQuery(); await ctx.reply('Admin panel', ADMIN_MENU); });
bot.action(/^(buy|stock|price|reseller):(snake|kos|aimai|shinigami)$/, async ctx => {
  await ctx.answerCbQuery(); const [, prefix, engine] = ctx.match;
  if (prefix !== 'buy' && !admin(ctx)) return ctx.reply('Admin only.');
  if (prefix === 'stock') sessions.set(key(ctx.from.id), { flow: 'stock_game', engine });
  if (prefix === 'price') sessions.set(key(ctx.from.id), { flow: 'price_game', engine });
  if (prefix === 'reseller') { const s=sessions.get(key(ctx.from.id))||{}; sessions.set(key(ctx.from.id), {...s,flow:'reseller_game',engine}); }
  await askGame(ctx, prefix, engine);
});
bot.action(/^(buy|stock|price|reseller)game:(snake|kos|aimai|shinigami):(\d+)$/, async ctx => {
  await ctx.answerCbQuery(); const [, prefix, engine, ix] = ctx.match; if (prefix !== 'buy' && !admin(ctx)) return ctx.reply('Admin only.');
  const game = ENGINES[engine].games[Number(ix)]; if (!game) return ctx.reply('Invalid game.');
  const flow = prefix === 'buy' ? 'buy' : prefix === 'stock' ? 'stock' : prefix === 'price' ? 'price' : 'reseller';
  sessions.set(key(ctx.from.id), { ...(sessions.get(key(ctx.from.id))||{}), flow, engine, game }); await askDays(ctx, prefix, engine, game);
});
bot.action(/^(buy|stock|price|reseller)day:(snake|kos|aimai|shinigami):([^:]+):(\d+)$/, async ctx => {
  await ctx.answerCbQuery(); const [, prefix, engine, encoded, dayText] = ctx.match; if (prefix !== 'buy' && !admin(ctx)) return ctx.reply('Admin only.');
  const game = decodeURIComponent(encoded); const days = Number(dayText); if (!ENGINES[engine].days.includes(days) || !ENGINES[engine].games.includes(game)) return ctx.reply('Invalid plan.');
  const s = sessions.get(key(ctx.from.id)) || {}; Object.assign(s,{engine,game,days});
  if (prefix === 'stock') { s.flow='stock_keys'; sessions.set(key(ctx.from.id),s); return ctx.reply(`Send keys, one per line: ${ENGINES[engine].name} / ${game} / ${days} days.`, BACK); }
  if (prefix === 'price') { s.flow='price_value'; sessions.set(key(ctx.from.id),s); return ctx.reply(`Send user price in INR for ${ENGINES[engine].name} / ${game} / ${days} days.`); }
  if (prefix === 'reseller') { s.flow='reseller_value'; sessions.set(key(ctx.from.id),s); return ctx.reply(`Send reseller price in INR for ${s.target || 'selected reseller'} / ${ENGINES[engine].name} / ${game} / ${days} days.`); }
  const product = await getProduct(engine,game,days); if (!product) return ctx.reply('This plan is not configured yet.');
  const count = await availableCount(product.id); if (!count) return ctx.reply('❌ Out of stock.', HOME);
  const unitPrice = await effectivePrice(product, ctx.from.id);
  if (unitPrice <= 0) return ctx.reply('Is product ki price abhi set nahi hui (₹0 placeholder hai). Admin se price set karwayein.', HOME);
  const user = await ensureUser(ctx);
  if (user.role === 'reseller') {
    sessions.set(key(ctx.from.id), { flow:'reseller_quantity', engine, game, days, productId:product.id, price:unitPrice, available:count });
    await ctx.reply(`${ENGINES[engine].name}\n🎮 ${game}\n⏳ ${days} days\n💵 Unit price: ${money(unitPrice)}\n📦 Available stock: ${count}\n\nQuantity choose karein:`, resellerQuantityKeyboard(count));
  } else {
    sessions.set(key(ctx.from.id), { flow:'confirm_purchase', engine, game, days, productId:product.id, price:unitPrice, qty:1, total:Number(unitPrice.toFixed(2)) });
    await ctx.reply(`Confirm purchase?\n${ENGINES[engine].name}\n🎮 ${game} • ${days} days\nQuantity: 1 key\nPrice: ${money(unitPrice)}\nYour balance: ${money(user.balance)}\nBalance after purchase: ${money(Number(user.balance)-unitPrice)}`, Markup.inlineKeyboard([[Markup.button.callback('✅ Yes, Purchase','purchase_confirm'),Markup.button.callback('❌ Cancel Purchase','purchase_cancel')]]));
  }
});
bot.action(/^qty:(all|[1-9]|10)$/, async ctx => {
  await ctx.answerCbQuery();
  const uid=key(ctx.from.id), s=sessions.get(uid);
  if (!s || s.flow!=='reseller_quantity') return ctx.reply('Selection expired. Start Purchase Product again.');
  try {
    const qty = ctx.match[1]==='all' ? Number(await availableCount(s.productId)) : Number(ctx.match[1]);
    const max = Number(await availableCount(s.productId));
    if (!Number.isInteger(qty)||qty<1||qty>max) return ctx.reply(`Stock changed. Available now: ${max}. Please select again.`);
    const user=await ensureUser(ctx); const total=Number((Number(s.price)*qty).toFixed(2));
    if (Number(user.balance)<total) { sessions.delete(uid); return ctx.reply(`Insufficient balance. Total ${money(total)}, balance ${money(user.balance)}. Please Add Balance first.`,HOME); }
    sessions.set(uid,{...s,flow:'confirm_purchase',qty,total});
    return ctx.reply(`Confirm reseller purchase?\n${ENGINES[s.engine].name}\n${s.game} • ${s.days} days\nQuantity: ${qty}${ctx.match[1]==='all'?' (all available stock)':''}\nTotal: ${money(total)}\nBalance after purchase: ${money(Number(user.balance)-total)}`,Markup.inlineKeyboard([[Markup.button.callback('✅ Yes, Purchase','purchase_confirm'),Markup.button.callback('❌ Cancel Purchase','purchase_cancel')]]));
  } catch(e) { console.error(e); return ctx.reply('Could not check quantity. Try again.'); }
});


bot.action(/^paytoggle:(famgateway|manual)$/, async ctx => {
  await ctx.answerCbQuery(); if (!admin(ctx)) return ctx.reply('Admin only.');
  const setting = ctx.match[1] === 'famgateway' ? 'famgateway_enabled' : 'manual_qr_enabled';
  const current = ctx.match[1] === 'famgateway' ? (await getSetting(setting)) !== false : (await getSetting(setting)) === true;
  await setSetting(setting, !current);
  const a=(await getSetting('famgateway_enabled'))!==false, m=(await getSetting('manual_qr_enabled'))===true;
  await ctx.editMessageText(`⚙️ Payment Settings\nFamGateway: ${a?'ON':'OFF'}\nManual QR: ${m?'ON':'OFF'}`,Markup.inlineKeyboard([[Markup.button.callback(`FamGateway ${a?'OFF':'ON'}`,'paytoggle:famgateway')],[Markup.button.callback(`Manual QR ${m?'OFF':'ON'}`,'paytoggle:manual')]]));
});
bot.action('broadcast_add_button', async ctx => { await ctx.answerCbQuery(); if(!admin(ctx)) return ctx.reply('Admin only.'); const s=sessions.get(key(ctx.from.id)); if(!s || s.flow!=='broadcast_preview') return ctx.reply('Broadcast preview expired.'); sessions.set(key(ctx.from.id),{...s,flow:'broadcast_add_button'}); await ctx.reply('Send one button as: Button Label | https://example.com'); });
bot.action(/^broadcast_send:(customer|reseller)$/, async ctx => {
  await ctx.answerCbQuery(); if (!admin(ctx)) return ctx.reply('Admin only.');
  const s=sessions.get(key(ctx.from.id)); if(!s || s.flow!=='broadcast_preview' || s.audience!==ctx.match[1]) return ctx.reply('Broadcast preview expired. Start again.');
  const {data:users,error}=await db.from('store_users').select('telegram_id,role'); if(error) return ctx.reply('Could not load audience.');
  const recipients=(users||[]).filter(u=>ctx.match[1]==='reseller'?u.role==='reseller':u.role!=='reseller'&&u.role!=='admin');
  let sent=0, failed=0;
  for(const u of recipients){try { const extra = (s.buttons?.length ? { reply_markup: { inline_keyboard: s.buttons.map(b => [{ text: b.label, url: b.url }]) } } : {}); if(s.mediaType==='photo') await bot.telegram.sendPhoto(u.telegram_id,s.fileId,{caption:s.caption||undefined,...extra}); else if(s.mediaType==='video') await bot.telegram.sendVideo(u.telegram_id,s.fileId,{caption:s.caption||undefined,...extra}); else await bot.telegram.sendMessage(u.telegram_id,s.text,extra); sent++; } catch(e){failed++;} }
  await db.from('store_broadcast_logs').insert({audience:ctx.match[1],admin_telegram_id:ADMIN_ID,content_type:s.mediaType||'text',attempted:recipients.length,sent,failed}); sessions.delete(key(ctx.from.id)); await ctx.reply(`Broadcast complete. Audience: ${recipients.length}\nSent: ${sent}\nFailed: ${failed}`,ADMIN_MENU);
});
bot.action('broadcast_cancel', async ctx => { await ctx.answerCbQuery(); if(!admin(ctx)) return ctx.reply('Admin only.'); sessions.delete(key(ctx.from.id)); await ctx.reply('Broadcast cancelled.',ADMIN_MENU); });
async function showReport(ctx, period='day') {
  if(!admin(ctx)) return ctx.reply('Admin only.');
  const now=new Date(); const start=new Date(now); if(period==='week') start.setDate(start.getDate()-7); else if(period==='month') start.setMonth(start.getMonth()-1); else start.setHours(0,0,0,0);
  const [{count:orders,error:oe},{count:pending,error:pe},{data:completed,error:ce},{data:fam,error:fe},{data:manual,error:me},{data:users,error:ue}] = await Promise.all([
    db.from('store_purchases').select('id',{count:'exact',head:true}).gte('created_at',start.toISOString()),
    db.from('store_fam_orders').select('id',{count:'exact',head:true}).eq('status','pending').gte('created_at',start.toISOString()),
    db.from('store_purchases').select('product_id,total_price,status,quantity').eq('status','completed').gte('created_at',start.toISOString()),
    db.from('store_fam_orders').select('telegram_id,amount').eq('status','success').gte('created_at',start.toISOString()),
    db.from('store_topups').select('telegram_id,amount').eq('status','approved').gte('created_at',start.toISOString()),
    db.from('store_users').select('telegram_id,role')
  ]);
  if(oe||pe||ce||fe||me||ue) return ctx.reply('Report query failed. Apply latest Supabase SQL first.');
  const sales=(completed||[]).reduce((n,r)=>n+Number(r.total_price||0),0); const roles=new Map((users||[]).map(u=>[u.telegram_id,u.role])); const byProduct=new Map(); for(const r of completed||[]){const k=String(r.product_id); byProduct.set(k,(byProduct.get(k)||0)+Number(r.total_price||0));} const {data:products}=await db.from('store_products').select('id,engine,game,duration_days'); const productNames=new Map((products||[]).map(p=>[String(p.id),`${p.engine}/${p.game}/${p.duration_days}d`])); const productLines=[...byProduct.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([id,total])=>`${productNames.get(id)||('Product '+id)}: ${money(total)}`);
  const deposits=[...(fam||[]),...(manual||[])]; let customerDeposits=0,resellerDeposits=0;
  for(const d of deposits){ if(roles.get(d.telegram_id)==='reseller') resellerDeposits+=Number(d.amount||0); else customerDeposits+=Number(d.amount||0); }
  await ctx.reply(`📊 ${period.toUpperCase()} REPORT\nOrders: ${orders||0}\nPending FamGateway payments: ${pending||0}\nCompleted product sales: ${money(sales)}\nCustomer deposits: ${money(customerDeposits)}\nReseller deposits: ${money(resellerDeposits)}\n\nProduct-wise sales:\n${productLines.join('\n')||'No completed sales yet.'}`,Markup.inlineKeyboard([[Markup.button.callback('Today','report:day'),Markup.button.callback('7 Days','report:week'),Markup.button.callback('30 Days','report:month')]]));
}
bot.action(/^report:(day|week|month)$/, async ctx=>{await ctx.answerCbQuery(); await showReport(ctx,ctx.match[1]);});

bot.action(/^(approve_topup|reject_topup):(\d+)$/, async ctx => {
  await ctx.answerCbQuery(); if (!admin(ctx)) return ctx.reply('Admin only.');
  const [, action, id] = ctx.match;
  const { data: req, error } = await db.from('store_topups').select('*').eq('id', id).maybeSingle();
  if (error || !req) return ctx.reply('Top-up request not found.');
  if (req.status !== 'pending') return ctx.reply(`Request already ${req.status}.`);
  if (action === 'approve_topup') {
    const { error: rpcError } = await db.rpc('approve_topup_once', { p_topup_id: id, p_admin_telegram_id: ADMIN_ID });
    if (rpcError) return ctx.reply(`Approval failed: ${rpcError.message}. Ensure SQL setup is applied.`);
    await ctx.editMessageCaption(`${ctx.callbackQuery.message.caption || 'Top-up'}\n\n✅ APPROVED by admin ${ADMIN_ID}`).catch(()=>{});
    await bot.telegram.sendMessage(req.telegram_id, `✅ Payment proof approved. ${money(req.amount)} added to your balance.`).catch(()=>{});
    return ctx.reply('Top-up approved and credited.');
  }
  const { error: re } = await db.from('store_topups').update({ status:'rejected', reviewed_by:ADMIN_ID, reviewed_at:new Date().toISOString() }).eq('id', id).eq('status','pending');
  if (re) return ctx.reply(`Reject failed: ${re.message}`);
  await ctx.editMessageCaption(`${ctx.callbackQuery.message.caption || 'Top-up'}\n\n❌ REJECTED by admin ${ADMIN_ID}`).catch(()=>{});
  await bot.telegram.sendMessage(req.telegram_id, `❌ Payment proof for ${money(req.amount)} was rejected. Please contact admin if you believe this is a mistake.`).catch(()=>{});
  return ctx.reply('Top-up rejected.');
});
// Photo handling: QR setup by admin; otherwise a pending top-up proof from user.
bot.on('photo', async ctx => {
  try {
    const uid = key(ctx.from.id); const s = sessions.get(uid);
    if (admin(ctx) && s?.flow === 'broadcast_compose') { const photo=ctx.message.photo.at(-1); const caption=ctx.message.caption||''; sessions.set(uid,{flow:'broadcast_preview',audience:s.audience,mediaType:'photo',fileId:photo.file_id,caption}); return ctx.reply(`Preview (${s.audience} broadcast): photo\n${safe(caption||'(no caption)')}`,Markup.inlineKeyboard([[Markup.button.callback('➕ Add Button','broadcast_add_button')],[Markup.button.callback('✅ Send Broadcast',`broadcast_send:${s.audience}`)],[Markup.button.callback('❌ Cancel','broadcast_cancel')]])); }
    if (admin(ctx) && s?.flow === 'set_qr') { await setSetting('payment_qr_file_id', ctx.message.photo.at(-1).file_id); sessions.delete(uid); return ctx.reply('✅ QR saved. Users can now tap Add Balance.', ADMIN_MENU); }
    const pending = sessions.get(uid);
    if (pending?.flow !== 'await_topup_proof') return ctx.reply('Screenshot receive nahi hua as a pending request. Pehle Add Balance se amount choose karein.');
    const { data: row, error } = await db.from('store_topups').insert({ telegram_id: uid, amount: pending.amount, status:'pending', proof_file_id:ctx.message.photo.at(-1).file_id, user_caption:ctx.message.caption || null }).select().single();
    if (error) throw error;
    sessions.delete(uid);
    await ctx.reply(`✅ Screenshot submitted. Request #${row.id} pending admin review hai. Approval ke baad balance add hoga.`, HOME);
    await bot.telegram.sendPhoto(ADMIN_ID, ctx.message.photo.at(-1).file_id, { caption:`💳 BALANCE TOP-UP PROOF\nRequest: #${row.id}\nUser: ${uid}\nAmount: ${money(pending.amount)}\nUsername: @${ctx.from.username || 'none'}\nCaption: ${safe(ctx.message.caption || 'none')}\n\nApprove only after checking your UPI/bank statement.`, ...Markup.inlineKeyboard([[Markup.button.callback('✅ Approve & Credit', `approve_topup:${row.id}`), Markup.button.callback('❌ Reject', `reject_topup:${row.id}`)]]) });
  } catch (e) { console.error(e); await ctx.reply('Could not save screenshot. Please try again or contact admin.'); }
});
bot.on('video', async ctx => {
  const uid=key(ctx.from.id), s=sessions.get(uid);
  if(!admin(ctx) || s?.flow!=='broadcast_compose') return;
  sessions.set(uid,{flow:'broadcast_preview',audience:s.audience,mediaType:'video',fileId:ctx.message.video.file_id,caption:ctx.message.caption||''});
  await ctx.reply(`Preview (${s.audience} broadcast): video\n${safe(ctx.message.caption||'(no caption)')}`,Markup.inlineKeyboard([[Markup.button.callback('➕ Add Button','broadcast_add_button')],[Markup.button.callback('✅ Send Broadcast',`broadcast_send:${s.audience}`)],[Markup.button.callback('❌ Cancel','broadcast_cancel')]]));
});

bot.on('text', async (ctx, next) => {
  const uid = key(ctx.from.id); const text = ctx.message.text.trim(); const s = sessions.get(uid);
  if (!s || text.startsWith('/')) return next();
  if (text === '❌ Cancel' || text === '❌ Cancel Purchase') { sessions.delete(uid); return ctx.reply('Purchase/operation cancelled.', HOME); }
  try {
    if (s.flow === 'buy_engine') {
      const engine = Object.keys(ENGINES).find(k => ENGINES[k].name === text);
      if (!engine) return next();
      sessions.set(uid, { flow:'buy_game', engine });
      return ctx.reply(`${ENGINES[engine].name}\n🎮 Select game:`, gameKeyboard(engine));
    }
    if (s.flow === 'buy_game') {
      if (text === '⬅️ Back') return beginBuy(ctx);
      const game = ENGINES[s.engine].games.find(g => g === text);
      if (!game) return next();
      sessions.set(uid, { flow:'buy_day', engine:s.engine, game });
      return ctx.reply(`${game}\n⏳ Select duration:`, daysKeyboard(s.engine));
    }
    if (s.flow === 'buy_day') {
      if (text === '⬅️ Back') { sessions.set(uid, {flow:'buy_game', engine:s.engine}); return ctx.reply('🎮 Select game:', gameKeyboard(s.engine)); }
      const match = text.match(/^(\d+) Days$/); if (!match) return next();
      const days = Number(match[1]);
      if (!ENGINES[s.engine].days.includes(days)) return ctx.reply('Invalid duration. Select one of the buttons.');
      const product = await getProduct(s.engine,s.game,days); if (!product) return ctx.reply('This plan is not configured yet.', HOME);
      const count = await availableCount(product.id); if (!count) return ctx.reply('❌ Out of stock.', HOME);
      const user = await ensureUser(ctx); const price = await effectivePrice(product,uid);
      if (price <= 0) return ctx.reply('Is product ki price abhi set nahi hui (₹0 placeholder hai). Admin se price set karwayein.', HOME);
      if (user.role === 'reseller') {
        sessions.set(uid,{flow:'reseller_quantity',engine:s.engine,game:s.game,days,productId:product.id,price,available:count});
        return ctx.reply(`${ENGINES[s.engine].name}\n🎮 ${s.game} • ${days} days\nUnit price: ${money(price)}\nAvailable: ${count}\nChoose quantity:`,resellerQuantityKeyboard(count));
      }
      sessions.set(uid,{flow:'confirm_purchase',engine:s.engine,game:s.game,days,productId:product.id,price,qty:1,total:Number(price.toFixed(2))});
      return ctx.reply(`Confirm purchase?\n${ENGINES[s.engine].name}\n${s.game} • ${days} days\nQuantity: 1\nPrice: ${money(price)}\nBalance: ${money(user.balance)}`,Markup.inlineKeyboard([[Markup.button.callback('✅ Yes, Purchase','purchase_confirm'),Markup.button.callback('❌ Cancel Purchase','purchase_cancel')]]));
    }
    if (s.flow === 'topup_amount') {
      const amount = Number(text.replace(/[₹,\s]/g,'')); if (!Number.isFinite(amount) || amount < 1 || amount > 10000) return ctx.reply('₹1–₹10,000 ke beech valid amount bhejein.');
      const autoOn=(await getSetting('famgateway_enabled'))!==false; const manualOn=(await getSetting('manual_qr_enabled'))===true;
      if(autoOn) { sessions.delete(uid); try { await createFamGatewayOrder(ctx,amount); } catch(e) { console.error('FamGateway create order:',e.message); await ctx.reply(`FamGateway order nahi bana: ${e.message}. Agar admin ne manual QR ON kiya hai to dobara Add Balance karke manual mode choose karein.`); } return; }
      if(!manualOn) { sessions.delete(uid); return ctx.reply('Deposits abhi disabled hain.',HOME); }
      const qr=await getSetting('payment_qr_file_id'); if(!qr) return ctx.reply('Admin ne abhi manual QR set nahi kiya hai.');
      sessions.set(uid,{flow:'await_topup_proof',amount,payment_mode:'manual'});
      await ctx.replyWithPhoto(qr,{caption:`➕ Manual Add Balance\nAmount: ${money(amount)}\n${safe(await getSetting('manual_qr_instructions')||'QR par payment karein.')}\n\nPayment ke baad isi chat mein screenshot bhejein. Admin verify karke balance credit karega. Sirf screenshot se automatic credit nahi hoga.`}); return;
    }
    if (s.flow === 'broadcast_compose') {
      if(!admin(ctx)) return ctx.reply('Admin only.');
      sessions.set(uid,{flow:'broadcast_preview',audience:s.audience,mediaType:'text',text,caption:text});
      return ctx.reply(`Preview (${s.audience} broadcast):\n\n${text}`,Markup.inlineKeyboard([[Markup.button.callback('➕ Add Button','broadcast_add_button')],[Markup.button.callback('✅ Send Broadcast',`broadcast_send:${s.audience}`)],[Markup.button.callback('❌ Cancel','broadcast_cancel')]]));
    }
    if (s.flow === 'broadcast_add_button') {
      if(!admin(ctx)) return ctx.reply('Admin only.');
      const i=text.lastIndexOf('|'); if(i<1) return ctx.reply('Format: Button Label | https://example.com');
      const label=text.slice(0,i).trim(), url=text.slice(i+1).trim();
      if(!label || !/^https?:\/\//i.test(url)) return ctx.reply('Button label aur valid http(s) URL dein.');
      const updated={...s,flow:'broadcast_preview',buttons:[...(s.buttons||[]),{label:label.slice(0,64),url}]}; sessions.set(uid,updated);
      return ctx.reply(`Button added: ${label} → ${url}\nPreview content: ${updated.mediaType==='text'?updated.text:(updated.caption||updated.mediaType)}`,Markup.inlineKeyboard([[Markup.button.callback('➕ Add Button','broadcast_add_button')],[Markup.button.callback('✅ Send Broadcast',`broadcast_send:${updated.audience}`)],[Markup.button.callback('❌ Cancel','broadcast_cancel')]]));
    }
    if (s.flow === 'reseller_quantity') {
      return ctx.reply('Reseller quantity ke liye neeche diye gaye inline buttons use karein.');
    }
    if (s.flow === 'stock_keys') {
      if (!admin(ctx)) return ctx.reply('Admin only.'); const codes = text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean); if (!codes.length) return ctx.reply('Send at least one key.');
      let { data: p, error: pe } = await db.from('store_products').select('id').eq('engine',s.engine).eq('game',s.game).eq('duration_days',s.days).maybeSingle(); if (pe) throw pe;
      if (!p) return ctx.reply('Set the price first, then add stock.');
      let added=0, duplicates=0, failed=0; for(const license_key of [...new Set(codes)]) { const {error}=await db.from('store_stock').insert({product_id:p.id,license_key}); if(!error) added++; else if(/duplicate|unique/i.test(error.message||'')) duplicates++; else failed++; }
      sessions.delete(uid); return ctx.reply(`✅ Stock import finished\nAdded: ${added}\nDuplicates/skipped: ${duplicates + (codes.length-new Set(codes).size)}\nFailed: ${failed}`, ADMIN_MENU);
    }
    if (s.flow === 'price_value') {
      if (!admin(ctx)) return ctx.reply('Admin only.'); const price = Number(text.replace(/[₹,\s]/g,'')); if (!Number.isFinite(price)||price<0) return ctx.reply('Enter a valid price, e.g. 0 or 199.');
      const { error } = await db.from('store_products').upsert({engine:s.engine,game:s.game,duration_days:s.days,price,active:true},{onConflict:'engine,game,duration_days'}); if (error) throw error;
      sessions.delete(uid); return ctx.reply(`✅ Price saved: ${money(price)}`, ADMIN_MENU);
    }
    if (s.flow === 'reseller_value') {
      if (!admin(ctx)) return ctx.reply('Admin only.'); const price=Number(text.replace(/[₹,\s]/g,'')); if (!Number.isFinite(price)||price<0) return ctx.reply('Enter a valid reseller price (0 or more).');
      const { data:p,error:pe }=await db.from('store_products').select('id').eq('engine',s.engine).eq('game',s.game).eq('duration_days',s.days).maybeSingle(); if(pe) throw pe; if(!p) return ctx.reply('Set user price first.');
      const {error}=await db.from('store_reseller_prices').upsert({telegram_id:s.target,product_id:p.id,price},{onConflict:'telegram_id,product_id'}); if(error) throw error;
      sessions.delete(uid); return ctx.reply(`✅ Reseller price saved for ${s.target}: ${money(price)}`, ADMIN_MENU);
    }

  } catch (e) { console.error(e); await ctx.reply(`Operation failed. ${e.message || ''}`); }
});
bot.action('wallet:add', async ctx => { await ctx.answerCbQuery(); await startTopup(ctx); });
bot.action('purchase_cancel', async ctx => { await ctx.answerCbQuery(); sessions.delete(key(ctx.from.id)); await ctx.reply('Purchase cancelled.', HOME); });
bot.action('purchase_confirm', async ctx => {
  await ctx.answerCbQuery(); const uid=key(ctx.from.id); const s=sessions.get(uid); if(!s || s.flow!=='confirm_purchase') return ctx.reply('Purchase session expired. Start again.');
  try {
    const requestId = s.requestId || randomUUID(); sessions.set(uid,{...s,flow:'purchase_processing',requestId});
    const { data, error } = await db.rpc('purchase_and_deliver', { p_telegram_id:uid, p_product_id:s.productId, p_quantity:s.qty, p_request_id:requestId });
    if(error) throw error;
    const result=Array.isArray(data)?data[0]:data;
    if(!result?.ok) { sessions.set(uid,{...s,flow:'confirm_purchase',requestId}); const msg=result?.message || 'Purchase failed. Please try again.'; if(/insufficient balance/i.test(msg)) return ctx.reply('Insufficient Balance. Add Balance karke phir purchase retry karein.',Markup.inlineKeyboard([[Markup.button.callback('➕ Add Balance','wallet:add')],[Markup.button.callback('❌ Cancel','purchase_cancel')]])); return ctx.reply(msg); }
    sessions.delete(uid);
    const delivered = Array.isArray(result.keys) ? result.keys : (typeof result.keys==='string' ? JSON.parse(result.keys) : []);
    await ctx.reply(`✅ PURCHASE SUCCESSFUL\nOrder: #${result.purchase_id}\n${ENGINES[s.engine].name}\n${s.game} • ${s.days} days\nQuantity: ${s.qty}\nPaid: ${money(result.total ?? s.total)}\n\nYour license key(s):\n${delivered.map((k,i)=>`${i+1}. ${k}`).join('\n')}\n\nPlease keep this message safe.`, HOME);
    await notifyAdmin(`🛒 Purchase completed\nUser: ${uid}\nOrder: #${result.purchase_id}\nPlan: ${s.engine} / ${s.game} / ${s.days} days\nQuantity: ${s.qty}\nTotal: ${money(result.total ?? s.total)}`);
  } catch(e) { console.error(e); const current=sessions.get(uid); if(current?.flow==='purchase_processing') sessions.set(uid,{...current,flow:'confirm_purchase'}); await ctx.reply(`Purchase could not be completed: ${e.message || 'database/RPC setup required'}. Check the order before retrying if the network failed after submission.`); }
});
bot.catch((err)=>console.error('Telegram bot error:',err));
export default async function handler(req,res) {
  if (req.method === 'GET') return res.status(200).json({status:'Techno Aabid Store webhook ready'});
  if (req.method !== 'POST') return res.status(405).json({error:'Method not allowed'});
  try { await bot.handleUpdate(req.body); return res.status(200).json({ok:true}); }
  catch(e) { console.error('Webhook error',e); return res.status(500).json({ok:false}); }
}
