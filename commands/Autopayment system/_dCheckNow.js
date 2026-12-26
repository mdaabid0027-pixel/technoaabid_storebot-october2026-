/*CMD
  command: /dCheckNow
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
  command: /dCheckNow
  folder: Auto Deposit
*/
let p = User.getProperty("fg_pending");
if (!p) {
  if (request.data) {
    Api.answerCallbackQuery({
      callback_query_id: request.id,
      text: "⚠️ Koi active order nahi mila.",
      show_alert: true
    });
  }
  return;
}

if (request.data) {
  Api.answerCallbackQuery({
    callback_query_id: request.id,
    text: "🔄 Payment status check ho raha hai...",
    show_alert: false
  });
}

HTTP.get({
  url: "https://famgateway.in/api/checkout-status.php?order_id=" + encodeURIComponent(p.order_id) + "&t=" + Date.now(),
  success: "/dStatus manual",
  error: "/dPollRetry"
});
