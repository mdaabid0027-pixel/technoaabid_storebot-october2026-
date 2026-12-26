/*CMD
  command: *
  help: 
  need_reply: true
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
  command: *
  folder: Auto Deposit
*/
if (User.getProperty("awaiting_deposit") === true) {
  Bot.runCommand("/depositAmount");
  return;
}
