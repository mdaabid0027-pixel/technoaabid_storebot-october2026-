/*CMD
  command: Bolt Engine
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 🛒 bolt engine purchase now
  group: 
CMD*/

/*CMD
command: Bolt Engine
*/

Bot.setProperty(
  user.telegramid + "_selected_app",
  "bolt",
  "string"
);

User.setProperty(
  "purchase_step",
  "game",
  "string"
);

Bot.runCommand("selectGameMenu");
