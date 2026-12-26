/*CMD
  command: /dPoll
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
  command: /dPoll
  folder: Auto Deposit
*/
let p = User.getProperty("fg_pending");
if (!p) return;
if (options && options.oid && options.oid !== p.order_id) return;

HTTP.get({
  url: "https://famgateway.in/api/checkout-status.php?order_id=" + encodeURIComponent(p.order_id) + "&t=" + Date.now(),
  success: "/dStatus",
  error: "/dPollRetry"
});
