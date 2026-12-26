/*CMD
  command: /config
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

// /config
// Is command ko Bots.Business mein admin-only rakho.

Bot.setProperty("FG_API_KEY", "fam_ba3a4b82a5ee680932de66e88e9a83de2e0d7f1e", "string");

Bot.sendMessage("✅ FamGateway configuration saved.");
