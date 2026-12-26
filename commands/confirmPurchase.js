/*CMD
  command: confirmPurchase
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
command: confirmPurchase
*/

let uid = user.telegramid.toString();

let app = Bot.getProperty(uid + "_selected_app");
let game = Bot.getProperty(uid + "_selected_game");
let duration = Bot.getProperty(uid + "_selected_duration");

// Session check
if (!app || !game || !duration) {
  Bot.sendMessage("⚠️ Session expired. Please start again.");
  Bot.runCommand("/start");
  return;
}

game = game.toLowerCase().trim();
duration = duration.toString().trim();

let baseKey = app + "_" + game + "_" + duration;

// New session ID
let sid = Date.now().toString();
Bot.setProperty(uid + "_purchase_sid", sid, "string");

// Reseller check
let teamList = Bot.getProperty("team_list") || [];
let isReseller = teamList.map(String).includes(uid);

// Pricing
let grid = Bot.getProperty(uid + "_grid") || {};
let price = (isReseller && grid[baseKey] !== undefined)
  ? Number(grid[baseKey])
  : (Number(Bot.getProperty(baseKey + "_price")) || 0);

if (price <= 0) {
  Bot.sendMessage(
    "❌ Price not configured.\n\n" +
    "Product: " + app +
    "\nGame: " + game.toUpperCase() +
    "\nDuration: " + duration + " Days"
  );
  return;
}

// Stock
let stock = Bot.getProperty(baseKey + "_stock") || [];
let stockCount = Array.isArray(stock) ? stock.length : 0;

let appNames = {
  snake: "Snake Engine",
  kos: "Kos Engine",
  bolt: "Bolt Engine",
  aimai: "AimAI",
  shinigami: "Shinigami Engine"
};
let appName = appNames[app] || app;

// Reseller Reply Keyboard
if (isReseller) {

  let keyboard = [];
  let maxQty = Math.max(1, Math.min(stockCount, 10));

  for (let i = 1; i <= maxQty; i += 2) {
    let row = [{ text: i + " Key" + (i > 1 ? "s" : ""), style: "primary" }];
    if (i + 1 <= maxQty) {
      row.push({ text: (i + 1) + " Keys", style: "primary" });
    }
    keyboard.push(row);
  }

  // Sirf 10 se zyada stock hone par hi "All Stock" button dikhega
  if (stockCount > 10) {
    keyboard.push([{ text: "📦 All Stock", style: "success" }]);
  }

  keyboard.push([{ text: "❌ Cancel", style: "danger" }]);

  Api.sendMessage({
    parse_mode: "HTML",
    text:
      "🛒 <b>Confirm Purchase</b>\n\n" +
      "📦 Product: " + appName +
      "\n🎮 Game: " + game.toUpperCase() +
      "\n⏳ Duration: " + duration + " Days" +
      "\n💰 Price per key: ₹" + price +
      "\n📊 Stock Available: " + stockCount +
      "\n👤 Role: Reseller" +
      "\n\nSelect quantity:",
    reply_markup: {
      keyboard: keyboard,
      resize_keyboard: true
    }
  });

} else {

  // Normal User Reply Keyboard
  Api.sendMessage({
    parse_mode: "HTML",
    text:
      "🛒 <b>Confirm Purchase</b>\n\n" +
      "📦 Product: " + appName +
      "\n🎮 Game: " + game.toUpperCase() +
      "\n⏳ Duration: " + duration + " Days" +
      "\n💰 Price: ₹" + price +
      "\n📊 Stock Available: " + stockCount +
      "\n👤 Role: User" +
      "\n\nDo you want to continue?",
    reply_markup: {
      keyboard: [
        [
          { text: "✅ Yes", style: "success" },
          { text: "❌ No", style: "danger" }
        ]
      ],
      resize_keyboard: true
    }
  });

}
