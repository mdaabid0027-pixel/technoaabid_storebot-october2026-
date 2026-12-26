/*CMD
  command: /fgWebhook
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
  command: /fgWebhook
  folder: Auto Deposit
*/
if (!content) return;

let data;
try {
  data = JSON.parse(content);
} catch (e) {
  return;
}

if (data.event !== "payment.success" && data.status !== "success") return;

let orderId = data.order_id;
if (!orderId) return;

// Order ID se user aur amount nikalen (jo hum /dCreated me save karenge)
let orderInfo = Bot.getProperty("fg_order_" + orderId);
if (!orderInfo) return;

let targetId = String(orderInfo.user_id);

// Double-credit lock
if (Bot.getProperty("fg_done_" + orderId)) return;
if (data.utr && Bot.getProperty("utr_" + data.utr)) return;

Bot.setProperty("fg_done_" + orderId, true, "boolean");
if (data.utr) Bot.setProperty("utr_" + data.utr, true, "boolean");

// QR message delete karein
if (orderInfo.qr_msg_id) {
  Api.deleteMessage({
    chat_id: targetId,
    message_id: orderInfo.qr_msg_id
  });
}

let amount = parseFloat(orderInfo.amount) || parseFloat(data.amount);
let txnId = data.utr ? data.utr : orderId;

let key = targetId + "_balance";
let currentBalance = parseFloat(Bot.getProperty(key)) || 0;
let newBalance = currentBalance + amount;
Bot.setProperty(key, newBalance, "float");

let dateStr = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
let history = Bot.getProperty(targetId + "_transactions") || [];
history.push({ type: "ADD", amount: amount, txn: txnId, date: dateStr });
Bot.setProperty(targetId + "_transactions", history, "json");

let username = Bot.getProperty(targetId + "_username") || "User";
let name = Bot.getProperty(targetId + "_name") || "Customer";

let logChannel = Bot.getProperty("log_channel");
if (logChannel) {
  Api.sendMessage({
    chat_id: logChannel,
    parse_mode: "HTML",
    text:
      "💰 <b>BALANCE ADDED (INSTANT WEBHOOK)</b>\n\n" +
      "👤 Name: " + name +
      "\n🔗 Username: @" + username +
      "\n🆔 ID: <code>" + targetId + "</code>" +
      "\n\n💰 Amount: " + amount + " INR" +
      "\n📊 New Balance: " + newBalance + " INR" +
      "\n🧾 UTR: " + txnId +
      "\n🕒 " + dateStr
  });
}

let admin = Bot.getProperty("admin");
if (admin) {
  Api.sendMessage({
    chat_id: admin,
    parse_mode: "HTML",
    text:
      "✅ <b>Auto Deposit (Instant)</b>\n\n" +
      "👤 Name: " + name + "\n" +
      "🔗 Username: @" + username + "\n" +
      "🆔 User ID: <code>" + targetId + "</code>\n\n" +
      "💰 Added: " + amount + " INR\n" +
      "📊 New Balance: " + newBalance + " INR\n" +
      "🧾 UTR: " + txnId + "\n" +
      "🕒 " + dateStr
  });
}

Api.sendMessage({
  chat_id: targetId,
  parse_mode: "HTML",
  text:
    "✅ <b>Payment Deposited Instantly!</b>\n\n" +
    "💰 " + amount + " INR added.\n" +
    "📊 Current Balance: " + newBalance + " INR\n" +
    "🧾 Txn: " + txnId,
  reply_markup: { remove_keyboard: true }
});

// User ki chat me /start run karein
Bot.run({
  command: "/start",
  user_id: orderInfo.bb_user_id || orderInfo.user_id
});
