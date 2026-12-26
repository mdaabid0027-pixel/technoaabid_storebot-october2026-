/*CMD
  command: /webhooktest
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

var url = Libs.Webhooks.getUrlFor({
  command: "/oncheck"
});

Bot.sendMessage("Webhook URL:\n" + url);
