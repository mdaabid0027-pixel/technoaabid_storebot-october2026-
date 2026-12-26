/*CMD
  command: /broadcast
  help: 
  need_reply: true
  auto_retry_time: 
  folder: 

  <<ANSWER
👇 Jo message (text / photo / video) sabhi users ko bhejna hai wo ab type karke send karein.
❌ Cancel karne ke liye cancel likhein.
  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

/*CMD
  command: /broadcast
  folder: Admin
  wait_for_answer: true
*/
let admin = String(Bot.getProperty("admin"));
if (String(user.telegramid) !== admin) {
  Bot.sendMessage("❌ Sirf admin hi broadcast kar sakta hai.");
  return;
}

if (!message) {
  Bot.sendMessage(
    "📢 <b>Broadcast Message Bhejein</b>\n\n" +
    "👇 Jo message (text / photo / video) sabhi users ko bhejna hai wo ab type karke send karein.\n" +
    "❌ Cancel karne ke liye <code>cancel</code> likhein.",
    { parse_mode: "HTML" }
  );
  Bot.runCommand("/broadcast");
  return;
}

if (message.trim().toLowerCase() === "cancel") {
  Bot.sendMessage("❌ Broadcast cancel kar diya gaya.");
  return;
}

// Total users collect karein (user_list, user_list_2, user_list_3...)
let totalBotId = parseInt(Bot.getProperty("next_botid")) || 0;
let totalLists = Math.max(1, Math.ceil(totalBotId / 500));
let allUsers = [];

for (let i = 1; i <= totalLists; i++) {
  let key = (i === 1) ? "user_list" : "user_list_" + i;
  let arr = Bot.getProperty(key);
  if (Array.isArray(arr)) {
    allUsers = allUsers.concat(arr.map(String));
  }
}

// Duplicate IDs hatayein
allUsers = [...new Set(allUsers)];

if (allUsers.length === 0) {
  Bot.sendMessage("⚠️ Koi user list nahi mili.");
  return;
}

// Broadcast data save karein
Bot.setProperty("bc_queue", {
  users: allUsers,
  index: 0,
  sent: 0,
  failed: 0,
  text: message,
  admin_id: admin
}, "json");

Bot.sendMessage(
  "🚀 <b>Broadcast Start Ho Gaya!</b>\n\n" +
  "👥 Total Users: <b>" + allUsers.length + "</b>\n" +
  "⏳ Har 2 second mein 30 users ko message bheja ja raha hai...",
  { parse_mode: "HTML" }
);

Bot.run({ command: "/bcWorker", run_after: 1 });
