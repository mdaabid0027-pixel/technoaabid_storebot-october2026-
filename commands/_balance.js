/*CMD
  command: /balance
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

let bal = parseFloat(Bot.getProperty(user.telegramid + "_balance")) || 0;
Bot.sendMessage("💰 Aapka balance: " + bal + " INR");
