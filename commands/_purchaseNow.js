/*CMD
  command: /purchaseNow
  help: 
  need_reply: false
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
command: /purchaseNow
*/

let uid = user.telegramid.toString();

// Session verify
let sid = (params || "").trim();
let currentSid = Bot.getProperty(uid + "_purchase_sid") || "";

if (sid != currentSid) {
  Bot.sendMessage("⚠️ Session expired.\nPlease restart the bot.");
  Bot.runCommand("/start");
  return;
}

let app = Bot.getProperty(uid + "_selected_app");
let game = Bot.getProperty(uid + "_selected_game");
let duration = Bot.getProperty(uid + "_selected_duration");

if (!app || !game || !duration) {
  Bot.sendMessage("⚠️ Session expired. Please start again.");
  Bot.runCommand("/start");
  return;
}

game = game.toLowerCase().trim();
duration = duration.toString().trim();

// Engine Name & Emoji Map
let appMap = {
  snake: { name: "Snake Engine", emoji: "🐍" },
  kos: { name: "Kos Engine", emoji: "🚀" },
  bolt: { name: "Bolt Engine", emoji: "⚡" },
  aimai: { name: "AimAI", emoji: "🤖" },
  shinigami: { name: "Shinigami Engine", emoji: "⚡" }
};
let appName = (appMap[app] && appMap[app].name) || app;
let historyEmoji = (appMap[app] && appMap[app].emoji) || "📦";

let teamList = Bot.getProperty("team_list") || [];
let isReseller = teamList.map(String).includes(uid);

let qty = parseInt(Bot.getProperty(uid + "_bulk_qty")) || 1;
if (!isReseller) qty = 1;

let baseKey = app + "_" + game + "_" + duration;

let grid = Bot.getProperty(uid + "_grid") || {};
let price = (isReseller && grid[baseKey] !== undefined)
  ? Number(grid[baseKey])
  : (Number(Bot.getProperty(baseKey + "_price")) || 0);

if (price <= 0) {
  Bot.sendMessage("❌ Price not configured.");
  return;
}

let totalPrice = price * qty;

// Balance check
let balKey = uid + "_balance";
let balance = Number(Bot.getProperty(balKey)) || 0;

if (balance < totalPrice) {
  Bot.sendMessage(
    "❌ Insufficient Balance\n\n" +
    "Required: ₹" + totalPrice +
    "\nYour balance: ₹" + balance +
    "\n\nPlease add balance first."
  );
  return;
}

let admin = Bot.getProperty("admin");

// Stock check
let stockKey = baseKey + "_stock";
let stock = Bot.getProperty(stockKey) || [];
let stockCount = Array.isArray(stock) ? stock.length : 0;

if (stockCount < qty) {
  Bot.sendMessage(
    "❌ Out of Stock\n\n" +
    "Requested: " + qty +
    "\nAvailable: " + stockCount
  );

  if (admin) {
    Api.sendMessage({
      chat_id: admin,
      parse_mode: "HTML",
      text:
        "🚨 <b>STOCK ALERT</b>\n\n" +
        "📦 Engine: " + appName +
        "\n🎮 Game: " + game.toUpperCase() +
        "\n⏳ Duration: " + duration + " Days" +
        "\n👤 User: @" + (user.username || "NoUsername") +
        "\n🆔 ID: <code>" + uid + "</code>" +
        "\n🔢 Requested: " + qty +
        "\n📊 Available: " + stockCount
    });
  }

  Bot.runCommand("/start");
  return;
}

// Deduct balance
let newBalance = balance - totalPrice;
Bot.setProperty(balKey, newBalance, "float");

// Deliver keys
let delivered = [];
for (let i = 0; i < qty; i++) {
  delivered.push(stock.shift());
}

Bot.setProperty(stockKey, stock, "json");

// User success message
Api.sendMessage({
  parse_mode: "HTML",
  text:
    "╔════════════════════╗\n" +
    "🎉 <b>PURCHASE SUCCESSFUL</b>\n" +
    "╚════════════════════╝\n\n" +
    "📦 Product: " + appName +
    "\n🎮 Game: " + game.toUpperCase() +
    "\n⏳ Duration: " + duration + " Days" +
    "\n🛒 Quantity: " + qty +
    "\n━━━━━━━━━━━━━━━━━━━━\n" +
    "🔑 <b>Your License Key(s)</b>\n" +
    "<code>" + delivered.join("\n") + "</code>" +
    "\n━━━━━━━━━━━━━━━━━━━━\n" +
    "💰 Remaining Balance: ₹" + newBalance.toFixed(2) +
    "\n\n⚠️ Please save your key(s). Lost keys cannot be recovered.\n\n" +
    "♥ Thank you for choosing Techno Aabid Store!"
});

// Admin notify
if (admin) {
  Api.sendMessage({
    chat_id: admin,
    parse_mode: "HTML",
    text:
      "🔔 <b>KEY SOLD</b>\n\n" +
      "👤 Name: " + (user.first_name || "NoName") +
      "\n📛 Username: @" + (user.username || "NoUsername") +
      "\n🆔 ID: <code>" + uid + "</code>" +
      "\n📦 Engine: " + appName +
      "\n🎮 Game: " + game.toUpperCase() +
      "\n⏳ Duration: " + duration + " Days" +
      "\n🔢 Qty: " + qty +
      "\n💰 Total: ₹" + totalPrice +
      "\n\n🔑 Keys:\n<code>" + delivered.join("\n") + "</code>"
  });
}

// Private log channel (With Keys)
let logChannel = Bot.getProperty("log_channel");

if (logChannel) {
  Api.sendMessage({
    chat_id: logChannel,
    parse_mode: "HTML",
    text:
      "📡 <b>KEY SOLD (Private Log)</b>\n\n" +
      "👤 User: @" + (user.username || "NoUsername") +
      "\n🆔 <code>" + uid + "</code>" +
      "\n\n📦 Engine: " + appName +
      "\n🎮 Game: " + game.toUpperCase() +
      "\n⏳ Duration: " + duration + " Days" +
      "\n🔢 Quantity: " + qty +
      "\n💰 Total Paid: ₹" + totalPrice +
      "\n💳 Balance Left: ₹" + newBalance.toFixed(2) +
      "\n📦 Remaining Stock: " + stock.length +
      "\n👑 Role: " + (isReseller ? "Reseller" : "User") +
      "\n\n🔑 Keys:\n<code>" + delivered.join("\n") + "</code>"
  });
}

// User public log channel (Without Keys)
let userLogChannel = Bot.getProperty("user_log_channel");

if (userLogChannel) {
  let botUsername = bot.name;

  Api.sendMessage({
    chat_id: userLogChannel,
    parse_mode: "HTML",
    text:
      "🔔 <b>KEY SOLD!</b>\n\n" +
      "📦 Engine: " + appName + "\n" +
      "🎮 Game: " + game.toUpperCase() + "\n" +
      "⏳ Duration: " + duration + " Days\n\n" +
      "👇 If you want to buy, click the button below!",
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "🤖 Open Bot & Buy",
            url: "https://t.me/" + botUsername + "?start=start"
          }
        ]
      ]
    }
  });
}

// Purchase history
let history = Bot.getProperty(uid + "_purchase_history") || [];

let entry =
  historyEmoji + " " + appName +
  "\n🎮 Game: " + game.toUpperCase() +
  "\n⏳ Duration: " + duration + " Days" +
  "\n🔢 Qty: " + qty +
  "\n💰 Paid: ₹" + totalPrice +
  "\n🔑 Keys:\n" + delivered.join(", ") +
  "\n📅 Date: " +
  new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata"
  });

history.unshift(entry);
history = history.slice(0, 20);

Bot.setProperty(uid + "_purchase_history", history, "json");

// Reset quantity
Bot.setProperty(uid + "_bulk_qty", null, "integer");

// Back to menu
Bot.runCommand("/startt");
