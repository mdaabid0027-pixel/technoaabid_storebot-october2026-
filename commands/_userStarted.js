/*CMD
  command: /userStarted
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
command: /userStarted
*/

var admin = 8519564658;
var uid = String(user.telegramid);

var botId = Bot.getProperty(uid + "_botid") || "N/A";
var balance = Number(Bot.getProperty(uid + "_balance") || 0);

var username = user.username
  ? "@" + user.username
  : "No Username";

var fullName =
  (user.first_name || "Unknown") +
  (user.last_name ? " " + user.last_name : "");

var teamList = Bot.getProperty("team_list");
if (!Array.isArray(teamList)) teamList = [];

var isReseller = teamList.map(String).includes(uid);

Api.sendMessage({
  chat_id: admin,
  text:
    "🚀 User Started Bot\n\n" +
    "👤 Name: " + fullName +
    "\n📛 Username: " + username +
    "\n🆔 User ID:\n<code>" + uid + "</code>" +
    "\n🪪 Bot ID: #" + botId +
    "\n👑 Role: " + (isReseller ? "Reseller" : "User") +
    "\n💰 Balance: ₹" + balance,
  parse_mode: "HTML"
});

