/*CMD
  command: userPriceGridInput
  help: 
  need_reply: true
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

/*CMD
command: userPriceGridInput
need_reply: true
folder: Admin Panel
*/

let adminList = Bot.getProperty("admin_list") || [Bot.getProperty("admin")];
if (!adminList.map(Number).includes(user.telegramid)) {
  return Bot.sendMessage("❌ Only admin allowed.");
}

let lines = message.split("\n");
let updatedCount = 0;
let summary = "";

for (let line of lines) {
  if (!line.includes("=")) continue;

  let parts = line.split("=");
  let key = parts[0].trim().toLowerCase();
  let valueRaw = parts.slice(1).join("=").trim();

  // XX = old price unchanged
  if (valueRaw.toUpperCase() == "XX" || valueRaw === "") {
    continue;
  }

  let value = Number(valueRaw);
  if (isNaN(value) || value < 0) {
    continue;
  }

  // Save user price (e.g. bolt_8bp_1_price)
  Bot.setProperty(key + "_price", value, "float");
  updatedCount++;
  summary += "• <code>" + key + "</code> ➜ ₹" + value + "\n";
}

if (updatedCount === 0) {
  return Bot.sendMessage("⚠️ Koi bhi price change nahi hua (sabhi XX the ya format galat tha).");
}

Api.sendMessage({
  parse_mode: "HTML",
  text:
    "✅ <b>User Prices Updated Successfully!</b>\n\n" +
    "🔄 <b>Total Updated:</b> " + updatedCount + "\n\n" +
    summary.trim()
});
