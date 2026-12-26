/*CMD
  command: /dSaveMsg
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
  command: /dSaveMsg
  folder: Auto Deposit
*/
let p = User.getProperty("fg_pending");
if (!p || !options || !options.result) return;

p.qr_msg_id = options.result.message_id;
User.setProperty("fg_pending", p, "json");
