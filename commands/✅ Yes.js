/*CMD
  command: ✅ Yes
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: ✅ confirm order, ❌ no, ❌ cancel, 📦 all stock, 1 key, 2 keys, 3 keys, 4 keys, 5 keys, 6 keys, 7 keys, 8 keys, 9 keys, 10 keys
  group: 
CMD*/

/*CMD
command: ✅ Yes
aliases: ✅ Confirm Order, ❌ No, ❌ Cancel, 📦 All Stock, 1 Key, 2 Keys, 3 Keys, 4 Keys, 5 Keys, 6 Keys, 7 Keys, 8 Keys, 9 Keys, 10 Keys
*/

let uid = user.telegramid.toString();
let adminList = Bot.getProperty("admin_list") || [Bot.getProperty("admin")];
let isAdmin = adminList.map(Number).includes(user.telegramid);

let sid = Bot.getProperty(uid + "_purchase_sid");

if (!sid) {
  Bot.sendMessage("⚠️ Session expired. Please start again.");
  return Bot.runCommand("/startt");
}

// Cancel / No
if (message == "❌ No" || message == "❌ Cancel") {
  Bot.runCommand("/cancelPurchase " + sid);
  return Bot.runCommand("/startt");
}

// Normal User Yes OR Reseller Confirm Order
// (Purchase complete hone ke baad /purchaseNow ke andar se /startt chalega)
if (message == "✅ Yes" || message == "✅ Confirm Order") {
  return Bot.runCommand("/purchaseNow " + sid);
}

// Reseller All Stock (TEST- keys filtered for non-admins)
if (message == "📦 All Stock") {
  let app = Bot.getProperty(uid + "_selected_app");
  let game = (Bot.getProperty(uid + "_selected_game") || "").toLowerCase().trim();
  let duration = (Bot.getProperty(uid + "_selected_duration") || "").toString().trim();

  let rawStock = Bot.getProperty(app + "_" + game + "_" + duration + "_stock") || [];
  if (!Array.isArray(rawStock)) rawStock = [];

  let visibleStock = isAdmin
    ? rawStock
    : rawStock.filter(k => !String(k).startsWith("TEST-"));

  let qty = visibleStock.length;

  if (qty <= 0) {
    Bot.sendMessage("❌ Out of stock!");
    return Bot.runCommand("/startt");
  }
  return Bot.runCommand("/buyqty " + qty + " " + sid);
}

// Reseller 1 Key - 10 Keys
let qty = parseInt(message.replace(/[^0-9]/g, ""));
if (qty > 0) {
  return Bot.runCommand("/buyqty " + qty + " " + sid);
}

Bot.runCommand("/startt");
