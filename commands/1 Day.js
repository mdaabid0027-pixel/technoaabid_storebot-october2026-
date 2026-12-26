/*CMD
  command: 1 Day
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 1 day, 3 days, 7 days, 10 days, 15 days, 30 days, 90 days
  group: 
CMD*/

/*CMD
command: 1 Day
aliases: 3 Days, 7 Days, 10 Days, 15 Days, 30 Days, 90 Days
*/

let days = message.replace(/[^0-9]/g, "");

if (!days) {
  return Bot.sendMessage("❌ Invalid duration selected.");
}

Bot.setProperty(user.telegramid + "_selected_duration", days, "string");

User.setProperty("purchase_step", "duration", "string");

Bot.runCommand("confirmPurchase");
