/*CMD
  command: Cancel Payment❌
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
  command: Cancel Payment❌
*/

Api.sendMessage({
  text: "Deposit Cancel ❌",
  reply_markup: { remove_keyboard: true }
});

Bot.runCommand("/startt");
