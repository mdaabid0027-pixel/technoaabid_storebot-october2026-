/*CMD
  command: /dCreated
  help: 
  need_reply: false
  auto_retry_time: 
  folder: Autopayment system

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

/*CMD
  command: /dCreated
  folder: Auto Deposit
*/
let res;
try {
  res = JSON.parse(content);
} catch (e) {
  Bot.sendMessage("⚠️ *API Response Error:* Invalid server response.", { parse_mode: "Markdown" });
  return;
}

if (res.status !== "success" || !res.data || !res.data.qr_url) {
  let failReason = res.message || res.error || "QR URL not returned";
  Api.sendMessage({
    text: "❌ *Order Failed*\n📌 *Reason:* `" + failReason + "`",
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [[{ text: "🔄 Try Again", callback_data: "Add Balance", style: "primary" }]]
    }
  });
  return;
}

let d = res.data;
let payAmt = parseFloat(d.payable_amount || d.amount || User.getProperty("fg_amount"));
let actualAmount = User.getProperty("fg_amount");

User.setProperty("fg_pending", {
  order_id: d.order_id,
  amount: actualAmount,
  tries: 0,
  qr_msg_id: null
}, "json");

// Global order save karein taaki Instant Webhook turant user ko pehchan le
Bot.setProperty("fg_order_" + d.order_id, {
  user_id: user.telegramid,
  bb_user_id: user.id,
  amount: actualAmount,
  qr_msg_id: null
}, "json");

Api.sendPhoto({
  photo: d.qr_url,
  caption:
    "💳 *UPI Auto Deposit*\n\n" +
    "💰 *Payable Amount:* ₹" + payAmt + "\n" +
    "🆔 *Order ID:* `" + d.order_id + "`\n\n" +
    "📲 QR scan karke pay karein — payment hote hi *1-2 second* mein automatic balance add ho jayega.\n\n" +
    "⏳ *Valid for:* 10 Minutes",
  parse_mode: "Markdown",
  reply_markup: {
    inline_keyboard: [
      [{ text: "💳 Open Web / UPI Checkout", url: d.checkout_url, style: "success" }],
      [{ text: "❌ Cancel Order", callback_data: "/dCancel", style: "danger" }]
    ]
  },
  on_result: "/dSaveMsg"
});

// Backup polling bhi chalu rakhein (agar webhook kabhi miss ho to)
Bot.run({ command: "/dPoll", run_after: 2, options: { oid: d.order_id } });
