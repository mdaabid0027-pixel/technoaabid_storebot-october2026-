/*CMD
  command: /dVerify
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
  command: /dVerify
  folder: Auto Deposit
*/
let p = User.getProperty("fg_pending") || User.getProperty("fg_last");
if (!p) {
  Bot.sendMessage("❌ Koi order nahi mila. Pehle /deposit karo.");
  return;
}

HTTP.get({
  url: "https://famgateway.in/api/verify-order.php?order_id=" + encodeURIComponent(p.order_id),
  headers: { "X-Api-Key": Bot.getProperty("FG_API_KEY") },
  success: "/dVerifyResult",
  error: "/dError"
});
