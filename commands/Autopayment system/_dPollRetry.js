/*CMD
  command: /dPollRetry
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
  command: /dPollRetry
  folder: Auto Deposit
*/
let p = User.getProperty("fg_pending");
if (!p) return;

Bot.run({ command: "/dPoll", run_after: 2, options: { oid: p.order_id } });
