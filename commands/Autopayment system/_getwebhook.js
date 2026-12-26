/*CMD
  command: /getwebhook
  help: 
  need_reply: false
  auto_retry_time: 
  folder: Autopayment system

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

/*CMD
  command: /getwebhook
  folder: Auto Deposit
*/
let url = Libs.Webhooks.getUrlFor({
  command: "/fgWebhook",
  user_id: user.id
});
Bot.sendMessage("Is URL ko FamGateway Dashboard -> Webhook URL mein paste karein:\n\n`" + url + "`", { parse_mode: "Markdown" });
