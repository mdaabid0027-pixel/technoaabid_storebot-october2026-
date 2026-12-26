/*CMD
  command: /dStatus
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
  command: /dStatus
  folder: Auto Deposit
*/
let p = User.getProperty("fg_pending");
if (!p) return;

let isManual = (params === "manual");

let r;
try {
  r = JSON.parse(content);
} catch (e) {
  if (!isManual) {
    Bot.run({ command: "/dPoll", run_after: 2, options: { oid: p.order_id } });
  }
  return;
}

if (r.data) r = Object.assign({ status: r.status }, r.data);
if (r.order_id && r.order_id !== p.order_id) return;

let targetId = String(user.telegramid);

if (r.status === "success") {
  if (Bot.getProperty("fg_done_" + p.order_id) || User.getProperty("fg_done_" + p.order_id)) {
    User.setProperty("fg_pending", null, "json");
    return;
  }
  if (r.utr && Bot.getProperty("utr_" + r.utr)) {
    User.setProperty("fg_pending", null, "json");
    return;
  }

  Bot.setProperty("fg_done_" + p.order_id, true, "boolean");
  User.setProperty("fg_done_" + p.order_id, true, "boolean");
  if (r.utr) Bot.setProperty("utr_" + r.utr, true, "boolean");
  User.setProperty("fg_pending", null, "json");

  if (p.qr_msg_id) {
    Api.deleteMessage({
      chat_id: targetId,
      message_id: p.qr_msg_id
    });
  }

  let amount = parseFloat(p.amount) || parseFloat(r.amount);
  let txnId = r.utr ? r.utr : p.order_id;

  let key = targetId + "_balance";
  let currentBalance = parseFloat(Bot.getProperty(key)) || 0;
  let newBalance = currentBalance + amount;
  Bot.setProperty(key, newBalance, "float");

  let dateStr = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  let history = Bot.getProperty(targetId + "_transactions") || [];
  history.push({ type: "ADD", amount: amount, txn: txnId, date: dateStr });
  Bot.setProperty(targetId + "_transactions", history, "json");

  let username = Bot.getProperty(targetId + "_username");
  let name = Bot.getProperty(targetId + "_name");
  if (!username || username == "undefined") username = user.username || "NoUsername";
  if (!name || name == "undefined") name = user.first_name || "NoName";

  let logChannel = Bot.getProperty("log_channel");
  if (logChannel) {
    Api.sendMessage({
      chat_id: logChannel,
      parse_mode: "HTML",
      text:
        "💰 <b>BALANCE ADDED (AUTO)</b>\n\n" +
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
        "✅ <b>Auto Deposit</b>\n\n" +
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
      "✅ <b>Payment Deposited</b>\n\n" +
      "💰 " + amount + " INR added.\n" +
      "📊 Current Balance: " + newBalance + " INR\n" +
      "🧾 Txn: " + txnId,
    reply_markup: {
      remove_keyboard: true
    }
  });

  Bot.runCommand("/start");

} else if (r.status === "expired") {
  if (p.qr_msg_id) {
    Api.deleteMessage({
      chat_id: targetId,
      message_id: p.qr_msg_id
    });
  }
  User.setProperty("fg_pending", null, "json");
  Api.sendMessage({
    chat_id: targetId,
    text: "⌛ Order expire ho gaya.",
    reply_markup: {
      remove_keyboard: true
    }
  });
  Bot.runCommand("/start");

} else {
  if (isManual) return;

  p.tries += 1;
  if (p.tries >= 250) {
    if (p.qr_msg_id) {
      Api.deleteMessage({ chat_id: targetId, message_id: p.qr_msg_id });
    }
    User.setProperty("fg_pending", null, "json");
    Api.sendMessage({
      chat_id: targetId,
      text: "⌛ Time out ho gaya. Agar paise kat gaye hain to /support se admin ko batayein.",
      reply_markup: { remove_keyboard: true }
    });
    Bot.runCommand("/start");
    return;
  }
  User.setProperty("fg_pending", p, "json");
  Bot.run({ command: "/dPoll", run_after: 2, options: { oid: p.order_id } });
}
