/*CMD
  command: saveStockKeys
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
command: saveStockKeys
need_reply: true
*/

let engine = User.getProperty("stock_engine");
let game = User.getProperty("stock_game");
let duration = User.getProperty("stock_duration");
let botUsername = bot.name;

if (!engine || !game || !duration) {
  Bot.sendMessage("❌ Stock setup failed. Try again.");
  return;
}

let stockKey = engine + "_" + game + "_" + duration + "_stock";

let existing = Bot.getProperty(stockKey);
if (!Array.isArray(existing)) {
  existing = [];
}

let newKeys = message
  .split("\n")
  .map(x => x.trim())
  .filter(x => x.length > 0);

if (newKeys.length == 0) {
  Bot.sendMessage("❌ No keys received.");
  return;
}

let updated = existing.concat(newKeys);
Bot.setProperty(stockKey, updated, "json");

// ENGINE NAME MAP
let engineNames = {
  snake: "Snake Engine",
  kos: "Kos Engine",
  bolt: "Bolt Engine",
  aimai: "AimAI",
  shinigami: "Shinigami"
};
let engineName = engineNames[engine] || engine;

// SUCCESS MESSAGE
Bot.sendMessage(
  "✅ Stock Added Successfully\n\n" +
  "Engine: " + engineName +
  "\nGame: " + game.toUpperCase() +
  "\nDuration: " + duration + " Days" +
  "\nAdded: " + newKeys.length +
  "\nTotal Stock: " + updated.length
);

// LOG CHANNEL (Admin / Private Log)
let logChannel = Bot.getProperty("log_channel");

if (logChannel) {
  Api.sendMessage({
    chat_id: logChannel,
    parse_mode: "HTML",
    text:
      "📦 <b>STOCK ADDED</b>\n\n" +
      "📦 <b>Engine:</b> " + engineName +
      "\n🎮 <b>Game:</b> " + game.toUpperCase() +
      "\n⏳ <b>Duration:</b> " + duration + " Days" +
      "\n\n➕ <b>Added Keys:</b> " + newKeys.length +
      "\n📦 <b>Total Stock:</b> " + updated.length +
      "\n\n🔑 <b>Keys Added:</b>\n\n" +
      "<code>" + newKeys.join("\n") + "</code>"
  });
}

// USER PUBLIC LOG CHANNEL (With Buy Now Inline Button)
let userLogChannel = Bot.getProperty("user_log_channel");

if (userLogChannel) {
  Api.sendMessage({
    chat_id: userLogChannel,
    parse_mode: "HTML",
    text:
      "🎉 <b>NEW STOCK AVAILABLE!</b> 🎉\n\n" +
      "📦 <b>Engine:</b> " + engineName + "\n" +
      "🎮 <b>Game:</b> " + game.toUpperCase() + "\n" +
      "⏳ <b>Duration:</b> " + duration + " Days\n" +
      "➕ <b>New Keys Added:</b> " + newKeys.length + "\n\n" +
      "👇 <i>Click the button below to buy now!</i>",
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "🛒 Buy Now",
            url: "https://t.me/" + botUsername + "?start=start"
          }
        ]
      ]
    }
  });
}
